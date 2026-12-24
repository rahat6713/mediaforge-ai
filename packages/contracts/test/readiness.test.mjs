import assert from "node:assert/strict";
import test from "node:test";
import {
  errorResponseSchema,
  readinessChecksSchema,
  readinessResponseSchema,
  readinessUnavailableSchema,
} from "@mediaforge/contracts";

const healthy = { postgres: "up", redis: "up" };

test("both required dependency states must be present and known", () => {
  for (const checks of [
    {},
    { redis: "up" },
    { postgres: "down" },
    { ...healthy, redis: "unknown" },
    { ...healthy, host: "private" },
  ]) {
    assert.equal(readinessChecksSchema.safeParse(checks).success, false);
  }
});

test("only two healthy dependencies can produce readiness success", () => {
  const data = { status: "ready", checks: healthy };
  const response = { success: true, data };
  assert.deepEqual(readinessResponseSchema.parse(response), response);
  for (const key of Object.keys(healthy)) {
    const checks = { ...healthy, [key]: "down" };
    assert.equal(
      readinessResponseSchema.safeParse({ success: true, data: { ...data, checks } }).success,
      false,
    );
  }
});

test("unavailable readiness uses the retryable error envelope with at least one failure", () => {
  const error = {
    code: "SERVICE_NOT_READY",
    message: "Required dependencies are unavailable",
    retryable: true,
    requestId: "request",
    correlationId: null,
    details: { postgres: "up", redis: "down" },
  };
  assert.deepEqual(readinessUnavailableSchema.parse({ error }), { error });
  assert.deepEqual(errorResponseSchema.parse({ error }), { error });
  for (const invalid of [
    { success: false, error },
    { error: { ...error, details: healthy } },
    { error: { ...error, retryable: false } },
  ]) {
    assert.equal(readinessUnavailableSchema.safeParse(invalid).success, false);
  }
});
