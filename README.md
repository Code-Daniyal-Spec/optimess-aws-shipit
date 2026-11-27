# OptiMess — Pay-Per-Meal Hall Mess Opt-In & QR Redemption System

**OptiMess** replaces rigid flat-fee semester mess billing at **Rajendra Prasad Hall of Residence, IIT Kharagpur** with a transparent, zero-waste pay-per-meal system powered by serverless AWS infrastructure (`ap-southeast-2`).

---

## 1. Problem & Solution (Idea Brief)
* **The Problem:** Hostel boarders pay a lump-sum semester mess fee upfront regardless of how many meals they skip, leading to unrefunded student expenses, uncertain daily headcounts for mess staff, and large-scale food wastage.
* **The Solution:** Boarders opt in or opt out of individual meals (**Breakfast ₹45**, **Lunch ₹75**, **Snacks ₹30**, **Dinner ₹80**) up to **1 hour before mess timings begin** (`6:00 AM`, `11:00 AM`, `3:00 PM`, `6:00 PM` IST):
  * **Opt-In (Before Cutoff):** Immediately bills the authoritative server-side meal price, locks the kitchen's exact prep headcount, and issues a cryptographically signed QR pass.
  * **Opt-Out (Before Cutoff):** Automatically refunds 100% of the meal charge and decrements the prep count. After cutoff, bookings lock so cooked food never goes to waste.
  * **QR Counter Scan:** Mess staff scan the QR pass (via webcam, token paste, or 1-click demo queue) to verify plate redemption without double-charging and block duplicate/replay scans (`HTTP 409`).
  * **Verified Diner Accountability:** Only boarders with a `REDEEMED` meal pass can submit ratings and feedback, which **Amazon Comprehend** analyzes in real time for sentiment and dish-level key phrases.

---

## 2. Serverless AWS Architecture (`ap-southeast-2`)

```text
[ React + Vite + Tailwind (AWS Amplify) ]
                   │  HTTPS (REST + CORS)
                   ▼
[ AWS Lambda (Python 3.12 Function URL) ] ──► [ Amazon Comprehend ]
                   │                            (Sentiment & Key Phrases)
                   ▼
[ Amazon DynamoDB: OptiMessTable ]
  • USER#<roll_no> / PROFILE        (PBKDF2 auth, deposit, total_billed, meals_redeemed)
  • MEAL#<date>#<slot> / META       (Menu, price, 1-hr IST cutoff, opted_in & redeemed counts)
  • MEAL#<date>#<slot> / USER#<id>  (OPTED_IN -> REDEEMED/CANCELLED, HMAC-SHA256 QR token)
  • MEAL#<date>#<slot> / REVIEW#<id>(Verified rating + Comprehend NLP insights)
```

### AWS Services Used & Why (Build Summary)
* **AWS Amplify:** Continuous GitHub deployment and global HTTPS hosting for the React/Vite single-page app with zero server upkeep.
* **AWS Lambda (Python 3.12 + Function URL):** Stateless API backend handling authentication, server-side price enforcement, HMAC-SHA256 QR signing, and atomic billing transitions.
* **Amazon DynamoDB (On-Demand Single-Table):** Sub-10ms storage with conditional updates (`ConditionExpression`) that prevent double-billing, duplicate plate scans, and race conditions.
* **Amazon Comprehend:** Real-time `detect_sentiment` and `detect_key_phrases` NLP analysis on post-meal student reviews to give the Hall Mess Secretary actionable food-quality metrics.
* **AWS IAM:** Least-privilege execution role (`OptiMessLambdaRole`) scoped strictly to `OptiMessTable`, Comprehend read APIs, and CloudWatch Logs.

---

## 3. Judge Demo Credentials (1-Click Login Available on UI)
| Role | ID / Roll Number | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Boarder 1** | `23ME10045` | `pass123` | View RP Hall deposit/savings, opt in/out (with Demo Cutoff Override), view QR pass, submit verified meal reviews |
| **Boarder 2** | `23CS10012` | `pass123` | Secondary student account for multi-boarder headcount testing |
| **Mess Staff** | `STAFF01` | `staff123` | Webcam QR scanner, token verifier, 1-click Quick Demo Queue, duplicate-scan (`409`) block |
| **Hall Secretary** | `SECY01` | `secy123` | Wastage reduction analytics, Amazon Comprehend sentiment & keyword trends, live menu/price editor |

---

## 4. Repository Structure & Local Setup
```text
├── backend/
│   ├── lambda_function.py   # Serverless API, HMAC QR signing, conditional DynamoDB writes, Comprehend NLP
│   ├── deploy_aws.py        # Idempotent Boto3 infrastructure provisioner (ap-southeast-2)
│   └── test_api.py          # 20-test end-to-end verification suite against live Lambda URL
├── frontend/
│   ├── src/
│   │   ├── api.js           # REST client wrapper
│   │   └── components/      # BoarderView, StaffScannerView, AdminView, QrModal, ReviewModal, LoginModal
│   └── .env                 # VITE_API_URL pointing to Lambda Function URL
└── README.md
```

### Run Locally
```bash
cd frontend
npm install
npm run dev
```