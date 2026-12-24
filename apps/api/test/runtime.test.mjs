import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import test from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath, URL } from "node:url";
import { createRedis } from "../src/health/redis.ts";

const host = "127.0.0.1";
const secret = "ab".repeat(32);

async function listen(t, handle) {
  const sockets = new Set();
  const server = createServer((socket) => {
    sockets.add(socket);
    socket.on("error", () => {});
    socket.on("close", () => sockets.delete(socket));
    handle?.(socket);
  }).listen(0, host);
  await once(server, "listening");
  t.after(async () => {
    for (const socket of sockets) socket.destroy();
    if (server.listening) await server[Symbol.asyncDispose]();
  });
  return { server, sockets, port: server.address().port };
}

function launch(t, port, postgres, redis) {
  const directory = mkdtempSync(join(tmpdir(), "mediaforge-runtime-"));
  for (const name of ["postgres_password", "redis_password"]) {
    writeFileSync(join(directory, name), secret);
  }
  const child = spawn(process.execPath, ["--import", "tsx", "src/server.ts"], {
    cwd: fileURLToPath(new URL("../", import.meta.url)),
    env: {
      NODE_ENV: "test",
      PORT: String(port),
      HOST: host,
      MEDIAFORGE_SECRET_DIR: directory,
      POSTGRES_USER: "tester",
      POSTGRES_DB: "test",
      POSTGRES_HOST_PORT: String(postgres),
      REDIS_HOST_PORT: String(redis),
      POSTGRES_CONNECT_TIMEOUT_MS: "300",
      REDIS_COMMAND_TIMEOUT_MS: "300",
      HEALTH_CHECK_TIMEOUT_MS: "600",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", (data) => {
    output += data;
  });
  child.stderr.on("data", (data) => {
    output += data;
  });
  const exit = once(child, "close");
  t.after(async () => {
    if (child.exitCode === null) child.kill("SIGKILL");
    await exit;
    rmSync(directory, { recursive: true, force: true });
    assert.ok(!output.includes(secret) && !output.includes(directory));
    assert.doesNotMatch(
      output,
      /ECONN|ETIMEDOUT|WRONGPASS|synthetic-private|[Ss]tack|\bat .*\.ts:/,
    );
  });
  return { child, exit, logs: () => output };
}

test(
  "real drivers time out against silent peers, drain on shutdown and ignore a repeated signal",
  { timeout: 10000 },
  async (t) => {
    const postgres = await listen(t, (socket) => socket.resume());
    const redis = await listen(t, (socket) => socket.resume());
    const http = await listen(t);
    await http.server[Symbol.asyncDispose]();
    const { child, exit, logs } = launch(t, http.port, postgres.port, redis.port);
    while (!logs().includes("HTTP server started") && child.exitCode === null) await sleep(10);
    assert.match(logs(), /HTTP server started/);
    assert.equal(postgres.sockets.size + redis.sockets.size, 0);
    const url = "http://" + host + ":" + http.port + "/health/";
    const check = async () => {
      const response = await globalThis.fetch(url + "ready?private=synthetic-private");
      assert.equal(response.status, 503);
      const { error } = await response.json();
      assert.equal(error.code, "SERVICE_NOT_READY");
      assert.deepEqual(error.details, { postgres: "down", redis: "down" });
    };
    await check();
    assert.equal((await globalThis.fetch(url + "live")).status, 200);
    await sleep(150);
    const connecting = once(postgres.server, "connection");
    const pending = check();
    await connecting;
    child.kill("SIGTERM");
    while (!logs().includes("Shutdown started") && child.exitCode === null) await sleep(5);
    child.kill("SIGINT");
    await pending;
    assert.deepEqual(await exit, [0, null]);
    assert.match(logs(), /Repeated shutdown signal ignored/);
    assert.match(logs(), /Shutdown complete/);
    assert.match(logs(), /"route":"\/health\/ready"/);
    assert.equal(postgres.sockets.size + redis.sockets.size, 0);
  },
);

test(
  "occupied HTTP address and invalid configuration exit safely before any dependency connection",
  { timeout: 10000 },
  async (t) => {
    const occupied = await listen(t);
    let connections = 0;
    occupied.server.on("connection", () => connections++);
    const conflict = launch(t, occupied.port, occupied.port, occupied.port);
    assert.deepEqual(await conflict.exit, [1, null]);
    assert.match(conflict.logs(), /HTTP address is already in use/);
    const invalid = launch(t, occupied.port, "synthetic-private", occupied.port);
    assert.deepEqual(await invalid.exit, [1, null]);
    assert.match(invalid.logs(), /Invalid environment configuration: POSTGRES_HOST_PORT/);
    assert.equal(connections, 0);
  },
);

test(
  "Redis requires AUTH and PONG, backs off, reconnects on demand, reuses and closes the socket",
  { timeout: 5000 },
  async (t) => {
    t.mock.timers.enable({ apis: ["Date"], now: 1000 });
    let accept = false;
    let pong = false;
    let connections = 0;
    const commands = [];
    const redis = await listen(t, (socket) => {
      connections++;
      socket.on("data", (data) => {
        const auth = data.toString().includes("auth");
        commands.push(auth ? "AUTH" : "PING");
        socket.write(
          (auth ? (accept ? "+OK" : "-WRONGPASS") : pong ? "+PONG" : "+unexpected") + "\r\n",
        );
      });
    });
    const client = createRedis({
      host,
      port: redis.port,
      password: secret,
      connectTimeout: 500,
      commandTimeout: 500,
    });
    t.after(() => client.close());
    const check = () => client.check(new globalThis.AbortController().signal);
    assert.equal(await check(), false);
    assert.equal(await check(), false);
    assert.deepEqual(commands, ["AUTH"]);
    accept = true;
    t.mock.timers.tick(100);
    assert.equal(await check(), false);
    pong = true;
    t.mock.timers.tick(200);
    assert.equal(await check(), true);
    assert.equal(await check(), true);
    assert.deepEqual(commands, ["AUTH", "AUTH", "PING", "AUTH", "PING", "PING"]);
    await client.close();
    assert.equal(await check(), false);
    assert.equal(connections, 3);
  },
);
