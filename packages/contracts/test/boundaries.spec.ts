import { expect, test } from "@jest/globals";
import {
  demoJobSchema,
  demoResultSchema,
  errorResponseSchema,
  readinessUnavailableSchema,
  readinessResponseSchema,
} from "../src/index.js";

test("accepts both ends of the job and result ranges with a maximum-length operation ID", () => {
  for (const value of [0, 1_000_000]) {
    const job = { schemaVersion: 1, operationId: "a".repeat(64), payload: { value } };
    expect(demoJobSchema.parse(job)).toEqual(job);
    expect(demoResultSchema.parse({ doubled: value * 2 })).toEqual({ doubled: value * 2 });
  }
  for (const doubled of [-2, 0.5, NaN, Infinity, "2"]) {
    expect(demoResultSchema.safeParse({ doubled }).success).toBe(false);
  }
});

test("rejects nonfinite values deep inside error details and empty identifiers", () => {
  const error = {
    code: "TEST",
    message: "Test",
    requestId: "r",
    correlationId: "c",
    retryable: false,
    details: { fields: [null, { value: 0 }] },
  };
  expect(errorResponseSchema.parse({ error })).toEqual({ error });
  for (const patch of [
    { requestId: "" },
    { correlationId: "" },
    { details: { fields: [null, { value: Infinity }] } },
  ]) {
    expect(errorResponseSchema.safeParse({ error: { ...error, ...patch } }).success).toBe(false);
  }
});

test("readiness forbids extra diagnostic fields even on otherwise valid responses", () => {
  const checks = { postgres: "up", redis: "up" };
  const data = { status: "ready", checks, trace: "internal" };
  expect(readinessResponseSchema.safeParse({ success: true, data }).success).toBe(false);
  const error = {
    code: "SERVICE_NOT_READY",
    message: "Required dependencies are unavailable",
    requestId: "r",
    correlationId: null,
    retryable: true,
    details: { ...checks, redis: "down" },
  };
  expect(readinessUnavailableSchema.parse({ error })).toEqual({ error });
  expect(
    readinessUnavailableSchema.safeParse({ error: { ...error, cause: "internal" } }).success,
  ).toBe(false);
});
