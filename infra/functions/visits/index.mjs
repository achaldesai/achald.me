// Lambda function behind /api/visits. GET reads the visit count, POST adds one to it.
import { DynamoDBClient, GetItemCommand, UpdateItemCommand } from "@aws-sdk/client-dynamodb";

export function createHandler(db, tableName) {
  const item = { TableName: tableName, Key: { id: { S: "site" } } };

  const read = async () => (await db.send(new GetItemCommand(item))).Item;

  // DynamoDB does the adding, so visits at the same moment are all counted.
  const add = async () => {
    const update = new UpdateItemCommand({
      ...item,
      UpdateExpression: "ADD visits :one",
      ExpressionAttributeValues: { ":one": { N: "1" } },
      ReturnValues: "UPDATED_NEW",
    });
    return (await db.send(update)).Attributes;
  };

  return async (event) => {
    const counter = event.requestContext.http.method === "POST" ? await add() : await read();
    return {
      statusCode: 200,
      headers: { "content-type": "application/json", "cache-control": "no-store" },
      body: JSON.stringify({ visits: Number(counter?.visits.N ?? 0) }),
    };
  };
}

export const handler = createHandler(new DynamoDBClient(), process.env.TABLE_NAME);
