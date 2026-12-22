import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

type Result = { uri?: string; statusCode?: number; headers?: { location: { value: string } } };

// CloudFront runs the file as a plain script, so load it the same way.
const source = readFileSync(join(__dirname, "../functions/rewrite.js"), "utf8");
const run = (uri: string): Result => runInNewContext(`${source}\nhandler(event)`, { event: { request: { uri } } });

for (const [uri, file] of [
  ["/", "/"],
  ["/resume", "/resume.html"],
  ["/resume.json", "/resume.json"],
  ["/_next/static/chunks/a.js", "/_next/static/chunks/a.js"],
  ["/no-such-page", "/no-such-page.html"],
  ["/v1.0/page", "/v1.0/page.html"],
]) {
  test(`${uri} is served from ${file}`, () => {
    assert.equal(run(uri).uri, file);
  });
}

for (const [uri, location] of [
  ["/resume/", "/resume"],
  ["/resume//", "/resume"],
  ["//", "/"],
  // A location starting with two slashes would send the visitor to another site.
  ["//evil.example/", "/evil.example"],
  ["/\\evil.example/", "/evil.example"],
]) {
  test(`${uri} redirects to ${location}`, () => {
    const response = run(uri);
    assert.equal(response.statusCode, 308);
    assert.equal(response.headers?.location.value, location);
  });
}
