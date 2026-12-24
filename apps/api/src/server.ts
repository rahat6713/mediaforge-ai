import { createServer } from "node:http";
import { createApp } from "./app.js";
import { loadDependencies } from "./config/dependencies.js";
import { ConfigurationError, loadEnv } from "./config/env.js";
import { createPostgres } from "./health/postgres.js";
import { createRedis } from "./health/redis.js";
import { createHealthService } from "./health/service.js";
import { createLogger } from "./utils/logger.js";

function start() {
  const config = loadEnv();
  const dependencies = loadDependencies();
  const logger = createLogger(config);
  const health = createHealthService(
    {
      postgres: createPostgres(dependencies.postgres),
      redis: createRedis(dependencies.redis),
    },
    dependencies.timeout,
    logger,
  );
  const server = createServer(createApp({ config, logger, readiness: health.readiness }));
  let shuttingDown = false;

  function beginShutdown(signal: "SIGINT" | "SIGTERM" | "server-error"): void {
    if (shuttingDown) {
      logger.warn({ signal }, "Repeated shutdown signal ignored");
      return;
    }
    shuttingDown = true;
    health.stop();
    logger.info({ signal }, "Shutdown started");

    const deadline = setTimeout(() => {
      logger.error({ signal }, "Shutdown deadline exceeded");
      process.exit(1);
    }, 10_000);

    async function finish(error?: Error) {
      try {
        await health.close();
        if (error) throw error;
        if (signal !== "server-error") {
          logger.info({ signal }, "Shutdown complete");
          process.exitCode = 0;
        }
      } catch {
        logger.error({ signal }, "Shutdown failed");
        process.exitCode = 1;
      } finally {
        clearTimeout(deadline);
        process.removeListener("SIGINT", handleSigint);
        process.removeListener("SIGTERM", handleSigterm);
      }
    }

    if (server.listening) {
      server.close(finish);
      server.closeIdleConnections();
    } else {
      void finish();
    }
  }

  function handleSigint() {
    beginShutdown("SIGINT");
  }

  function handleSigterm() {
    beginShutdown("SIGTERM");
  }

  server.on("error", (error: NodeJS.ErrnoException) => {
    if (error.code === "EADDRINUSE") {
      logger.error({ port: config.PORT, host: config.HOST }, "HTTP address is already in use");
    } else {
      logger.error("HTTP server failed");
    }
    process.exitCode = 1;
    beginShutdown("server-error");
  });

  process.on("SIGINT", handleSigint);
  process.on("SIGTERM", handleSigterm);

  server.listen(config.PORT, config.HOST, () => {
    logger.info({ host: config.HOST, port: config.PORT }, "HTTP server started");
  });
}

try {
  start();
} catch (error) {
  const logger = createLogger({ NODE_ENV: "development", LOG_LEVEL: "error" });
  logger.error(error instanceof ConfigurationError ? error.message : "API startup failed");
  process.exitCode = 1;
}
