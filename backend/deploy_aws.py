import boto3
import json
import os
import time
import zipfile
import io
import secrets
from botocore.exceptions import ClientError

REGION = "ap-southeast-2"
TABLE_NAME = "OptiMessTable"
ROLE_NAME = "OptiMessLambdaRole"
FUNCTION_NAME = "OptiMessBackend"

def get_account_id(sts_client):
    identity = sts_client.get_caller_identity()
    return identity["Account"]

def provision_dynamodb(dynamodb_client):
    print(f"[*] Checking DynamoDB table '{TABLE_NAME}' in {REGION}...")
    try:
        resp = dynamodb_client.describe_table(TableName=TABLE_NAME)
        table_arn = resp["Table"]["TableArn"]
        print(f"[+] DynamoDB table '{TABLE_NAME}' already exists: {table_arn}")
    except ClientError as e:
        if e.response["Error"]["Code"] == "ResourceNotFoundException":
            print(f"[*] Creating DynamoDB table '{TABLE_NAME}' with on-demand capacity...")
            create_resp = dynamodb_client.create_table(
                TableName=TABLE_NAME,
                KeySchema=[
                    {"AttributeName": "PK", "KeyType": "HASH"},
                    {"AttributeName": "SK", "KeyType": "RANGE"}
                ],
                AttributeDefinitions=[
                    {"AttributeName": "PK", "AttributeType": "S"},
                    {"AttributeName": "SK", "AttributeType": "S"}
                ],
                BillingMode="PAY_PER_REQUEST"
            )
            table_arn = create_resp["TableDescription"]["TableArn"]
            print(f"[*] Waiting for table '{TABLE_NAME}' to become ACTIVE...")
            waiter = dynamodb_client.get_waiter("table_exists")
            waiter.wait(TableName=TABLE_NAME)
            print(f"[+] DynamoDB table '{TABLE_NAME}' is ACTIVE.")
        else:
            raise e
    return table_arn

def provision_iam_role(iam_client, account_id):
    print(f"[*] Checking IAM role '{ROLE_NAME}'...")
    trust_policy = {
        "Version": "2012-10-17",
        "Statement": [
            {
                "Effect": "Allow",
                "Principal": {"Service": "lambda.amazonaws.com"},
                "Action": "sts:AssumeRole"
            }
        ]
    }

    try:
        resp = iam_client.get_role(RoleName=ROLE_NAME)
        role_arn = resp["Role"]["Arn"]
        print(f"[+] IAM role '{ROLE_NAME}' already exists: {role_arn}")
    except ClientError as e:
        if e.response["Error"]["Code"] == "NoSuchEntity":
            print(f"[*] Creating IAM role '{ROLE_NAME}'...")
            create_resp = iam_client.create_role(
                RoleName=ROLE_NAME,
                AssumeRolePolicyDocument=json.dumps(trust_policy),
                Description="Role for OptiMess Lambda function accessing DynamoDB and Comprehend"
            )
            role_arn = create_resp["Role"]["Arn"]
            print(f"[+] Created IAM role: {role_arn}")
        else:
            raise e

    # Attach AWSLambdaBasicExecutionRole
    basic_exec_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
    print(f"[*] Attaching {basic_exec_arn} to {ROLE_NAME}...")
    iam_client.attach_role_policy(RoleName=ROLE_NAME, PolicyArn=basic_exec_arn)

    # Put inline policy for DynamoDB and Comprehend
    inline_policy = {
        "Version": "2012-10-17",
        "Statement": [
            {
                "Effect": "Allow",
                "Action": [
                    "dynamodb:GetItem",
                    "dynamodb:PutItem",
                    "dynamodb:UpdateItem",
                    "dynamodb:DeleteItem",
                    "dynamodb:Query",
                    "dynamodb:Scan",
                    "dynamodb:BatchWriteItem",
                    "dynamodb:BatchGetItem"
                ],
                "Resource": [
                    f"arn:aws:dynamodb:{REGION}:{account_id}:table/{TABLE_NAME}",
                    f"arn:aws:dynamodb:{REGION}:{account_id}:table/{TABLE_NAME}/*"
                ]
            },
            {
                "Effect": "Allow",
                "Action": [
                    "comprehend:DetectSentiment",
                    "comprehend:DetectKeyPhrases"
                ],
                "Resource": "*"
            }
        ]
    }

    print(f"[*] Putting inline policy 'OptiMessAccessPolicy' on {ROLE_NAME}...")
    iam_client.put_role_policy(
        RoleName=ROLE_NAME,
        PolicyName="OptiMessAccessPolicy",
        PolicyDocument=json.dumps(inline_policy)
    )

    return role_arn

def build_lambda_zip():
    print("[*] Packaging backend/lambda_function.py into deployment zip...")
    current_dir = os.path.dirname(os.path.abspath(__file__))
    lambda_file = os.path.join(current_dir, "lambda_function.py")

    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.write(lambda_file, arcname="lambda_function.py")
    zip_buffer.seek(0)
    return zip_buffer.read()

def provision_lambda(lambda_client, role_arn, qr_secret):
    zip_bytes = build_lambda_zip()
    env_vars = {
        "TABLE_NAME": TABLE_NAME,
        "QR_SIGNING_SECRET": qr_secret
    }

    print(f"[*] Checking Lambda function '{FUNCTION_NAME}'...")
    function_exists = False
    try:
        lambda_client.get_function(FunctionName=FUNCTION_NAME)
        function_exists = True
        print(f"[+] Lambda function '{FUNCTION_NAME}' found. Updating code and configuration...")
    except ClientError as e:
        if e.response["Error"]["Code"] != "ResourceNotFoundException":
            raise e

    if function_exists:
        # Update function code
        lambda_client.update_function_code(
            FunctionName=FUNCTION_NAME,
            ZipFile=zip_bytes
        )
        print("[*] Waiting for code update to complete...")
        waiter = lambda_client.get_waiter("function_updated")
        waiter.wait(FunctionName=FUNCTION_NAME)

        # Update function configuration
        lambda_client.update_function_configuration(
            FunctionName=FUNCTION_NAME,
            Role=role_arn,
            Handler="lambda_function.lambda_handler",
            Runtime="python3.12",
            Timeout=15,
            MemorySize=256,
            Environment={"Variables": env_vars}
        )
        waiter.wait(FunctionName=FUNCTION_NAME)
        print(f"[+] Updated Lambda function '{FUNCTION_NAME}'.")
    else:
        # Create function with retry loop in case IAM role assumption propagates
        print(f"[*] Creating Lambda function '{FUNCTION_NAME}'...")
        for attempt in range(12):
            try:
                lambda_client.create_function(
                    FunctionName=FUNCTION_NAME,
                    Runtime="python3.12",
                    Role=role_arn,
                    Handler="lambda_function.lambda_handler",
                    Code={"ZipFile": zip_bytes},
                    Description="OptiMess Pay-Per-Meal Mess Opt-In & QR Redemption Backend",
                    Timeout=15,
                    MemorySize=256,
                    Environment={"Variables": env_vars}
                )
                print(f"[+] Created Lambda function '{FUNCTION_NAME}'.")
                break
            except ClientError as e:
                if e.response["Error"]["Code"] == "InvalidParameterValueException" and "role" in str(e).lower():
                    print(f"[*] Waiting for IAM role propagation (attempt {attempt+1}/12)...")
                    time.sleep(5)
                else:
                    raise e
        else:
            raise RuntimeError("IAM role propagation timed out.")

        waiter = lambda_client.get_waiter("function_active")
        waiter.wait(FunctionName=FUNCTION_NAME)

def provision_function_url(lambda_client):
    print(f"[*] Provisioning Lambda Function URL for '{FUNCTION_NAME}'...")
    cors_config = {
        "AllowOrigins": ["*"],
        "AllowMethods": ["*"],
        "AllowHeaders": ["*"]
    }

    function_url = ""
    try:
        resp = lambda_client.get_function_url_config(FunctionName=FUNCTION_NAME)
        function_url = resp["FunctionUrl"]
        print(f"[+] Existing Function URL found: {function_url}")
        lambda_client.update_function_url_config(
            FunctionName=FUNCTION_NAME,
            AuthType="NONE",
            InvokeMode="BUFFERED",
            Cors=cors_config
        )
    except ClientError as e:
        if e.response["Error"]["Code"] == "ResourceNotFoundException":
            create_resp = lambda_client.create_function_url_config(
                FunctionName=FUNCTION_NAME,
                AuthType="NONE",
                InvokeMode="BUFFERED",
                Cors=cors_config
            )
            function_url = create_resp["FunctionUrl"]
            print(f"[+] Created new Function URL: {function_url}")
        else:
            raise e

    # Ensure public InvokeFunctionUrl permission exists
    statement_id = "OptiMessPublicFunctionUrlInvoke"
    try:
        lambda_client.add_permission(
            FunctionName=FUNCTION_NAME,
            StatementId=statement_id,
            Action="lambda:InvokeFunctionUrl",
            Principal="*",
            FunctionUrlAuthType="NONE"
        )
        print(f"[+] Granted public invoke permission via {statement_id}.")
    except ClientError as e:
        if e.response["Error"]["Code"] == "ResourceConflictException":
            print("[+] Public invoke permission already present.")
        else:
            raise e

    # Ensure lambda:InvokeFunction permission exists
    invoke_stmt_id = "OptiMessPublicFunctionInvoke"
    try:
        lambda_client.add_permission(
            FunctionName=FUNCTION_NAME,
            StatementId=invoke_stmt_id,
            Action="lambda:InvokeFunction",
            Principal="*"
        )
        print(f"[+] Granted public invoke permission via {invoke_stmt_id}.")
    except ClientError as e:
        if e.response["Error"]["Code"] == "ResourceConflictException":
            print("[+] Public invoke function permission already present.")
        else:
            raise e

    return function_url

def main():
    print("================================================================")
    print("   OptiMess AWS Infrastructure Deployment (ap-southeast-2)     ")
    print("================================================================")

    session = boto3.Session(region_name=REGION)
    sts_client = session.client("sts")
    dynamodb_client = session.client("dynamodb")
    iam_client = session.client("iam")
    lambda_client = session.client("lambda")

    account_id = get_account_id(sts_client)
    print(f"[*] AWS Account ID: {account_id} | Region: {REGION}")

    # Generate or reuse QR signing secret
    qr_secret = secrets.token_hex(24)

    # 1. DynamoDB Table
    provision_dynamodb(dynamodb_client)

    # 2. IAM Role
    role_arn = provision_iam_role(iam_client, account_id)

    # 3. Lambda Function
    provision_lambda(lambda_client, role_arn, qr_secret)

    # 4. Lambda Function URL
    func_url = provision_function_url(lambda_client)

    # Ensure function_url ends with a slash
    if not func_url.endswith("/"):
        func_url += "/"

    # 5. Write Environment Files
    workspace_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    env_example_path = os.path.join(workspace_root, ".env.example")
    frontend_dir = os.path.join(workspace_root, "frontend")
    frontend_env_path = os.path.join(frontend_dir, ".env")

    os.makedirs(frontend_dir, exist_ok=True)

    env_example_content = f"""# OptiMess AWS Configuration
TABLE_NAME=OptiMessTable
QR_SIGNING_SECRET={qr_secret}
AWS_REGION=ap-southeast-2
VITE_API_URL={func_url}
"""
    with open(env_example_path, "w") as f:
        f.write(env_example_content)
    print(f"[+] Documented configuration in {env_example_path}")

    frontend_env_content = f"""# Frontend Environment
VITE_API_URL={func_url}
VITE_AWS_REGION={REGION}
"""
    with open(frontend_env_path, "w") as f:
        f.write(frontend_env_content)
    print(f"[+] Saved live API URL in {frontend_env_path}")

    print("\n================================================================")
    print("   DEPLOYMENT COMPLETE!")
    print(f"   LIVE LAMBDA FUNCTION URL: {func_url}")
    print("================================================================\n")

if __name__ == "__main__":
    main()
