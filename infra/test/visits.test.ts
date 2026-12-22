import assert from "node:assert/strict";
import { test } from "node:test";
import { GetItemCommand, UpdateItemCommand } from "@aws-sdk/client-dynamodb";
import { createHandler } from "../functions/visits/index.mjs";

/** Stands in for DynamoDB: one counter that only the real commands can read or change. */
const database = (visits?: number) => ({
  visits,
  async send(command: GetItemCommand | UpdateItemCommand) {
    assert.equal(command.input.TableName, "visits-table");
    assert.deepEqual(command.input.Key, { id: { S: "site" } });
    if (command instanceof UpdateItemCommand) {
      assert.equal(command.input.UpdateExpression, "ADD visits :one");
      assert.deepEqual(command.input.ExpressionAttributeValues, { ":one": { N: "1" } });
      assert.equal(command.input.ReturnValues, "UPDATED_NEW");
      this.visits = (this.visits ?? 0) + 1;
      return { Attributes: { visits: { N: String(this.visits) } } };
    }
    return this.visits === undefined ? {} : { Item: { visits: { N: String(this.visits) } } };
  },
});

const request = async (db: ReturnType<typeof database>, method: string) => {
  const response = await createHandler(db, "visits-table")({ requestContext: { http: { method } } });
  return { ...response, body: JSON.parse(response.body) };
};

test("GET returns the count without changing it", async () => {
  const db = database(41);
  assert.deepEqual((await request(db, "GET")).body, { visits: 41 });
  assert.equal(db.visits, 41);
});

test("GET returns 0 before the first visit", async () => {
  assert.deepEqual((await request(database(), "GET")).body, { visits: 0 });
});

test("POST adds one visit and returns the new count", async () => {
  const db = database(41);
  assert.deepEqual((await request(db, "POST")).body, { visits: 42 });
  assert.equal(db.visits, 42);
});

test("answers are JSON that nothing may cache", async () => {
  const { statusCode, headers } = await request(database(1), "GET");
  assert.equal(statusCode, 200);
  assert.deepEqual(headers, { "content-type": "application/json", "cache-control": "no-store" });
});
