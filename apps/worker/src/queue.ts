import type { DemoJob } from "@mediaforge/contracts";
import type { WorkerConfig } from "./config.js";

export const queueName = "demo";
export const prefix = "mediaforge";

export function jobId(data: DemoJob) {
  return `double-${data.operationId}`;
}

export function workerConnection({ host, port, password, connectTimeout }: WorkerConfig["redis"]) {
  // A command timeout would interrupt the worker's blocking reads.
  return {
    host,
    port,
    password,
    connectTimeout,
    maxRetriesPerRequest: null,
    retryStrategy: (attempt: number) => Math.min(500 * attempt, 5000),
  };
}
