import { ConfigurationError, type EnvironmentInput } from "@mediaforge/server-config";
import { parseHttpBaseUrl } from "@mediaforge/config";
import { z } from "zod";

const nodeEnvSchema = z.enum(["development", "test", "production"]);
const logLevelSchema = z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]);
const portSchema = z.coerce
  .number({ invalid_type_error: "PORT must be a number" })
  .int("PORT must be an integer")
  .min(1, "PORT must be at least 1")
  .max(65535, "PORT must be at most 65535");

const originSchema = z.string().transform((value, context) => {
  const url = parseHttpBaseUrl(value);
  if (!url || url.pathname !== "/") {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Expected an HTTP or HTTPS origin",
    });
    return z.NEVER;
  }

  return url.origin;
});

const envSchema = z.object({
  NODE_ENV: nodeEnvSchema.default("development"),
  PORT: portSchema.default(3000),
  HOST: z.string().trim().min(1, "HOST must not be empty").default("127.0.0.1"),
  LOG_LEVEL: logLevelSchema.default("info"),
  CORS_ORIGINS: z
    .string()
    .optional()
    .default("http://127.0.0.1:5173")
    .transform((value, context) => {
      const origins = value
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);

      if (origins.length === 0) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: "CORS_ORIGINS must contain at least one origin",
        });
        return z.NEVER;
      }

      const parsed = z.array(originSchema).safeParse(origins);
      if (!parsed.success) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: "CORS_ORIGINS contains an invalid origin",
        });
        return z.NEVER;
      }

      return parsed.data;
    }),
});

export type AppConfig = z.infer<typeof envSchema>;
export { ConfigurationError, type EnvironmentInput };

export function loadEnv(input: EnvironmentInput = process.env): AppConfig {
  const result = envSchema.safeParse(input);
  if (!result.success) {
    const fields = result.error.issues
      .map((issue) => issue.path.join(".") || "environment")
      .join(", ");
    throw new ConfigurationError(`Invalid environment configuration: ${fields}`);
  }

  return result.data;
}
