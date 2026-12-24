import { mkdtempDisposableSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@jest/globals";
import { z } from "zod";
import {
  host,
  infrastructureSettings,
  parseSettings,
  password,
  redisFields,
  redisOptions,
} from "../src/index.js";

const schema = z.object(redisFields);
const settings = { REDIS_HOST_PORT: "6379", REDIS_PASSWORD_FILE: "synthetic" };

test("accepts IPv6 and bounded DNS labels but rejects malformed endpoints", () => {
  for (const value of ["::1", "127.0.0.1", "test-node.internal", "a".repeat(63)])
    expect(host.parse(value)).toBe(value);
  for (const value of ["999.0.0.1", "-test", "test-", "a".repeat(64), "a..b", "redis:6379"])
    expect(host.safeParse(value).success).toBe(false);
});

test("a matching debug selector anywhere in a list blocks Redis diagnostics", () => {
  for (const DEBUG of ["http, ioredis:redis", "other *", "ioredis:r*"]) {
    expect(() => parseSettings(schema, { ...settings, DEBUG })).toThrow(
      new Error("Invalid environment configuration: DEBUG"),
    );
  }
  expect(parseSettings(schema, { ...settings, DEBUG: "http,app:*" }).REDIS_HOST_PORT).toBe(6379);
});

test("test mode ignores implicit settings and explicit files contribute only infrastructure fields", () => {
  using root = mkdtempDisposableSync(join(tmpdir(), "mf-settings-"));
  writeFileSync(
    join(root.path, ".env.infra"),
    "REDIS_HOST_PORT=9999\nREDIS_HOST=ignored.invalid\nLOG_LEVEL=trace\nMEDIAFORGE_SECRET_DIR=fixtures\n",
  );
  const input = { NODE_ENV: "test" };
  expect(infrastructureSettings(input, root.path).REDIS_HOST_PORT).toBeUndefined();
  const values = infrastructureSettings(
    { ...input, MEDIAFORGE_INFRA_ENV: ".env.infra", REDIS_HOST_PORT: "6379" },
    root.path,
  );
  expect(values.REDIS_PASSWORD_FILE).toBe(join(root.path, "fixtures", "redis_password"));
  expect(values.LOG_LEVEL).toBeUndefined();
  expect(parseSettings(schema, values)).toMatchObject({
    REDIS_HOST: "127.0.0.1",
    REDIS_HOST_PORT: 6379,
  });
  expect(() =>
    infrastructureSettings({ ...input, MEDIAFORGE_INFRA_ENV: "absent" }, root.path),
  ).toThrow(new Error("Invalid environment configuration: MEDIAFORGE_INFRA_ENV"));
});

test("accepts a 66-byte CRLF credential, caps long timeouts and preserves shorter ones", () => {
  using root = mkdtempDisposableSync(join(tmpdir(), "mf-options-"));
  const credential = "Fa".repeat(32);
  writeFileSync(join(root.path, settings.REDIS_PASSWORD_FILE), credential + "\r\n", {
    mode: 0o600,
  });
  const parsed = parseSettings(schema, {
    ...settings,
    REDIS_CONNECT_TIMEOUT_MS: "5000",
    REDIS_COMMAND_TIMEOUT_MS: "100",
  });
  expect(redisOptions(parsed, root.path, 250)).toMatchObject({
    password: credential,
    connectTimeout: 250,
    commandTimeout: 100,
  });
});

test("directories, oversized files and malformed credentials expose only the field name", () => {
  using root = mkdtempDisposableSync(join(tmpdir(), "mf-invalid-"));
  const path = join(root.path, "synthetic");
  const failure = new Error("Invalid environment configuration: REDIS_PASSWORD_FILE");
  expect(() => password(root.path, "REDIS_PASSWORD_FILE")).toThrow(failure);
  for (const value of ["f".repeat(64) + "\r\n\n", "z".repeat(64)]) {
    writeFileSync(path, value, { mode: 0o600 });
    expect(() => password(path, "REDIS_PASSWORD_FILE")).toThrow(failure);
  }
});
