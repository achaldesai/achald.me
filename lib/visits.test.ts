import assert from "node:assert/strict";
import { test } from "node:test";
import { countVisit } from "./visits.ts";

const monday = new Date("2026-12-21T09:00:00");
const tuesday = new Date("2026-12-22T09:00:00");

/** Stands in for the browser's storage and the counter's API. */
function browser({ online = true, storageBlocked = false } = {}) {
  const saved = new Map<string, string>();
  const state = { online, visits: 41, requests: [] as string[] };
  const blocked = () => {
    if (storageBlocked) throw new Error("storage is blocked");
  };
  const storage = {
    getItem: (key: string) => (blocked(), saved.get(key) ?? null),
    setItem: (key: string, value: string) => (blocked(), void saved.set(key, value)),
    removeItem: (key: string) => (blocked(), void saved.delete(key)),
  };
  const send = async (url: string, { method }: { method: string }) => {
    state.requests.push(`${method} ${url}`);
    if (!state.online) return new Response("<!DOCTYPE html>", { status: 404 });
    if (method === "POST") state.visits += 1;
    return Response.json({ visits: state.visits });
  };
  return { state, visit: (now: Date) => countVisit(() => storage, send, now) };
}

test("the first visit of the day is counted", async () => {
  const { state, visit } = browser();
  assert.equal(await visit(monday), 42);
  assert.deepEqual(state.requests, ["POST /api/visits"]);
});

test("a reload on the same day only reads the count", async () => {
  const { state, visit } = browser();
  await visit(monday);
  assert.equal(await visit(monday), 42);
  assert.deepEqual(state.requests, ["POST /api/visits", "GET /api/visits"]);
});

test("the next day counts again", async () => {
  const { visit } = browser();
  await visit(monday);
  assert.equal(await visit(tuesday), 43);
});

test("without storage it only reads, because every reload would count", async () => {
  const { state, visit } = browser({ storageBlocked: true });
  assert.equal(await visit(monday), 41);
  assert.deepEqual(state.requests, ["GET /api/visits"]);
});

test("a failed request gives no count, and the visit is counted on the next try", async () => {
  const { state, visit } = browser({ online: false });
  assert.equal(await visit(monday), null);
  state.online = true;
  assert.equal(await visit(monday), 42);
});
