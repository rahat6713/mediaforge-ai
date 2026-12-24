import { resolve } from "node:path";
import {
  host,
  infrastructureSettings,
  integer,
  nonEmpty,
  parseSettings,
  password,
  redisFields,
  redisOptions,
  repositoryRoot,
  timeout,
  type EnvironmentInput,
} from "@mediaforge/server-config";
import { z } from "zod";

const schema = z.object({
  POSTGRES_HOST: host.default("127.0.0.1"),
  POSTGRES_HOST_PORT: integer(65535),
  POSTGRES_DB: nonEmpty,
  POSTGRES_USER: nonEmpty,
  POSTGRES_PASSWORD_FILE: nonEmpty,
  POSTGRES_CONNECT_TIMEOUT_MS: timeout,
  POSTGRES_QUERY_TIMEOUT_MS: timeout,
  POSTGRES_POOL_MAX: integer(10).default("2"),
  POSTGRES_IDLE_TIMEOUT_MS: integer(300000).default("10000"),
  ...redisFields,
  HEALTH_CHECK_TIMEOUT_MS: integer(5000).default("2500"),
});

export function loadDependencies(input: EnvironmentInput = process.env, root = repositoryRoot) {
  const settings = infrastructureSettings(input, root);
  const directory = settings.MEDIAFORGE_SECRET_DIR;
  const config = parseSettings(schema, {
    ...settings,
    POSTGRES_PASSWORD_FILE:
      settings.POSTGRES_PASSWORD_FILE ??
      (directory?.trim() ? resolve(root, directory, "postgres_password") : undefined),
  });
  return {
    postgres: {
      host: config.POSTGRES_HOST,
      port: config.POSTGRES_HOST_PORT,
      database: config.POSTGRES_DB,
      user: config.POSTGRES_USER,
      password: password(resolve(root, config.POSTGRES_PASSWORD_FILE), "POSTGRES_PASSWORD_FILE"),
      connectionTimeoutMillis: Math.min(
        config.POSTGRES_CONNECT_TIMEOUT_MS,
        config.HEALTH_CHECK_TIMEOUT_MS,
      ),
      query_timeout: Math.min(config.POSTGRES_QUERY_TIMEOUT_MS, config.HEALTH_CHECK_TIMEOUT_MS),
      idleTimeoutMillis: config.POSTGRES_IDLE_TIMEOUT_MS,
      max: config.POSTGRES_POOL_MAX,
    },
    redis: redisOptions(config, root, config.HEALTH_CHECK_TIMEOUT_MS),
    timeout: config.HEALTH_CHECK_TIMEOUT_MS,
  };
}

export type DependencyConfig = ReturnType<typeof loadDependencies>;
