import assert from "node:assert/strict";
import { EventEmitter, once } from "node:events";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { demoJobName } from "@mediaforge/contracts";
import { UnrecoverableError } from "bullmq";
import { loadConfig } from "../src/config.ts";
import { createWorker } from "../src/worker.ts";
import { startWorker } from "../src/lifecycle.ts";
import { createProducer } from "../src/producer.ts";
import { jobId, workerConnection } from "../src/queue.ts";
import { processJob, TransientError } from "../src/processor.ts";

const secret = "ab".repeat(32);
const data = { schemaVersion: 1, operationId: "local-1", payload: { value: 7 } };
const job = { name: demoJobName, id: jobId(data), data };

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "worker-config-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(join(root, "redis_password"), secret + "\n", { mode: 0o600 });
  writeFileSync(join(root, ".env.infra"), "REDIS_HOST_PORT=33333\nMEDIAFORGE_SECRET_DIR=.\n");
  return root;
}

test("worker loads Redis alone, with bounded defaults and dedicated blocking-compatible options", (t) => {
  const config = loadConfig({}, fixture(t));
  assert.equal(config.concurrency, 2);
  assert.deepEqual(config.jobs, {
    attempts: 3,
    backoff: { type: "exponential", delay: 1000 },
    removeOnComplete: { age: 3600, count: 100 },
    removeOnFail: { age: 86400, count: 250 },
    stackTraceLimit: 0,
  });
  const options = workerConnection(config.redis);
  assert.equal(options.port, 33333);
  assert.equal(options.password, secret);
  assert.equal(options.maxRetriesPerRequest, null);
  assert.equal(options.commandTimeout, undefined);
  assert.equal(options.keyPrefix, undefined);
  assert.equal(options.retryStrategy(100), 5000);
});

test("configuration rejects unsafe limits, debug tracing and missing credentials without disclosing values", (t) => {
  const root = fixture(t);
  assert.equal(loadConfig({ WORKER_CONCURRENCY: "8" }, root).concurrency, 8);
  for (const [key, value] of [
    ["WORKER_CONCURRENCY", "0"],
    ["WORKER_CONCURRENCY", "9"],
    ["WORKER_CONCURRENCY", "1.5"],
    ["QUEUE_ATTEMPTS", "6"],
    ["QUEUE_BACKOFF_MS", "249"],
    ["QUEUE_COMPLETED_COUNT", "0"],
    ["QUEUE_FAILED_COUNT", "2001"],
    ["QUEUE_COMPLETED_AGE_SECONDS", "86401"],
    ["QUEUE_FAILED_AGE_SECONDS", "604801"],
    ["DEBUG", "ioredis:*"],
    ["REDIS_PASSWORD_FILE", secret],
  ])
    assert.throws(() => loadConfig({ [key]: value }, root), {
      message: "Invalid environment configuration: " + key,
    });
});

test("stable IDs stay independent and deterministic processing is replay-safe", async () => {
  assert.equal(job.id, "double-local-1");
  assert.equal(jobId({ ...data, payload: { value: 8 } }), job.id);
  assert.notEqual(jobId({ ...data, operationId: "local-2" }), job.id);
  assert.deepEqual(await processJob(job), { doubled: 14 });
  assert.deepEqual(await processJob(job), { doubled: 14 });
});

test("malformed jobs fail permanently before processing and invalid output fails closed", async () => {
  let calls = 0;
  for (const patch of [
    { data: null },
    { data: { ...data, schemaVersion: 2 } },
    { id: "wrong" },
    { name: "unknown" },
  ])
    await assert.rejects(
      processJob({ ...job, ...patch }, () => {
        calls++;
      }),
      UnrecoverableError,
    );
  assert.equal(calls, 0);
  await assert.rejects(
    processJob(job, () => ({ doubled: secret })),
    UnrecoverableError,
  );
});

test("only explicitly transient failures are retried and neither branch exposes the cause", async () => {
  await assert.rejects(
    processJob(job, () => {
      throw new TransientError(secret);
    }),
    { name: "Error", message: "Transient processor failure" },
  );
  await assert.rejects(
    processJob(job, () => {
      throw new Error(secret);
    }),
    { name: "UnrecoverableError", message: "Permanent processor failure" },
  );
});

test(
  "producer rejects invalid input before connecting, bounds silent peers and releases its socket",
  { timeout: 5000 },
  async (t) => {
    let connections = 0;
    const closed = Promise.withResolvers();
    const server = createServer((socket) => {
      connections++;
      socket.on("error", () => {});
      socket.once("close", closed.resolve);
      socket.resume();
    }).listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => server.close());
    const producer = createProducer(
      loadConfig(
        {
          REDIS_HOST_PORT: String(server.address().port),
          REDIS_COMMAND_TIMEOUT_MS: "100",
          REDIS_CONNECT_TIMEOUT_MS: "250",
        },
        fixture(t),
      ),
    );
    t.after(() => producer.close());
    await assert.rejects(producer.enqueue({ ...data, schemaVersion: 5 }), {
      message: "Invalid demonstration job",
    });
    assert.equal(connections, 0);
    await assert.rejects(producer.enqueue(data), { message: "Queue unavailable" });
    await closed.promise;
    assert.equal(connections, 1);
    await Promise.all([producer.close(), producer.close()]);
    await assert.rejects(producer.enqueue(data), { message: "Producer closed" });
  },
);

test(
  "startup timeout disposes both worker sockets without raw diagnostics",
  { timeout: 5000 },
  async (t) => {
    const sockets = new Set();
    let connections = 0;
    const server = createServer((socket) => {
      connections++;
      sockets.add(socket);
      socket.on("close", () => sockets.delete(socket));
      socket.on("error", () => {});
      socket.resume();
    }).listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => {
      for (const socket of sockets) socket.destroy();
      server.close();
    });
    const config = loadConfig({ REDIS_HOST_PORT: String(server.address().port) }, fixture(t));
    const runtime = new EventEmitter();
    const logs = [];
    const log = (...args) => logs.push(args);
    const logger = { info: log, warn: log, error: log };
    const worker = createWorker(config, logger);
    const closed = once(worker, "closed");
    startWorker(worker, logger, runtime, 500);
    await closed;
    await server[Symbol.asyncDispose]();
    assert.equal(connections, 2);
    assert.equal(runtime.exitCode, 1);
    assert.match(JSON.stringify(logs), /startup-timeout/);
    assert.ok(!JSON.stringify(logs).includes(secret));
  },
);
