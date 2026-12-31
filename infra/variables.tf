variable "aws_region" {
  description = "AWS region where the serverless backend runs"
  type        = string
  default     = "ap-south-1"
}

variable "allowed_origins" {
  description = "Frontend origins allowed to call the Lambda Function URL"
  type        = list(string)
  default     = ["https://aws-cloud-resume-serverless.amplify.app"]
}