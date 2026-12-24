import { expect, jest, test } from "@jest/globals";
import { demoJobName } from "@mediaforge/contracts";
import { UnrecoverableError } from "bullmq";
import { processJob, TransientError } from "../src/processor.js";
import { jobId, workerConnection } from "../src/queue.js";
import { config, job } from "./fixtures.js";

test("maximum retry and retention settings map to bounded queue options", () => {
  const settings = config({
    QUEUE_ATTEMPTS: "5",
    QUEUE_BACKOFF_MS: "10000",
    QUEUE_COMPLETED_COUNT: "1000",
    QUEUE_COMPLETED_AGE_SECONDS: "86400",
    QUEUE_FAILED_COUNT: "2000",
    QUEUE_FAILED_AGE_SECONDS: "604800",
  });
  expect(settings.jobs).toEqual({
    attempts: 5,
    backoff: { type: "exponential", delay: 10000 },
    removeOnComplete: { count: 1000, age: 86400 },
    removeOnFail: { count: 2000, age: 604800 },
    stackTraceLimit: 0,
  });
  const { retryStrategy } = workerConnection(settings.redis);
  expect([1, 9, 10, 11].map(retryStrategy)).toEqual([500, 4500, 5000, 5000]);
  expect(() => config({ QUEUE_BACKOFF_MS: "10001" })).toThrow(
    new Error("Invalid environment configuration: QUEUE_BACKOFF_MS"),
  );
});

test("a reused operation ID cannot bypass schema validation or allow extra result fields", async () => {
  const input = { id: jobId(job), name: demoJobName, data: job };
  const processor = jest.fn(async () => ({ doubled: 2, extra: "private" }));
  await expect(
    processJob({ ...input, data: { ...job, schemaVersion: 0 } }, processor),
  ).rejects.toThrow(UnrecoverableError);
  expect(processor).not.toHaveBeenCalled();
  await expect(processJob(input, processor)).rejects.toThrow(
    new Error("Permanent processor failure"),
  );
  await expect(processJob(input)).resolves.toEqual({ doubled: 2_000_000 });
});

test("async failures require the transient error class even when names match", async () => {
  const input = { id: jobId(job), name: demoJobName, data: job };
  const fake = Object.assign(new Error("private"), { name: "TransientError" });
  await expect(
    processJob(input, async () => {
      throw fake;
    }),
  ).rejects.toMatchObject({ name: "UnrecoverableError", message: "Permanent processor failure" });
  await expect(
    processJob(input, async () => {
      throw new TransientError("private");
    }),
  ).rejects.toMatchObject({ name: "Error", message: "Transient processor failure" });
});
