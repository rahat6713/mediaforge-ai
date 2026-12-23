import pino, { type Logger } from "pino";
import type { AppConfig } from "../config/env.js";

export function createLogger(config: Pick<AppConfig, "LOG_LEVEL" | "NODE_ENV">): Logger {
  return pino({
    level: config.LOG_LEVEL,
    base: {
      service: "mediaforge-api",
      environment: config.NODE_ENV,
    },
    redact: {
      paths: [
        "req.url",
        "req.originalUrl",
        "req.query",
        "req.headers.authorization",
        "req.headers.cookie",
        "request.body",
        "response.body",
        "*.password",
        "*.token",
        "*.secret",
        "*.authorization",
        "*.cookie",
      ],
      censor: "[REDACTED]",
    },
  });
}
