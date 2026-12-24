import { readFileSync, statSync } from "node:fs";
import { isIP } from "node:net";
import { matchesGlob, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { z } from "zod";

export type EnvironmentInput = Record<string, string | undefined>;
export class ConfigurationError extends Error {}

export const repositoryRoot = fileURLToPath(new URL("../../../", import.meta.url));
export const nonEmpty = z
  .string()
  .trim()
  .min(1)
  .regex(/^[^\0\r\n]+$/);
export const host = nonEmpty
  .max(253)
  .refine(
    (value) =>
      isIP(value) !== 0 ||
      (!/^[\d.]+$/.test(value) &&
        value.split(".").every((label) => /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i.test(label))),
  );
export const integer = (max: number) =>
  z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(max));
export const timeout = integer(5000).default("1000");
export const redisFields = {
  REDIS_HOST: host.default("127.0.0.1"),
  REDIS_HOST_PORT: integer(65535),
  REDIS_PASSWORD_FILE: nonEmpty,
  REDIS_CONNECT_TIMEOUT_MS: timeout,
  REDIS_COMMAND_TIMEOUT_MS: timeout,
};
type RedisSettings = z.infer<z.ZodObject<typeof redisFields>>;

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

export function password(path: string, field: string): string {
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

export function infrastructureSettings(
  input: EnvironmentInput,
  root = repositoryRoot,
): EnvironmentInput {
  const settings = { ...infrastructure(input, root), ...input };
  const directory = settings.MEDIAFORGE_SECRET_DIR;
  return {
    ...settings,
    REDIS_PASSWORD_FILE:
      settings.REDIS_PASSWORD_FILE ??
      (directory?.trim() ? resolve(root, directory, "redis_password") : undefined),
  };
}

export function parseSettings<T extends z.ZodTypeAny>(
  schema: T,
  input: EnvironmentInput,
): z.output<T> {
  const result = schema.safeParse(input);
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
  return result.data;
}

export function redisOptions(config: RedisSettings, root = repositoryRoot, deadline = Infinity) {
  return {
    host: config.REDIS_HOST,
    port: config.REDIS_HOST_PORT,
    password: password(resolve(root, config.REDIS_PASSWORD_FILE), "REDIS_PASSWORD_FILE"),
    connectTimeout: Math.min(config.REDIS_CONNECT_TIMEOUT_MS, deadline),
    commandTimeout: Math.min(config.REDIS_COMMAND_TIMEOUT_MS, deadline),
  };
}
