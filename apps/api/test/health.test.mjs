import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { readinessResponseSchema, readinessUnavailableSchema } from "@mediaforge/contracts";
import { createApp } from "../src/app.ts";
import { loadEnv } from "../src/config/env.ts";
import { createHealthService } from "../src/health/service.ts";

const up = { postgres: "up", redis: "up" };
const down = { postgres: "down", redis: "down" };
const failure = new Error("synthetic-private-driver-error");
const dependency = (check = async () => true, close = async () => {}) => ({ check, close });

function service(dependencies, timeout = 500) {
  const logs = [];
  const record = (...args) => logs.push(args);
  return {
    ...createHealthService(dependencies, timeout, { info: record, warn: record, error: record }),
    logs,
  };
}

test("overlapping requests share concurrent probes, with a fresh round after completion", async () => {
  const gate = Promise.withResolvers();
  let count = 0;
  const check = async () => {
    count++;
    return gate.promise;
  };
  const health = service({ postgres: dependency(check), redis: dependency(check) });
  const requests = Array.from({ length: 40 }, health.readiness);
  await Promise.resolve();
  assert.equal(count, 2);
  gate.resolve(true);
  for (const result of await Promise.all(requests)) assert.deepEqual(result, up);
  assert.deepEqual(await health.readiness(), up);
  assert.equal(count, 4);
  await health.close();
});

for (const name of Object.keys(up)) {
  test(
    name + " timeout aborts, bounds outstanding work and absorbs a late rejection",
    async (t) => {
      t.mock.timers.enable({ apis: ["setTimeout"] });
      const gate = Promise.withResolvers();
      let calls = 0;
      let signal;
      const stalled = dependency(async (input) => {
        signal = input;
        if (++calls === 1) return gate.promise;
        return true;
      });
      const health = service({ postgres: dependency(), redis: dependency(), [name]: stalled });
      const pending = health.readiness();
      await new Promise((resolve) => globalThis.setImmediate(resolve));
      t.mock.timers.tick(500);
      const expected = { ...up, [name]: "down" };
      assert.deepEqual(await pending, expected);
      assert.ok(signal.aborted);
      for (let i = 0; i < 10; i++) assert.deepEqual(await health.readiness(), expected);
      assert.equal(calls, 1);
      gate.reject(failure);
      await assert.rejects(gate.promise);
      await new Promise((resolve) => globalThis.setImmediate(resolve));
      assert.deepEqual(await health.readiness(), up);
      assert.equal(health.logs.length, 2);
      assert.doesNotMatch(JSON.stringify(health.logs), /private/);
      await health.close();
    },
  );
}

test("shutdown stops readiness, attempts both cleanups once and sanitizes failures", async () => {
  const closed = [];
  const health = service({
    postgres: dependency(undefined, async () => {
      closed.push("postgres");
      throw failure;
    }),
    redis: dependency(undefined, async () => {
      closed.push("redis");
    }),
  });
  const pending = health.readiness();
  health.stop();
  assert.deepEqual(await pending, down);
  assert.deepEqual(await health.readiness(), down);
  const first = health.close();
  assert.equal(first, health.close());
  await assert.rejects(first, /Health cleanup failed/);
  assert.deepEqual(closed.sort(), ["postgres", "redis"]);
  assert.doesNotMatch(JSON.stringify(health.logs), /private/);
});

test("HTTP readiness reports each outage and recovery without affecting liveness or leaking errors", async (t) => {
  let states = up;
  const health = service({
    postgres: dependency(() => {
      if (states.postgres === "down") throw failure;
      return Promise.resolve(true);
    }),
    redis: dependency(async () => {
      if (states.redis === "down") throw failure;
      return true;
    }),
  });
  const config = loadEnv({ NODE_ENV: "test", LOG_LEVEL: "silent" });
  const server = createApp({ config, readiness: health.readiness }).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    await server[Symbol.asyncDispose]();
    await health.close();
  });
  const url = "http://127.0.0.1:" + server.address().port;
  const ids = new Set();
  for (states of [up, { ...up, postgres: "down" }, down, down, { ...up, redis: "down" }, up]) {
    const response = await globalThis.fetch(url + "/health/ready");
    const id = response.headers.get("x-request-id");
    assert.ok(id && !ids.has(id));
    ids.add(id);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    const body = await response.json();
    if (states === up) {
      assert.equal(response.status, 200);
      assert.deepEqual(readinessResponseSchema.parse(body), body);
    } else {
      assert.equal(response.status, 503);
      assert.deepEqual(readinessUnavailableSchema.parse(body), body);
      assert.equal(body.error.requestId, id);
      assert.equal(body.error.correlationId, null);
      assert.deepEqual(body.error.details, states);
      assert.doesNotMatch(JSON.stringify(body), /private/);
    }
    const live = await globalThis.fetch(url + "/health/live");
    assert.equal(live.status, 200);
    assert.equal(live.headers.get("cache-control"), "no-store");
    assert.deepEqual(await live.json(), { success: true, data: { status: "live" } });
  }
  assert.equal(health.logs.length, 4);
  assert.doesNotMatch(JSON.stringify(health.logs), /private/);
});
