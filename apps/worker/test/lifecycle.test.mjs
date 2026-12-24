import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import { setImmediate } from "node:timers/promises";
import { startWorker } from "../src/lifecycle.ts";

function fixture(overrides = {}, deadline = 1000) {
  const runtime = new EventEmitter();
  const logs = [];
  const log = (...args) => logs.push(args);
  const exits = [];
  runtime.exit = (code) => exits.push(code);
  const closes = [];
  const drain = Promise.withResolvers();
  const worker = {
    waitUntilReady: async () => {},
    run: () => new Promise(() => {}),
    close: (force) => {
      closes.push(force);
      return drain.promise;
    },
    ...overrides,
  };
  startWorker(worker, { info: log, error: log }, runtime, deadline);
  return { runtime, logs, closes, drain, exits };
}

test("SIGINT and repeated SIGTERM drain once and remove signal listeners", async () => {
  const { runtime, closes, drain } = fixture();
  await setImmediate();
  runtime.emit("SIGINT");
  runtime.emit("SIGTERM");
  assert.deepEqual(closes, [false]);
  assert.equal(runtime.exitCode, undefined);
  drain.resolve();
  await setImmediate();
  assert.equal(runtime.exitCode, 0);
  assert.equal(runtime.listenerCount("SIGINT") + runtime.listenerCount("SIGTERM"), 0);
});

test("startup rejection closes unready resources and suppresses raw errors", async () => {
  const { runtime, logs, closes, drain } = fixture({
    waitUntilReady: async () => {
      throw new Error("private");
    },
  });
  drain.resolve();
  await setImmediate();
  assert.deepEqual(closes, [true]);
  assert.equal(runtime.exitCode, 1);
  assert.doesNotMatch(JSON.stringify(logs), /private/);
});

test("startup and shutdown deadlines bound stuck resources", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { closes, exits } = fixture({ waitUntilReady: () => new Promise(() => {}) }, 100);
  t.mock.timers.tick(100);
  assert.deepEqual(closes, [true]);
  t.mock.timers.tick(100);
  assert.deepEqual(exits, [1]);
});
