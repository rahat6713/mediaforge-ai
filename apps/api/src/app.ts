import type { LivenessResponse } from "@mediaforge/contracts";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import type { Logger } from "pino";
import { loadEnv, type AppConfig } from "./config/env.js";
import { createErrorHandler } from "./middleware/error-handler.js";
import { notFound } from "./middleware/not-found.js";
import { requestId } from "./middleware/request-id.js";
import { apiRouter } from "./routes/index.js";
import { createLogger } from "./utils/logger.js";

export interface CreateAppOptions {
  config?: AppConfig;
  logger?: Logger;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const config = options.config ?? loadEnv();
  const logger = options.logger ?? createLogger(config);
  const app = express();

  app.disable("x-powered-by");

  app.use(requestId);
  app.use(
    pinoHttp({
      logger,
      serializers: {
        req(request) {
          return {
            id: String(request.id),
            method: request.method,
          };
        },
        res(response) {
          return {
            statusCode: response.statusCode,
          };
        },
      },
      customSuccessObject(request, response, value) {
        return {
          requestId: String(request.id),
          route: String(response.locals["mediaforgeRoute"] ?? "unknown"),
          method: request.method,
          res: value.res,
          responseTime: value.responseTime,
        };
      },
      customErrorObject(request, response, _error, value) {
        return {
          requestId: String(request.id),
          route: String(response.locals["mediaforgeRoute"] ?? "unknown"),
          method: request.method,
          res: value.res,
          responseTime: value.responseTime,
        };
      },
      customLogLevel(_request, response) {
        if (response.statusCode >= 500) return "error";
        if (response.statusCode >= 400) return "warn";
        return "info";
      },
      redact: {
        paths: [
          "req.headers.authorization",
          "req.headers.cookie",
          "req.url",
          "req.originalUrl",
          "req.query",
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
    }),
  );
  app.use(helmet());
  app.use(
    cors({
      credentials: false,
      origin(origin, callback) {
        if (origin === undefined || config.CORS_ORIGINS.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
    }),
  );
  app.use(
    express.json({
      limit: "1mb",
      strict: true,
    }),
  );

  app.get("/health/live", (_request, response) => {
    response.status(200).json({
      success: true,
      data: {
        status: "live",
      },
    } satisfies LivenessResponse);
  });
  app.use("/api/v1", apiRouter);

  app.use(notFound);
  app.use(createErrorHandler());

  return app;
}
