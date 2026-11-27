import sys
import os
import json
import urllib.request
import urllib.error

# Locate API URL from frontend/.env, argument, or environment
API_URL = None
if len(sys.argv) > 1:
    API_URL = sys.argv[1].rstrip("/")
else:
    frontend_env = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "frontend", ".env")
    if os.path.exists(frontend_env):
        with open(frontend_env, "r") as f:
            for line in f:
                if line.startswith("VITE_API_URL="):
                    API_URL = line.split("=", 1)[1].strip().rstrip("/")
                    break

if not API_URL:
    API_URL = os.environ.get("API_URL", "").rstrip("/")

if not API_URL:
    print("[ERROR] API URL not found! Please specify as argument or deploy first.")
    sys.exit(1)

print(f"\n=======================================================")
print(f"  RUNNING END-TO-END VERIFICATION ON LIVE FUNCTION URL  ")
print(f"  Target: {API_URL}")
print(f"=======================================================\n")

passed_tests = 0
total_tests = 0

def make_request(path, method="GET", body=None, token=None):
    url = f"{API_URL}{path}"
    headers = {
        "Content-Type": "application/json"
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"

    data = None
    if body is not None:
        data = json.dumps(body).encode("utf-8")

    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            status = resp.status
            content = resp.read().decode("utf-8")
            parsed = json.loads(content) if content else {}
            return status, parsed
    except urllib.error.HTTPError as e:
        status = e.code
        content = e.read().decode("utf-8")
        try:
            parsed = json.loads(content)
        except Exception:
            parsed = {"raw": content}
        return status, parsed
    except Exception as e:
        return 500, {"error": str(e)}

def assert_test(condition, test_name, details=""):
    global passed_tests, total_tests
    total_tests += 1
    if condition:
        passed_tests += 1
        print(f" [PASS] Test {total_tests:02d}: {test_name}")
        if details:
            print(f"        -> {details}")
    else:
        print(f" [FAIL] Test {total_tests:02d}: {test_name}")
        if details:
            print(f"        -> {details}")

# 1. Health Check
st, res = make_request("/health")
assert_test(st == 200 and res.get("status") == "healthy", "GET /health Check", f"Region: {res.get('region')}, Hall: {res.get('hall')}")

# 2. Authentication: Admin Login
st, res = make_request("/auth/login", method="POST", body={"roll_no": "SECY01", "password": "secy123"})
admin_token = res.get("token")
assert_test(st == 200 and admin_token and res.get("user", {}).get("role") == "ADMIN", "POST /auth/login (Mess Secretary Admin)", f"Admin: {res.get('user', {}).get('name')}")

# Reset Database to clean state via Admin Reseed
st, res = make_request("/admin/reseed", method="POST", token=admin_token)
assert_test(st == 200, "POST /admin/reseed Reset Initial State", f"Database re-seeded: {res.get('message')}")

# 3. Authentication: Boarder Login
st, res = make_request("/auth/login", method="POST", body={"roll_no": "23ME10045", "password": "pass123"})
boarder_token = res.get("token")
boarder_user = res.get("user", {})
initial_billed = int(boarder_user.get("total_billed", 0))
assert_test(st == 200 and boarder_token and boarder_user.get("role") == "BOARDER", "POST /auth/login (Boarder)", f"Welcome {boarder_user.get('name')}, Initial Billed: ₹{initial_billed}")

# 4. Authentication: Staff Login
st, res = make_request("/auth/login", method="POST", body={"roll_no": "STAFF01", "password": "staff123"})
staff_token = res.get("token")
assert_test(st == 200 and staff_token and res.get("user", {}).get("role") == "STAFF", "POST /auth/login (Mess Staff Scanner)", f"Scanner Agent: {res.get('user', {}).get('name')}")

# 5. Authentication: Bad Password Rejection
st, res = make_request("/auth/login", method="POST", body={"roll_no": "23ME10045", "password": "wrongpassword"})
assert_test(st == 401, "POST /auth/login Invalid Credentials Rejection", f"Status: {st}, Error: {res.get('error')}")

# 6. GET /meals
st, res = make_request("/meals?roll_no=23ME10045", token=boarder_token)
meals = res.get("meals", [])
assert_test(st == 200 and len(meals) >= 4, "GET /meals Fetch Today & Tomorrow Slots", f"Retrieved {len(meals)} meal slots across {res.get('today')} & {res.get('tomorrow')}")

# Select an unbooked slot (e.g. Tomorrow's Breakfast ₹45)
tomorrow = res.get("tomorrow")
target_meal_id = f"MEAL#{tomorrow}#BREAKFAST"
target_meal_price = 45

# 7. (a) Opt-In immediately increments total_billed
st, res = make_request("/meals/opt-in", method="POST", body={"meal_id": target_meal_id, "demo_override": True}, token=boarder_token)
booking = res.get("booking", {})
qr_token = booking.get("qr_token")
billed_after_optin = int(res.get("total_billed", 0))
expected_optin_billed = initial_billed + target_meal_price
assert_test(
    st == 200 and qr_token and billed_after_optin == expected_optin_billed,
    f"(a) Opt-In Immediately Bills Boarder: ₹{initial_billed} -> ₹{billed_after_optin}",
    f"Price: ₹{booking.get('price')}, Status: {booking.get('status')}, Remaining: ₹{res.get('remaining_deposit')}"
)

# 8. (b) Opt-Out before cutoff refunds total_billed cleanly
st, res = make_request("/meals/opt-out", method="POST", body={"meal_id": target_meal_id, "demo_override": True}, token=boarder_token)
billed_after_optout = int(res.get("total_billed", 0))
assert_test(
    st == 200 and billed_after_optout == initial_billed and res.get("refund_amount") == target_meal_price,
    f"(b) Opt-Out Cleanly Refunds Boarder: ₹{billed_after_optin} -> ₹{billed_after_optout}",
    f"Refunded: ₹{res.get('refund_amount')}, Remaining: ₹{res.get('remaining_deposit')}"
)

# Duplicate Opt-Out Rejection
st, res = make_request("/meals/opt-out", method="POST", body={"meal_id": target_meal_id, "demo_override": True}, token=boarder_token)
assert_test(st == 400, "Duplicate Opt-Out Rejected", f"Status: {st}, Error: {res.get('error')}")

# 9. Re-Opt-In for QR Scan Plate Redemption Test
st, res = make_request("/meals/opt-in", method="POST", body={"meal_id": target_meal_id, "demo_override": True}, token=boarder_token)
booking = res.get("booking", {})
qr_token = booking.get("qr_token")
current_billed = int(res.get("total_billed", 0))
assert_test(st == 200 and qr_token, f"Re-Opt-In for Plate Redemption ({target_meal_id})", f"Pre-Billed: ₹{current_billed}")

# Duplicate Opt-In Prevention
st, res = make_request("/meals/opt-in", method="POST", body={"meal_id": target_meal_id, "demo_override": True}, token=boarder_token)
assert_test(st == 400, "Duplicate Opt-In Blocked", f"Status: {st}, Error: {res.get('error')}")

# 10. Tampered QR Code Rejection
tampered_qr = qr_token[:-6] + "XYZ123"
st, res = make_request("/meals/scan", method="POST", body={"qr_token": tampered_qr}, token=staff_token)
assert_test(st == 400, "Tampered QR Signature Rejection", f"Status: {st}, Msg: {res.get('error')}")

# 11. (c) Staff QR scan marks REDEEMED without double-charging
st, res = make_request("/meals/scan", method="POST", body={"qr_token": qr_token}, token=staff_token)
redemption = res.get("redemption", {})
total_billed_after_scan = int(redemption.get("total_billed_to_date", 0))
assert_test(
    st == 200 and res.get("success") is True and total_billed_after_scan == current_billed and redemption.get("prepaid_at_opt_in") is True,
    "(c) Staff QR Scan Plate Redemption (Zero Double-Charge)",
    f"Pre-paid at Opt-In: {redemption.get('prepaid_at_opt_in')}, Total Billed: ₹{total_billed_after_scan} (unchanged from opt-in)"
)

# 12. (d) Duplicate Scan Rejection (HTTP 409 Replay Protection)
st, res = make_request("/meals/scan", method="POST", body={"qr_token": qr_token}, token=staff_token)
assert_test(
    st == 409 and res.get("error") == "DUPLICATE_SCAN_REJECTED",
    "(d) Replay Protection: Duplicate Scan Rejection (HTTP 409)",
    f"Status: {st}, Message: {res.get('message')}"
)

# 13. Comprehend Review Submission on Redeemed Meal
review_body = {
    "meal_id": target_meal_id,
    "rating": 5,
    "comment": "The Masala Dosa was crispy, sambar piping hot, and coconut chutney fresh! Best RP Hall breakfast."
}
st, res = make_request("/meals/review", method="POST", body=review_body, token=boarder_token)
rev = res.get("review", {})
assert_test(st == 200 and rev.get("sentiment") in ["POSITIVE", "NEUTRAL"], "POST /meals/review AI Sentiment & Keyphrase Analysis", f"Sentiment: {rev.get('sentiment')} ({rev.get('sentiment_scores')}), Key Phrases: {rev.get('key_phrases')}")

# 14. Unredeemed Meal Review Prevention
unbooked_for_review = [m["meal_id"] for m in meals if not m.get("booking") and m["meal_id"] != target_meal_id]
unbooked_id = unbooked_for_review[0] if unbooked_for_review else f"MEAL#{tomorrow}#SNACKS"
st, res = make_request("/meals/review", method="POST", body={"meal_id": unbooked_id, "rating": 1, "comment": "Food was bad"}, token=boarder_token)
assert_test(st == 403, "Unredeemed Meal Review Blocked (Verified Diner Rule)", f"Status: {st}, Msg: {res.get('error')}")

# 15. Admin Menu Update
update_payload = {
    "meal_id": target_meal_id,
    "menu_items": ["Mysore Masala Dosa", "Sambar", "Coconut & Tomato Chutney", "Boiled Egg / Banana", "Filter Coffee"],
    "price": 50
}
st, res = make_request("/meals/update-menu", method="POST", body=update_payload, token=admin_token)
assert_test(st == 200 and res.get("updated_meal", {}).get("menu_items") is not None, "POST /meals/update-menu (Admin Access)", f"Updated Menu Items: {res.get('updated_meal', {}).get('menu_items')}")

# 16. Unauthorized Menu Update Rejection (Boarder trying Admin route)
st, res = make_request("/meals/update-menu", method="POST", body=update_payload, token=boarder_token)
assert_test(st == 403, "Menu Update Forbidden for Boarder", f"Status: {st}, Error: {res.get('error')}")

# 17. Hall Mess Dashboard Stats & Wastage Analysis
st, res = make_request("/dashboard")
assert_test(
    st == 200 and "average_savings_per_student_inr" in res and "sentiment_breakdown" in res,
    "GET /dashboard Analytics & Wastage Report",
    f"Avg Savings: ₹{res.get('average_savings_per_student_inr')}, Wastage Reduction: {res.get('estimated_wastage_reduction_percent')}%, Top Sentiments: {res.get('sentiment_breakdown')}"
)

print("\n-------------------------------------------------------")
print(f"  VERIFICATION SUMMARY: {passed_tests}/{total_tests} TESTS PASSED")
print("-------------------------------------------------------\n")

if passed_tests == total_tests:
    print("[SUCCESS] All OptiMess Opt-In Billing & QR Plate Redemption safeguards verified successfully on AWS!")
    sys.exit(0)
else:
    print("[FAIL] Some tests did not pass.")
    sys.exit(1)
