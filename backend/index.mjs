import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  UpdateCommand,
  PutCommand,
} from "@aws-sdk/lib-dynamodb";
import { randomUUID } from "node:crypto";

// Initialize outside handler so Lambda reuses connections across warm invocations
const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.TABLE_NAME || "cloud-resume-data";

const jsonResponse = (statusCode, body) => ({
  statusCode,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const handler = async (event) => {
  const method = event.requestContext?.http?.method || "GET";
  const path = event.rawPath || "/";

  try {
    // 1. Health check
    if (method === "GET" && path === "/") {
      return jsonResponse(200, {
        status: "ok",
        service: "cloud-resume-api",
        endpoints: ["GET /visitors", "POST /visitors", "POST /contact"],
      });
    }

    // 2. Read current visitor count
    if (method === "GET" && path === "/visitors") {
      const result = await docClient.send(
        new GetCommand({
          TableName: TABLE_NAME,
          Key: { pk: "STATS", sk: "VISITORS" },
        })
      );
      return jsonResponse(200, { count: result.Item?.count ?? 0 });
    }

    // 3. Atomically increment visitor count
    if (method === "POST" && path === "/visitors") {
      const result = await docClient.send(
        new UpdateCommand({
          TableName: TABLE_NAME,
          Key: { pk: "STATS", sk: "VISITORS" },
          UpdateExpression: "SET #c = if_not_exists(#c, :zero) + :inc",
          ExpressionAttributeNames: { "#c": "count" },
          ExpressionAttributeValues: { ":zero": 0, ":inc": 1 },
          ReturnValues: "UPDATED_NEW",
        })
      );
      return jsonResponse(200, { count: result.Attributes.count });
    }

    // 4. Save contact form submission
    if (method === "POST" && path === "/contact") {
      const rawBody = event.isBase64Encoded
        ? Buffer.from(event.body || "", "base64").toString("utf-8")
        : event.body || "{}";

      let body;
      try {
        body = JSON.parse(rawBody);
      } catch {
        return jsonResponse(400, { error: "Invalid JSON payload" });
      }

      const name = body.name?.trim();
      const email = body.email?.trim();
      const message = body.message?.trim();

      if (!name || !email || !message) {
        return jsonResponse(400, {
          error: "name, email, and message are required",
        });
      }

      const timestamp = new Date().toISOString();
      const id = randomUUID().slice(0, 8);

      await docClient.send(
        new PutCommand({
          TableName: TABLE_NAME,
          Item: {
            pk: "CONTACT",
            sk: `MSG#${timestamp}#${id}`,
            name,
            email,
            message,
            createdAt: timestamp,
          },
        })
      );

      return jsonResponse(201, {
        message: "Message saved successfully",
        id,
        createdAt: timestamp,
      });
    }

    return jsonResponse(404, { error: `Route not found: ${method} ${path}` });
  } catch (err) {
    console.error("Lambda error:", err);
    return jsonResponse(500, { error: "Internal server error" });
  }
};