import { z } from "zod";

const nodeEnvSchema = z.enum(["development", "test", "production"]);
const logLevelSchema = z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]);
const portSchema = z.coerce
  .number({ invalid_type_error: "PORT must be a number" })
  .int("PORT must be an integer")
  .min(1, "PORT must be at least 1")
  .max(65535, "PORT must be at most 65535");

const originSchema = z.string().transform((value, context) => {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "CORS origins must be valid URLs",
    });
    return z.NEVER;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "CORS origins must use HTTP or HTTPS",
    });
    return z.NEVER;
  }

  if (
    url.pathname !== "/" ||
    url.search !== "" ||
    url.hash !== "" ||
    url.username !== "" ||
    url.password !== ""
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "CORS origins must not include paths, credentials, query strings, or fragments",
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
    .default("http://localhost:5173")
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
export type EnvironmentInput = Record<string, string | undefined>;

export function loadEnv(input: EnvironmentInput = process.env): AppConfig {
  const result = envSchema.safeParse(input);
  if (!result.success) {
    const fields = result.error.issues
      .map((issue) => issue.path.join(".") || "environment")
      .join(", ");
    throw new Error(`Invalid environment configuration: ${fields}`);
  }

  return result.data;
}
