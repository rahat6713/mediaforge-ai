import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { loadDependencies } from "../src/config/dependencies.ts";

const secret = "a1".repeat(32);
const settings = {
  POSTGRES_DB: "test",
  POSTGRES_USER: "tester",
  POSTGRES_HOST_PORT: "25432",
  REDIS_HOST_PORT: "26379",
  MEDIAFORGE_SECRET_DIR: "private",
};

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "mediaforge-config-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "private"));
  writeFileSync(join(root, "private/postgres_password"), secret + "\n");
  writeFileSync(join(root, "private/redis_password"), secret + "\r\n");
  const data = Object.entries(settings).map(([key, value]) => key + "=" + value);
  writeFileSync(join(root, ".env.infra"), [...data, "REDIS_HOST=ignored.invalid"].join("\n"));
  return root;
}

test("development reads only infrastructure fields and resolves both private files from the root", (t) => {
  const config = loadDependencies({}, fixture(t));
  assert.equal(config.postgres.host, "127.0.0.1");
  assert.equal(config.redis.host, "127.0.0.1");
  assert.equal(config.postgres.port, 25432);
  assert.equal(config.redis.port, 26379);
  assert.equal(config.postgres.password, secret);
  assert.equal(config.redis.password, secret);
  assert.equal(config.postgres.max, 2);
  assert.equal(config.timeout, 2500);
});

test("explicit environment wins over selected file, including per-service password paths", (t) => {
  const root = fixture(t);
  writeFileSync(join(root, "custom"), "b".repeat(64));
  const config = loadDependencies(
    {
      NODE_ENV: "production",
      MEDIAFORGE_INFRA_ENV: ".env.infra",
      POSTGRES_HOST: "postgres",
      POSTGRES_HOST_PORT: "4000",
      REDIS_HOST: "::1",
      REDIS_PASSWORD_FILE: join(root, "custom"),
      HEALTH_CHECK_TIMEOUT_MS: "500",
    },
    root,
  );
  assert.equal(config.postgres.host, "postgres");
  assert.equal(config.postgres.port, 4000);
  assert.equal(config.redis.host, "::1");
  assert.equal(config.redis.password, "b".repeat(64));
  assert.equal(config.redis.commandTimeout, 500);
  assert.equal(config.postgres.connectionTimeoutMillis, 500);
});

test("no implicit service ports, credentials, production file loading or generic dotenv fallback", (t) => {
  const root = fixture(t);
  assert.throws(
    () => loadDependencies({ NODE_ENV: "production" }, root),
    /POSTGRES_HOST_PORT.*POSTGRES_PASSWORD_FILE.*REDIS_HOST_PORT.*REDIS_PASSWORD_FILE/,
  );
  assert.throws(() => loadDependencies({ MEDIAFORGE_INFRA_ENV: secret }, root), {
    message: "Invalid environment configuration: MEDIAFORGE_INFRA_ENV",
  });
  writeFileSync(join(root, ".env"), "POSTGRES_HOST_PORT=25432");
  rmSync(join(root, ".env.infra"));
  assert.throws(() => loadDependencies({}, root), /POSTGRES_HOST_PORT.*REDIS_HOST_PORT/);
  assert.equal(loadDependencies(settings, root).postgres.database, "test");
});

test("invalid endpoints, limits, empty overrides and unsafe debug output fail with field names only", (t) => {
  const root = fixture(t);
  for (const [key, value] of [
    ["POSTGRES_HOST", "pg://" + secret],
    ["REDIS_HOST", "999.999.999.999"],
    ["REDIS_HOST", " bad host "],
    ["POSTGRES_HOST_PORT", "0"],
    ["POSTGRES_HOST_PORT", "1e3"],
    ["REDIS_HOST_PORT", "65536"],
    ["POSTGRES_DB", " "],
    ["POSTGRES_USER", ""],
    ["POSTGRES_POOL_MAX", "0"],
    ["POSTGRES_POOL_MAX", "11"],
    ["POSTGRES_CONNECT_TIMEOUT_MS", "-1"],
    ["POSTGRES_QUERY_TIMEOUT_MS", "5001"],
    ["POSTGRES_IDLE_TIMEOUT_MS", ""],
    ["REDIS_CONNECT_TIMEOUT_MS", "1.2"],
    ["REDIS_COMMAND_TIMEOUT_MS", "unknown"],
    ["HEALTH_CHECK_TIMEOUT_MS", "0"],
    ["DEBUG", "ioredis:*"],
  ]) {
    assert.throws(() => loadDependencies({ [key]: value }, root), {
      message: "Invalid environment configuration: " + key,
    });
  }
});

test("missing, blank, multiline or malformed credentials never surface paths or values", (t) => {
  const root = fixture(t);
  for (const key of ["POSTGRES_PASSWORD_FILE", "REDIS_PASSWORD_FILE"]) {
    for (const value of [
      undefined,
      "",
      secret + " ",
      secret + "\n\n",
      "z".repeat(64),
      secret + "\n" + secret,
    ]) {
      const file = join(root, secret);
      if (value === undefined) rmSync(file, { force: true });
      else writeFileSync(file, value);
      assert.throws(() => loadDependencies({ [key]: file }, root), {
        message: "Invalid environment configuration: " + key,
      });
    }
  }
});
