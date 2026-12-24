import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import {
  apiInfoResponseSchema,
  errorResponseSchema,
  livenessResponseSchema,
  successResponseSchema,
} from "@mediaforge/contracts";

test("success envelopes validate their payload and require literal true", () => {
  const schema = successResponseSchema(z.number());
  const response = { success: true, data: 0 };
  assert.deepEqual(schema.parse(response), response);
  assert.equal(schema.safeParse({ success: true, data: "0" }).success, false);
  assert.equal(schema.safeParse({ success: false, data: 0 }).success, false);
  assert.equal(schema.safeParse({ success: true }).success, false);
});

test("service identity and liveness use distinct literal payloads", () => {
  const info = { success: true, data: { service: "mediaforge-api", version: "v1" } };
  const live = { success: true, data: { status: "live" } };
  assert.deepEqual(apiInfoResponseSchema.parse(info), info);
  assert.deepEqual(livenessResponseSchema.parse(live), live);
  assert.equal(apiInfoResponseSchema.safeParse(live).success, false);
  assert.equal(livenessResponseSchema.safeParse(info).success, false);
  assert.equal(
    apiInfoResponseSchema.safeParse({ ...info, data: { ...info.data, version: "v2" } }).success,
    false,
  );
  assert.equal(
    livenessResponseSchema.safeParse({ ...live, data: { status: "ready" } }).success,
    false,
  );
});

const error = {
  code: "NOT_FOUND",
  message: "The requested resource was not found.",
  requestId: "req-1",
  correlationId: null,
  retryable: false,
  details: null,
};

test("error metadata supports nulls, correlation IDs and structured JSON", () => {
  assert.deepEqual(errorResponseSchema.parse({ error }), { error });
  const enriched = {
    error: { ...error, correlationId: "corr-1", details: { fields: ["name"], count: 1 } },
  };
  assert.deepEqual(errorResponseSchema.parse(enriched), enriched);
});

test("every error field must be present and defined", () => {
  for (const key of Object.keys(error)) {
    const partial = { ...error };
    delete partial[key];
    assert.equal(errorResponseSchema.safeParse({ error: partial }).success, false, key);
    assert.equal(
      errorResponseSchema.safeParse({ error: { ...error, [key]: undefined } }).success,
      false,
      key,
    );
  }
});

test("reject mixed envelopes, invalid metadata and non-JSON details", () => {
  for (const invalid of [
    { success: false, error },
    { success: true, error, data: {} },
    { error: { ...error, requestId: null } },
    { error: { ...error, correlationId: 1 } },
    { error: { ...error, retryable: "false" } },
    { error: { ...error, details: [undefined] } },
  ]) {
    assert.equal(errorResponseSchema.safeParse(invalid).success, false);
  }
});
