import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import { once } from "node:events";
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import test from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { demoJobName, demoResultSchema } from "@mediaforge/contracts";
import { Queue } from "bullmq";
import { Redis } from "ioredis";
import pino from "pino";
import { loadConfig } from "../dist/config.js";
import { createProducer } from "../dist/producer.js";
import { TransientError } from "../dist/processor.js";
import { prefix, queueName } from "../dist/queue.js";
import { createWorker } from "../dist/worker.js";

async function until(check) {
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    const result = await check();
    if (result) return result;
    await sleep(25);
  }
  assert.fail("Timed out waiting for expected state");
}

function docker(...args) {
  return execFileSync("docker", args, { encoding: "utf8", timeout: 10000 }).trim();
}

async function disposableRedis(t) {
  const directory = mkdtempSync(join(tmpdir(), "mediaforge-bullmq-"));
  const cidFile = join(directory, "cid");
  const name = "mediaforge-bullmq-" + randomUUID();
  const password = randomBytes(32).toString("hex");
  writeFileSync(join(directory, "redis_password"), password, { mode: 0o600 });
  const digest = createHash("sha256").update(password).digest("hex");
  const child = spawn(
    "docker",
    [
      "run",
      "--rm",
      "--pull=never",
      "--name",
      name,
      "--cidfile",
      cidFile,
      "--tmpfs",
      "/data",
      "-p",
      "127.0.0.1::6379",
      "-i",
      "redis:7-alpine",
      "redis-server",
      "-",
    ],
    { stdio: ["pipe", "pipe", "pipe"] },
  );
  const exited = once(child, "close");
  child.stdin.on("error", () => {});
  child.stdin.end(
    "user default on #" +
      digest +
      ' ~* &* +@all\nmaxmemory 192mb\nmaxmemory-policy noeviction\nsave ""\n',
  );
  let ready = false;
  child.stdout.on("data", (data) => {
    if (data.toString().includes("Ready to accept connections")) ready = true;
  });
  child.stderr.resume();
  t.after(async () => {
    try {
      if (child.exitCode === null) {
        const id = readFileSync(cidFile, "utf8").trim();
        assert.match(id, /^[0-9a-f]{64}$/);
        assert.equal(docker("inspect", "--format", "{{.Name}}", id), "/" + name);
        docker("stop", "--time", "3", id);
        await exited;
        assert.equal(docker("ps", "-aq", "--filter", "id=" + id), "");
        t.diagnostic("Verified removal of the disposable container");
      }
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
  await until(() => {
    assert.equal(child.exitCode, null, "Disposable Redis exited during startup");
    return ready;
  });
  const address = docker("port", name, "6379/tcp");
  assert.match(address, /^127\.0\.0\.1:\d+$/);
  return {
    NODE_ENV: "test",
    MEDIAFORGE_SECRET_DIR: directory,
    REDIS_HOST_PORT: address.split(":")[1],
    QUEUE_BACKOFF_MS: "250",
  };
}

async function start(env, compiled) {
  const child = spawn(
    process.execPath,
    compiled ? ["dist/main.js"] : ["--import", "tsx", "src/main.ts"],
    { env, stdio: ["ignore", "pipe", "pipe"] },
  );
  const exit = once(child, "close");
  let logs = "";
  for (const stream of [child.stdout, child.stderr])
    stream.on("data", (data) => {
      logs += data;
    });
  try {
    await until(() => {
      assert.equal(child.exitCode, null, "Worker exited during startup");
      return logs.includes("Worker ready");
    });
  } catch (error) {
    child.kill("SIGKILL");
    await exit;
    throw error;
  }
  return async (signal) => {
    child.kill(signal);
    assert.deepEqual(await exit, [0, null]);
    assert.match(logs, /Shutdown complete/);
    assert.doesNotMatch(logs, /password|payload|redis:\/\/|redis_password|Error:/);
  };
}

test(
  "isolated Redis delivery, restart, retries, concurrency and connection ownership",
  { timeout: 45000 },
  async (t) => {
    const env = await disposableRedis(t);
    const config = loadConfig(env);
    const observer = new Redis({
      ...config.redis,
      maxRetriesPerRequest: 0,
      retryStrategy: () => null,
    });
    observer.on("error", () => {});
    const queue = new Queue(queueName, { prefix, connection: observer });
    queue.on("error", () => {});
    const producer = createProducer(config);
    const clients = async (count) =>
      until(async () => (await observer.client("LIST")).trim().split("\n").length === count);
    const submit = (operationId, value = 7) =>
      producer.enqueue({ schemaVersion: 1, operationId, payload: { value } });
    const finished = async (id, state = "completed") =>
      until(async () => {
        const job = await queue.getJob(id);
        return job && (await job.getState()) === state ? job : undefined;
      });
    let stop;
    let worker;
    try {
      await queue.waitUntilReady();
      await clients(1);
      stop = await start(env, false);
      await clients(3);
      const cli = execFileSync(process.execPath, ["--import", "tsx", "src/demo.ts", "first", "7"], {
        env,
        encoding: "utf8",
        timeout: 8000,
      });
      assert.match(cli, /double-first/);
      const first = await finished("double-first");
      assert.deepEqual(demoResultSchema.parse(first.returnvalue), { doubled: 14 });
      assert.equal(await submit("first"), first.id);
      assert.equal(await submit("first", 99), first.id);
      const distinct = await finished(await submit("second", 9));
      assert.deepEqual(distinct.returnvalue, { doubled: 18 });
      const retained = await finished(first.id);
      assert.equal(retained.data.payload.value, 7);
      assert.equal(retained.attemptsMade, 1);
      assert.equal(retained.finishedOn, first.finishedOn);
      assert.equal(await queue.getCompletedCount(), 2);
      await clients(4);
      await stop("SIGINT");
      stop = undefined;
      await clients(2);
      const waiting = await submit("restart", 4);
      assert.equal(await queue.getJobState(waiting), "waiting");
      stop = await start(env, true);
      assert.deepEqual((await finished(waiting)).returnvalue, { doubled: 8 });
      await stop("SIGTERM");
      stop = undefined;
      await clients(2);
      t.diagnostic(
        "Source worker, CLI, retained duplicate and mismatch, distinct result, compiled restart and both signals passed",
      );

      const calls = new Map();
      let active = 0;
      let peak = 0;
      const logger = pino({ level: "silent" });
      worker = createWorker(config, logger, async ({ operationId, payload }) => {
        const attempt = (calls.get(operationId) ?? 0) + 1;
        calls.set(operationId, attempt);
        if (operationId === "exhaust" || (operationId === "retry" && attempt === 1))
          throw new TransientError("private");
        if (operationId === "permanent") throw new Error("private");
        active++;
        peak = Math.max(peak, active);
        await sleep(100);
        active--;
        return { doubled: payload.value * 2 };
      });
      await worker.waitUntilReady();
      const running = worker.run();
      const retry = await submit("retry");
      const exhaust = await submit("exhaust");
      const permanent = await submit("permanent");
      const invalid = await queue.add(
        demoJobName,
        { schemaVersion: 2 },
        { jobId: "double-invalid", ...config.jobs },
      );
      const ids = await Promise.all(Array.from({ length: 6 }, (_, i) => submit("batch-" + i)));
      await Promise.all(ids.map((id) => finished(id)));
      assert.equal(peak, 2);
      const recovered = await finished(retry);
      assert.equal(recovered.attemptsMade, 2);
      assert.deepEqual(recovered.returnvalue, { doubled: 14 });
      const exhausted = await finished(exhaust, "failed");
      assert.equal(exhausted.attemptsMade, 3);
      assert.ok(exhausted.finishedOn - exhausted.timestamp >= 750);
      assert.equal(exhausted.failedReason, "Transient processor failure");
      const failed = await finished(permanent, "failed");
      assert.equal(failed.attemptsMade, 1);
      assert.equal(failed.failedReason, "Permanent processor failure");
      assert.equal((await finished(invalid.id, "failed")).attemptsMade, 1);
      assert.equal(calls.has("invalid"), false);
      const drain = await submit("drain");
      await until(() => active === 1);
      await worker.close();
      await running;
      assert.deepEqual((await finished(drain)).returnvalue, { doubled: 14 });
      await clients(2);
      await producer.close();
      await clients(1);
      t.diagnostic(
        "Retry 2, exhausted 3, permanent and malformed 1 each, peak 2, active drain passed. Only observer remained.",
      );
    } finally {
      await stop?.("SIGTERM");
      await worker?.close(true);
      await producer.close();
      await queue.close();
      observer.disconnect();
    }
  },
);
