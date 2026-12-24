import assert from "node:assert/strict";
import test from "node:test";
import { build } from "vite";
import { loadPublicConfig } from "../src/config/public.ts";

test("public config preserves base paths and removes one trailing slash", () => {
  assert.deepEqual(loadPublicConfig(" https://EXAMPLE.org:443/api/v1/ "), {
    apiBaseUrl: "https://example.org/api/v1",
  });
  assert.equal(loadPublicConfig("http://localhost:3000/").apiBaseUrl, "http://localhost:3000");
});

test("missing and invalid public values use the loopback fallback", () => {
  for (const value of [
    undefined,
    null,
    123,
    "",
    "  ",
    "/relative",
    "ftp://example.org",
    "https://user:synthetic@example.org",
    "https://example.org?private=value",
    "https://example.org#fragment",
  ]) {
    assert.deepEqual(loadPublicConfig(value), { apiBaseUrl: "http://127.0.0.1:3000" });
  }
});

test("Vite bundles public config and contracts without server configuration", async () => {
  const result = await build({
    configFile: false,
    envDir: false,
    logLevel: "silent",
    define: { "import.meta.env.VITE_API_BASE_URL": JSON.stringify("https://example.org/api") },
    build: {
      write: false,
      rollupOptions: {
        input: ["src/config/env.ts", "@mediaforge/contracts"],
        preserveEntrySignatures: "strict",
      },
    },
  });
  const code = result.output.map((chunk) => chunk.code).join("\n");
  assert.match(code, /https:\/\/example\.org\/api/);
  assert.match(code, /mediaforge-api/);
  assert.doesNotMatch(code, /CORS_ORIGINS|LOG_LEVEL|process\.env|__vite-browser-external/);
});
