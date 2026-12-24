import { mkdtempDisposableSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { DemoJob } from "@mediaforge/contracts";
import { loadConfig } from "../src/config.js";

export const job: DemoJob = {
  schemaVersion: 1,
  operationId: "example-1",
  payload: { value: 1_000_000 },
};

export function config(overrides: Record<string, string> = {}) {
  using root = mkdtempDisposableSync(join(tmpdir(), "mf-worker-"));
  writeFileSync(join(root.path, "redis_password"), "ab".repeat(32), { mode: 0o600 });
  return loadConfig(
    {
      NODE_ENV: "test",
      REDIS_HOST: "test.invalid",
      REDIS_HOST_PORT: "6379",
      MEDIAFORGE_SECRET_DIR: ".",
      ...overrides,
    },
    root.path,
  );
}
