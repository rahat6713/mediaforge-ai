import {
  infrastructureSettings,
  integer,
  parseSettings,
  redisFields,
  redisOptions,
  type EnvironmentInput,
} from "@mediaforge/server-config";
import { z } from "zod";

const schema = z.object({
  ...redisFields,
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  WORKER_CONCURRENCY: integer(8).default("2"),
  QUEUE_ATTEMPTS: integer(5).default("3"),
  QUEUE_BACKOFF_MS: integer(10000).pipe(z.number().min(250)).default("1000"),
  QUEUE_COMPLETED_COUNT: integer(1000).default("100"),
  QUEUE_FAILED_COUNT: integer(2000).default("250"),
  QUEUE_COMPLETED_AGE_SECONDS: integer(86400).default("3600"),
  QUEUE_FAILED_AGE_SECONDS: integer(604800).default("86400"),
});

export function loadConfig(input: EnvironmentInput = process.env, root?: string) {
  const settings = parseSettings(schema, infrastructureSettings(input, root));
  return {
    redis: redisOptions(settings, root),
    level: settings.LOG_LEVEL,
    environment: settings.NODE_ENV,
    concurrency: settings.WORKER_CONCURRENCY,
    jobs: {
      attempts: settings.QUEUE_ATTEMPTS,
      backoff: { type: "exponential", delay: settings.QUEUE_BACKOFF_MS },
      removeOnComplete: {
        age: settings.QUEUE_COMPLETED_AGE_SECONDS,
        count: settings.QUEUE_COMPLETED_COUNT,
      },
      removeOnFail: { age: settings.QUEUE_FAILED_AGE_SECONDS, count: settings.QUEUE_FAILED_COUNT },
      stackTraceLimit: 0,
    },
  };
}
export type WorkerConfig = ReturnType<typeof loadConfig>;
