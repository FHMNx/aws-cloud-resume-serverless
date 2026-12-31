# 1. Single-Table Amazon DynamoDB (On-Demand)
resource "aws_dynamodb_table" "resume_data" {
  name         = "cloud-resume-data"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "pk"
  range_key    = "sk"

  attribute {
    name = "pk"
    type = "S"
  }

  attribute {
    name = "sk"
    type = "S"
  }

  tags = {
    Project = "cloud-resume-serverless"
  }
}

# 2. Dedicated Least-Privilege IAM Role for Lambda
resource "aws_iam_role" "lambda_exec" {
  name        = "cloud-resume-lambda-role"
  description = "Allows Lambda functions to call AWS services on your behalf."

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          Service = "lambda.amazonaws.com"
        }
        Action = "sts:AssumeRole"
      }
    ]
  })
}

# CloudWatch Logs permission
resource "aws_iam_role_policy_attachment" "lambda_basic_logs" {
  role       = aws_iam_role.lambda_exec.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

# Scoped DynamoDB access (GetItem, PutItem, UpdateItem on this single table only)
resource "aws_iam_role_policy" "dynamodb_least_privilege" {
  name = "CloudResumeDynamoDBLeastPrivilege"
  role = aws_iam_role.lambda_exec.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "CloudResumeDynamoDBAccess"
        Effect = "Allow"
        Action = [
          "dynamodb:GetItem",
          "dynamodb:PutItem",
          "dynamodb:UpdateItem"
        ]
        Resource = aws_dynamodb_table.resume_data.arn
      }
    ]
  })
}

# 3. Package backend/index.mjs into a zip file automatically
data "archive_file" "lambda_zip" {
  type        = "zip"
  source_file = "${path.module}/../backend/index.mjs"
  output_path = "${path.module}/build/lambda.zip"
}

# 4. AWS Lambda Function (Node.js 22 ESM)
resource "aws_lambda_function" "resume_api" {
  function_name    = "cloud-resume-api"
  description      = "Serverless API for Cloud Resume (atomic visitor counter and contact form)"
  role             = aws_iam_role.lambda_exec.arn
  runtime          = "nodejs22.x"
  handler          = "index.handler"
  architectures    = ["x86_64"]
  memory_size      = 128
  timeout          = 3
  filename         = data.archive_file.lambda_zip.output_path
  source_code_hash = data.archive_file.lambda_zip.output_base64sha256
}

# 5. Lambda Function URL with Origin-Locked CORS
resource "aws_lambda_function_url" "resume_api_url" {
  function_name      = aws_lambda_function.resume_api.function_name
  authorization_type = "NONE"

  cors {
    allow_credentials = false
    allow_origins     = var.allowed_origins
    allow_methods     = ["GET", "POST"]
    allow_headers     = ["content-type"]
  }
}