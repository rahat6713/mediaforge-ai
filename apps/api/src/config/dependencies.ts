import { readFileSync, statSync } from "node:fs";
import { isIP } from "node:net";
import { matchesGlob, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { z } from "zod";
import { ConfigurationError, type EnvironmentInput } from "./env.js";

// src/config and dist/config are at the same depth in the workspace.
const repositoryRoot = fileURLToPath(new URL("../../../../", import.meta.url));
const nonEmpty = z
  .string()
  .trim()
  .min(1)
  .regex(/^[^\0\r\n]+$/);
const host = nonEmpty
  .max(253)
  .refine(
    (value) =>
      isIP(value) !== 0 ||
      (!/^[\d.]+$/.test(value) &&
        value.split(".").every((label) => /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i.test(label))),
  );
const integer = (max: number) =>
  z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(max));
const timeout = integer(5000).default("1000");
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
  REDIS_HOST: host.default("127.0.0.1"),
  REDIS_HOST_PORT: integer(65535),
  REDIS_PASSWORD_FILE: nonEmpty,
  REDIS_CONNECT_TIMEOUT_MS: timeout,
  REDIS_COMMAND_TIMEOUT_MS: timeout,
  HEALTH_CHECK_TIMEOUT_MS: integer(5000).default("2500"),
});

function infrastructure(input: EnvironmentInput, root: string): EnvironmentInput {
  const file =
    input.MEDIAFORGE_INFRA_ENV ??
    ((input.NODE_ENV ?? "development") === "development" ? ".env.infra" : undefined);
  if (file === undefined) return {};
  try {
    const data = parseEnv(readFileSync(resolve(root, file), "utf8"));
    return {
      POSTGRES_DB: data.POSTGRES_DB,
      POSTGRES_USER: data.POSTGRES_USER,
      POSTGRES_HOST_PORT: data.POSTGRES_HOST_PORT,
      REDIS_HOST_PORT: data.REDIS_HOST_PORT,
      MEDIAFORGE_SECRET_DIR: data.MEDIAFORGE_SECRET_DIR,
    };
  } catch (error) {
    if (
      input.MEDIAFORGE_INFRA_ENV === undefined &&
      (error as NodeJS.ErrnoException).code === "ENOENT"
    )
      return {};
    throw new ConfigurationError("Invalid environment configuration: MEDIAFORGE_INFRA_ENV");
  }
}

function password(path: string, field: string): string {
  try {
    const stats = statSync(path);
    if (stats.isFile() && stats.size <= 66) {
      const value = readFileSync(path, "utf8").replace(/\r?\n$/, "");
      if (/^[\da-f]{64}$/i.test(value)) return value;
    }
  } catch {
    // Never surface filesystem paths or credential contents.
  }
  throw new ConfigurationError(`Invalid environment configuration: ${field}`);
}

export function loadDependencies(input: EnvironmentInput = process.env, root = repositoryRoot) {
  const settings = { ...infrastructure(input, root), ...input };
  const directory = settings.MEDIAFORGE_SECRET_DIR;
  const result = schema.safeParse({
    ...settings,
    POSTGRES_PASSWORD_FILE:
      settings.POSTGRES_PASSWORD_FILE ??
      (directory?.trim() ? resolve(root, directory, "postgres_password") : undefined),
    REDIS_PASSWORD_FILE:
      settings.REDIS_PASSWORD_FILE ??
      (directory?.trim() ? resolve(root, directory, "redis_password") : undefined),
  });
  if (!result.success) {
    const fields = [...new Set(result.error.issues.map((issue) => issue.path.join(".")))].join(
      ", ",
    );
    throw new ConfigurationError(`Invalid environment configuration: ${fields}`);
  }
  // ioredis debug output can include raw AUTH arguments, outside Pino redaction.
  if (input.DEBUG?.split(/[,\s]+/).some((pattern) => matchesGlob("ioredis:redis", pattern))) {
    throw new ConfigurationError("Invalid environment configuration: DEBUG");
  }
  const config = result.data;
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
    redis: {
      host: config.REDIS_HOST,
      port: config.REDIS_HOST_PORT,
      password: password(resolve(root, config.REDIS_PASSWORD_FILE), "REDIS_PASSWORD_FILE"),
      connectTimeout: Math.min(config.REDIS_CONNECT_TIMEOUT_MS, config.HEALTH_CHECK_TIMEOUT_MS),
      commandTimeout: Math.min(config.REDIS_COMMAND_TIMEOUT_MS, config.HEALTH_CHECK_TIMEOUT_MS),
    },
    timeout: config.HEALTH_CHECK_TIMEOUT_MS,
  };
}

export type DependencyConfig = ReturnType<typeof loadDependencies>;
