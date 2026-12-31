output "lambda_function_url" {
  description = "Live HTTPS endpoint for the Cloud Resume API"
  value       = aws_lambda_function_url.resume_api_url.function_url
}

output "dynamodb_table_name" {
  description = "DynamoDB table storing visitor stats and contact messages"
  value       = aws_dynamodb_table.resume_data.name
}

output "lambda_role_arn" {
  description = "ARN of the least-privilege IAM execution role"
  value       = aws_iam_role.lambda_exec.arn
}