import { beforeEach, expect, jest, test } from "@jest/globals";
import { demoJobName } from "@mediaforge/contracts";
import { config, job } from "./fixtures.js";

const client = {
  on: jest.fn(),
  connect: jest.fn<() => Promise<void>>(),
  auth: jest.fn<() => Promise<string>>(),
  disconnect: jest.fn(),
};
const queue = {
  on: jest.fn(),
  add: jest.fn<(name: string, data: typeof job, options: { jobId: string }) => Promise<void>>(),
  close: jest.fn<() => Promise<void>>(),
};
const Queue = jest.fn(() => queue);
jest.unstable_mockModule("ioredis", () => ({ Redis: jest.fn(() => client) }));
jest.unstable_mockModule("bullmq", () => ({ Queue }));
const { createProducer } = await import("../src/producer.js");

beforeEach(() => {
  client.connect.mockResolvedValue(undefined);
  client.auth.mockResolvedValue("OK");
  queue.add.mockResolvedValue(undefined);
  queue.close.mockResolvedValue(undefined);
});

test("concurrent submissions share authentication and close the queue and connection once", async () => {
  const producer = createProducer(config());
  try {
    await expect(
      Promise.all([producer.enqueue(job), producer.enqueue({ ...job, operationId: "example-2" })]),
    ).resolves.toEqual(["double-example-1", "double-example-2"]);
    expect(client.connect).toHaveBeenCalledTimes(1);
    expect(client.auth).toHaveBeenCalledTimes(1);
    expect(Queue).toHaveBeenCalledTimes(1);
    expect(queue.add).toHaveBeenCalledWith(demoJobName, job, { jobId: "double-example-1" });
  } finally {
    await Promise.all([producer.close(), producer.close()]);
  }
  expect(queue.close).toHaveBeenCalledTimes(1);
  expect(client.disconnect).toHaveBeenCalledTimes(1);
  await expect(producer.enqueue(job)).rejects.toThrow("Producer closed");
});

test("unsuccessful authentication prevents queue construction", async () => {
  client.auth.mockResolvedValueOnce("DENIED");
  const producer = createProducer(config());
  await expect(producer.enqueue(job)).rejects.toThrow(new Error("Queue unavailable"));
  expect(Queue).not.toHaveBeenCalled();
  expect(client.disconnect).toHaveBeenCalledTimes(1);
});

test("a rejected write is sanitized and permanently closes the producer", async () => {
  queue.add.mockRejectedValueOnce(new Error("synthetic-private"));
  const producer = createProducer(config());
  await expect(producer.enqueue(job)).rejects.toThrow(new Error("Queue unavailable"));
  await expect(producer.enqueue(job)).rejects.toThrow("Producer closed");
  expect(queue.close).toHaveBeenCalledTimes(1);
  expect(client.disconnect).toHaveBeenCalledTimes(1);
});

test("a late authentication response after the submission deadline cannot enqueue", async () => {
  jest.useFakeTimers();
  const gate = Promise.withResolvers<string>();
  client.auth.mockReturnValueOnce(gate.promise);
  const producer = createProducer(
    config({ REDIS_CONNECT_TIMEOUT_MS: "25", REDIS_COMMAND_TIMEOUT_MS: "10" }),
  );
  const result = expect(producer.enqueue(job)).rejects.toThrow("Queue unavailable");
  await jest.advanceTimersByTimeAsync(54);
  expect(client.disconnect).not.toHaveBeenCalled();
  await jest.advanceTimersByTimeAsync(1);
  await result;
  gate.resolve("OK");
  await jest.advanceTimersByTimeAsync(0);
  expect(Queue).not.toHaveBeenCalled();
  expect(client.disconnect).toHaveBeenCalledTimes(1);
  expect(jest.getTimerCount()).toBe(0);
});
