import { EventEmitter } from "node:events";
import { afterEach, expect, jest, test } from "@jest/globals";
import pino from "pino";
import { ConfigurationError, loadEnv } from "../src/config/env.js";

const signals = new EventEmitter();
const logs: string[] = [];
const logger = pino(
  { base: null },
  {
    write(line) {
      logs.push(line);
    },
  },
);
const close = jest.fn<() => Promise<void>>();
const server = {
  listening: true,
  on: jest.fn(),
  listen: jest.fn(),
  close: jest.fn<(callback: (error?: Error) => Promise<void>) => void>(),
  closeIdleConnections: jest.fn(),
};
const stop = jest.fn();
jest.unstable_mockModule("node:http", () => ({ createServer: () => server }));
jest.unstable_mockModule("../src/app.js", () => ({ createApp: jest.fn() }));
jest.unstable_mockModule("../src/config/env.js", () => ({
  ConfigurationError,
  loadEnv: () => loadEnv({ NODE_ENV: "test" }),
}));
jest.unstable_mockModule("../src/config/dependencies.js", () => ({ loadDependencies: () => ({}) }));
jest.unstable_mockModule("../src/utils/logger.js", () => ({ createLogger: () => logger }));
jest.unstable_mockModule("../src/health/postgres.js", () => ({ createPostgres: jest.fn() }));
jest.unstable_mockModule("../src/health/redis.js", () => ({ createRedis: jest.fn() }));
jest.unstable_mockModule("../src/health/service.js", () => ({
  createHealthService: () => ({ close, stop }),
}));

const previousExitCode = process.exitCode;
afterEach(() => {
  process.exitCode = previousExitCode;
  signals.removeAllListeners();
  logs.length = 0;
});

async function start() {
  jest.useFakeTimers();
  // Capture registration without ever signaling a process or closing a real listener.
  jest.spyOn(process, "on").mockImplementation((name, listener) => {
    signals.on(name, listener);
    return process;
  });
  jest.spyOn(process, "removeListener").mockImplementation((name, listener) => {
    signals.removeListener(name, listener);
    return process;
  });
  const exit = jest.spyOn(process, "exit").mockImplementation(() => {
    throw new Error("simulated exit");
  });
  close.mockResolvedValue(undefined);
  await jest.isolateModulesAsync(async () => {
    await import("../src/server.js");
  });
  signals.emit("SIGTERM");
  signals.emit("SIGINT");
  expect(server.close).toHaveBeenCalledTimes(1);
  expect(server.closeIdleConnections).toHaveBeenCalledTimes(1);
  expect(stop).toHaveBeenCalledTimes(1);
  const finish = server.close.mock.calls[0]?.[0];
  if (!finish) throw new Error("Missing shutdown callback");
  return { exit, finish };
}

test("a repeated signal does not reset the deadline while the listener drains", async () => {
  const { exit } = await start();
  jest.advanceTimersByTime(9999);
  signals.emit("SIGTERM");
  expect(exit).not.toHaveBeenCalled();
  expect(() => jest.advanceTimersByTime(1)).toThrow("simulated exit");
  expect(exit).toHaveBeenCalledWith(1);
  expect(logs.join("")).toContain("Shutdown deadline exceeded");
});

test("a failed listener close still releases dependencies, removes handlers and cancels the deadline", async () => {
  const { exit, finish } = await start();
  await finish(new Error("synthetic-private"));
  expect(close).toHaveBeenCalledTimes(1);
  expect(signals.eventNames()).toHaveLength(0);
  expect(process.exitCode).toBe(1);
  expect(logs.join("")).not.toContain("synthetic-private");
  expect(jest.getTimerCount()).toBe(0);
  expect(exit).not.toHaveBeenCalled();
});
