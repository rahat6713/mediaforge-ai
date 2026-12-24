import { EventEmitter } from "node:events";
import { expect, jest, test } from "@jest/globals";
import { demoJobName } from "@mediaforge/contracts";
import { UnrecoverableError } from "bullmq";
import pino from "pino";
import { config } from "./fixtures.js";
import { startWorker } from "../src/lifecycle.js";

const run = jest.fn<() => Promise<void>>();
const close = jest.fn<(force: boolean) => Promise<void>>();
const Worker = jest.fn(() =>
  Object.assign(new EventEmitter(), { waitUntilReady: async () => {}, run, close }),
);
jest.unstable_mockModule("bullmq", () => ({ Worker, UnrecoverableError }));
const { createWorker } = await import("../src/worker.js");

function fixture() {
  const lines: string[] = [];
  const logger = pino(
    { base: null },
    {
      write(line) {
        lines.push(line);
      },
    },
  );
  const worker = createWorker(config(), logger);
  const events = Worker.mock.results[0]?.value;
  if (!(events instanceof EventEmitter)) throw new Error("Missing event source");
  return { worker, events, logger, lines };
}

test("job failures distinguish remaining attempts from permanent and exhausted work without logging raw input", () => {
  const { events, lines } = fixture();
  const job = {
    name: demoJobName,
    id: "double-test",
    attemptsStarted: 1,
    attemptsMade: 1,
    opts: { attempts: 2 },
  };
  const failure = new Error("synthetic-private");
  events.emit("failed", job, failure);
  events.emit("failed", { ...job, attemptsMade: 2 }, failure);
  events.emit(
    "failed",
    { ...job, id: "synthetic-private!", name: "synthetic-private" },
    new UnrecoverableError("synthetic-private"),
  );
  expect(lines.map((line) => JSON.parse(line))).toMatchObject([
    { jobName: demoJobName, jobId: job.id, classification: "retrying" },
    { classification: "exhausted" },
    { classification: "permanent" },
  ]);
  expect(lines.join("")).not.toContain("synthetic-private");
});

test("connection warnings are rate limited and omit the underlying error", () => {
  jest.useFakeTimers();
  const { events, lines } = fixture();
  const fail = () => events.emit("error", new Error("synthetic-private"));
  fail();
  jest.advanceTimersByTime(29_999);
  fail();
  expect(lines).toHaveLength(1);
  jest.advanceTimersByTime(1);
  fail();
  expect(lines).toHaveLength(2);
  expect(lines.join("")).not.toContain("synthetic-private");
});

test("a run-loop rejection after startup drains the ready worker and releases signal handlers", async () => {
  jest.useFakeTimers();
  const { worker, logger, lines } = fixture();
  const signals = new EventEmitter();
  const runtime: NonNullable<Parameters<typeof startWorker>[2]> = {
    on(name, listener) {
      signals.on(name, listener);
      return process;
    },
    off(name, listener) {
      signals.off(name, listener);
      return process;
    },
    exitCode: undefined,
    exit: jest.fn<typeof process.exit>(),
  };
  run.mockRejectedValueOnce(new Error("synthetic-private"));
  close.mockResolvedValueOnce(undefined);
  startWorker(worker, logger, runtime);
  await jest.advanceTimersByTimeAsync(0);
  expect(runtime.exitCode).toBe(1);
  expect(runtime.exit).not.toHaveBeenCalled();
  expect(close).toHaveBeenCalledWith(false);
  expect(signals.eventNames()).toEqual([]);
  expect(jest.getTimerCount()).toBe(0);
  expect(lines.join("")).toContain("worker-failed");
  expect(lines.join("")).not.toContain("synthetic-private");
});
