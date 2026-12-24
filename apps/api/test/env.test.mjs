import assert from "node:assert/strict";
import test from "node:test";
import { loadEnv } from "../src/config/env.ts";

test("development defaults exclude unrelated input", () => {
  assert.deepEqual(loadEnv({ OTHER: "ignored" }), {
    NODE_ENV: "development",
    HOST: "127.0.0.1",
    PORT: 3000,
    LOG_LEVEL: "info",
    CORS_ORIGINS: ["http://localhost:5173"],
  });
});

test("host trimming and numeric coercion preserve port boundaries", () => {
  assert.equal(loadEnv({ HOST: " localhost " }).HOST, "localhost");
  assert.equal(loadEnv({ PORT: " 1 " }).PORT, 1);
  assert.equal(loadEnv({ PORT: "3e3" }).PORT, 3000);
  assert.equal(loadEnv({ PORT: "65535" }).PORT, 65535);
  for (const PORT of ["", " ", "0", "-1", "1.2", "65536", "abc"]) {
    assert.throws(() => loadEnv({ PORT }), { message: "Invalid environment configuration: PORT" });
  }
});

test("invalid settings fail with field names only", () => {
  for (const input of [{ NODE_ENV: "staging" }, { HOST: "   " }, { LOG_LEVEL: "verbose" }]) {
    assert.throws(() => loadEnv(input), {
      message: `Invalid environment configuration: ${Object.keys(input)[0]}`,
    });
  }
});

test("CORS normalizes comma-separated origins and skips empty entries", () => {
  const config = loadEnv({ CORS_ORIGINS: " https://EXAMPLE.org:443/ , ,http://127.0.0.1:5173," });
  assert.deepEqual(config.CORS_ORIGINS, ["https://example.org", "http://127.0.0.1:5173"]);
});

test("empty or invalid origin lists fail without disclosing the URL", () => {
  for (const CORS_ORIGINS of [
    "",
    " , ",
    "*",
    "http://localhost:5173,invalid",
    "ftp://example.org",
    "https://example.org/path",
    "https://user:synthetic@example.org",
    "https://example.org?private=value",
    "https://example.org#fragment",
  ]) {
    assert.throws(() => loadEnv({ CORS_ORIGINS }), {
      message: "Invalid environment configuration: CORS_ORIGINS",
    });
  }
});
