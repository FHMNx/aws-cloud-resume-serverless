# AWS Serverless Cloud Resume & Portfolio API

A production serverless portfolio and REST API built on AWS, featuring a live atomic visitor counter, a contact form backed by single-table DynamoDB storage, automated GitHub CI/CD, and strict least-privilege IAM security—running at **$0 idle cost**.

**Live Demo:** [https://aws-cloud-resume-serverless.amplify.app](https://aws-cloud-resume-serverless.amplify.app)

---

## Architecture

```mermaid
flowchart LR
    U[Visitor Browser] -->|HTTPS| A[AWS Amplify Hosting\nReact + Vite + TypeScript]
    U -->|CORS-Restricted Fetch\nGET / POST| L[AWS Lambda Function URL\nNode.js 22 ESM · cloud-resume-api]
    L -->|Least-Privilege IAM Role\nGetItem · PutItem · UpdateItem| D[(Amazon DynamoDB\ncloud-resume-data\nOn-Demand)]
    L -->|Execution Logs| CW[Amazon CloudWatch Logs]
    GH[GitHub main branch] -->|Auto Build & Deploy| A
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React, TypeScript, Vite |
| **Hosting & CI/CD** | AWS Amplify (connected to GitHub `main` branch) |
| **Compute / API** | AWS Lambda (`nodejs22.x`, ES Modules, Function URL) |
| **Database** | Amazon DynamoDB (On-Demand capacity, Single-Table Design) |
| **AWS SDK** | AWS SDK for JavaScript v3 (`@aws-sdk/lib-dynamodb`) |
| **Security & FinOps** | AWS IAM (Least-Privilege Inline Policy), Strict CORS, AWS Budgets |
| **Region** | `ap-south-1` (Asia Pacific - Mumbai) |

---

## Single-Table DynamoDB Design (`cloud-resume-data`)

Both visitor analytics and contact submissions share one DynamoDB table using composite primary keys (`pk`, `sk`):

| Entity | Partition Key (`pk`) | Sort Key (`sk`) | Attributes |
| :--- | :--- | :--- | :--- |
| **Visitor Counter** | `STATS` | `VISITORS` | `count` (Number, atomically incremented via `if_not_exists`) |
| **Contact Message** | `CONTACT` | `MSG#<ISO_TIMESTAMP>#<UUID>` | `name`, `email`, `message`, `createdAt` |

---

## API Endpoints

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Service health check and endpoint manifest |
| `GET` | `/visitors` | Reads the current visitor count |
| `POST` | `/visitors` | Atomically increments and returns the visitor count |
| `POST` | `/contact` | Validates JSON payload (`name`, `email`, `message`) and stores it in DynamoDB |

---

## Security & Cost Engineering Highlights

* **Least-Privilege IAM Execution Role:** The Lambda function uses a dedicated role (`cloud-resume-lambda-role`) granted only `AWSLambdaBasicExecutionRole` plus an inline policy restricted to `dynamodb:GetItem`, `dynamodb:PutItem`, and `dynamodb:UpdateItem` on the `cloud-resume-data` table ARN (no `Scan`, no `DeleteItem`, and no wildcard `*` resources).
* **Origin-Locked CORS:** The Lambda Function URL restricts browser access exclusively to the production Amplify domain (`https://aws-cloud-resume-serverless.amplify.app`) for `GET` and `POST` requests.
* **Environment Isolation:** API endpoints are injected at build time via `VITE_API_URL` in AWS Amplify and kept out of source control via `.gitignore`.
* **Zero Idle Cost:** Built entirely with pay-per-request serverless services (Amplify, Lambda, DynamoDB On-Demand) guarded by AWS Budgets alerts.

---

## Project Structure

```text
aws-cloud-resume-serverless/
├── backend/
│   └── index.mjs          # AWS Lambda handler (Node.js 22 + AWS SDK v3)
├── frontend/
│   ├── src/
│   │   ├── App.tsx        # Cloud Resume UI, visitor sync & contact form
│   │   ├── index.css      # Responsive dark UI styling
│   │   └── main.tsx       # React entry point
│   ├── .env.example       # Required environment variable template
│   └── package.json
└── README.md
```

---

## Local Development

1. Clone the repository and install frontend dependencies:
   ```bash
   git clone [https://github.com/FHMNx/aws-cloud-resume-serverless.git](https://github.com/FHMNx/aws-cloud-resume-serverless.git)
   cd aws-cloud-resume-serverless/frontend
   npm install
   ```
2. Create `frontend/.env.local` from the example template:
   ```env
   VITE_API_URL=[https://your-lambda-function-url.lambda-url.ap-south-1.on.aws](https://your-lambda-function-url.lambda-url.ap-south-1.on.aws)
   ```
3. Start the Vite dev server:
   ```bash
   npm run dev
   ```