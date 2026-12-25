import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, test } from "node:test";
import {
  apiInfoResponseSchema,
  errorResponseSchema,
  livenessResponseSchema,
} from "@mediaforge/contracts";
import { createApp } from "../src/app.ts";
import { loadEnv } from "../src/config/env.ts";

const config = loadEnv({ NODE_ENV: "test", LOG_LEVEL: "silent" });
let server;
let baseUrl;

before(async () => {
  server = createApp({ config }).listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  if (server?.listening) await server[Symbol.asyncDispose]();
});

for (const [path, schema] of [
  ["/api/v1", apiInfoResponseSchema],
  ["/health/live", livenessResponseSchema],
]) {
  test(`GET ${path} returns its success contract`, async () => {
    const origin = "http://127.0.0.1:5173";
    const response = await globalThis.fetch(baseUrl + path, { headers: { origin } });
    assert.equal(response.status, 200);
    assert.ok(response.headers.get("x-request-id"));
    assert.equal(response.headers.get("access-control-allow-origin"), origin);
    assert.equal(response.headers.get("access-control-allow-credentials"), null);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    const body = await response.json();
    assert.deepEqual(schema.parse(body), body);
  });
}

for (const [status, code, message, body] of [
  [404, "NOT_FOUND", "The requested resource was not found."],
  [400, "INVALID_JSON", "The request body contains malformed JSON.", '{"private":'],
  [
    413,
    "PAYLOAD_TOO_LARGE",
    "The request body is too large.",
    JSON.stringify(["x".repeat(1024 ** 2)]),
  ],
]) {
  test(`${status} ${code} returns a sanitized error with the header request ID`, async () => {
    const response = await globalThis.fetch(baseUrl + "/unknown", {
      method: body === undefined ? "GET" : "POST",
      headers: { "content-type": "application/json", origin: "https://example.org" },
      body,
    });
    assert.equal(response.status, status);
    assert.equal(response.headers.get("access-control-allow-origin"), null);
    const payload = await response.json();
    assert.deepEqual(errorResponseSchema.parse(payload), payload);
    assert.deepEqual(payload, {
      error: {
        code,
        message,
        requestId: response.headers.get("x-request-id"),
        correlationId: null,
        retryable: false,
        details: null,
      },
    });
  });
}
