import { expect, jest, test } from "@jest/globals";
import pino from "pino";
import { createHealthService, type Dependency } from "../src/health/service.js";
import { loadEnv } from "../src/config/env.js";

function dependency() {
  return {
    check: jest.fn<Dependency["check"]>().mockResolvedValue(true),
    close: jest.fn<Dependency["close"]>().mockResolvedValue(undefined),
  };
}

test("production settings normalize allowed origins and report all invalid fields without values", () => {
  expect(
    loadEnv({ NODE_ENV: "production", CORS_ORIGINS: "https://EXAMPLE.org:443, http://[::1]:5173" }),
  ).toMatchObject({
    NODE_ENV: "production",
    CORS_ORIGINS: ["https://example.org", "http://[::1]:5173"],
  });
  expect(() =>
    loadEnv({
      PORT: "private",
      LOG_LEVEL: "invalid",
      CORS_ORIGINS: "https://user:test@example.org",
    }),
  ).toThrow(new Error("Invalid environment configuration: PORT, LOG_LEVEL, CORS_ORIGINS"));
});

test("a shared probe deadline aborts once, suppresses repeat warnings and logs recovery", async () => {
  jest.useFakeTimers();
  const postgres = dependency();
  const redis = dependency();
  const logs: string[] = [];
  const logger = pino(
    { base: null },
    {
      write(line) {
        logs.push(line);
      },
    },
  );
  const health = createHealthService({ postgres, redis }, 100, logger);
  redis.check
    .mockImplementationOnce(
      (signal) =>
        new Promise((_, reject) => {
          signal.addEventListener("abort", () => reject(new Error("private timeout")), {
            once: true,
          });
        }),
    )
    .mockRejectedValueOnce(new Error("private rejection"));
  const first = health.readiness();
  expect(health.readiness()).toBe(first);
  await jest.advanceTimersByTimeAsync(99);
  expect(redis.check.mock.calls[0]?.[0].aborted).toBe(false);
  await jest.advanceTimersByTimeAsync(1);
  expect(redis.check.mock.calls[0]?.[0].aborted).toBe(true);
  const outage = { postgres: "up", redis: "down" };
  expect(await first).toEqual(outage);
  expect(await health.readiness()).toEqual(outage);
  expect(await health.readiness()).toEqual({ postgres: "up", redis: "up" });
  expect(redis.check).toHaveBeenCalledTimes(3);
  expect(logs.map((line) => JSON.parse(line))).toMatchObject([
    { dependency: "redis", state: "down", level: 40 },
    { dependency: "redis", state: "up", level: 30 },
  ]);
  expect(logs.join("")).not.toContain("private");
  await health.close();
  expect(jest.getTimerCount()).toBe(0);
});

test("closing during a successful probe suppresses stale readiness and drains both adapters once", async () => {
  const postgres = dependency();
  const redis = dependency();
  const health = createHealthService({ postgres, redis }, 100, pino({ level: "silent" }));
  const pending = health.readiness();
  await Promise.all([health.close(), health.close()]);
  expect(await pending).toEqual({ postgres: "down", redis: "down" });
  expect(await health.readiness()).toEqual({ postgres: "down", redis: "down" });
  for (const adapter of [postgres, redis]) {
    expect(adapter.check).toHaveBeenCalledTimes(1);
    expect(adapter.close).toHaveBeenCalledTimes(1);
  }
});
