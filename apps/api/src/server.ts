import { createServer, type Server } from "node:http";
import { loadEnv } from "./config/env.js";
import { createApp } from "./app.js";
import { createLogger } from "./utils/logger.js";

const config = loadEnv();
const logger = createLogger(config);
const app = createApp({ config, logger });

const server: Server = createServer(app);

let shuttingDown = false;
let shutdownTimer: ReturnType<typeof setTimeout> | undefined;

function removeShutdownListeners(): void {
  process.removeListener("SIGINT", handleSigint);
  process.removeListener("SIGTERM", handleSigterm);
}

function beginShutdown(signal: "SIGINT" | "SIGTERM"): void {
  if (shuttingDown) {
    logger.warn({ signal }, "Repeated shutdown signal ignored");
    return;
  }
  shuttingDown = true;

  logger.info({ signal }, "Shutdown started");

  shutdownTimer = setTimeout(() => {
    logger.error({ signal }, "Shutdown deadline exceeded");
    process.exitCode = 1;
    removeShutdownListeners();
    process.exit(1);
  }, 10_000);

  server.close((error) => {
    if (shutdownTimer) {
      clearTimeout(shutdownTimer);
      shutdownTimer = undefined;
    }
    removeShutdownListeners();

    if (error) {
      logger.error({ err: error, signal }, "Shutdown failed");
      process.exitCode = 1;
      return;
    }

    logger.info({ signal }, "Shutdown complete");
    process.exitCode = 0;
  });

  server.closeIdleConnections();
}

function handleSigint(): void {
  beginShutdown("SIGINT");
}

function handleSigterm(): void {
  beginShutdown("SIGTERM");
}

server.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EADDRINUSE") {
    logger.error({ port: config.PORT, host: config.HOST }, "HTTP address is already in use");
  } else {
    logger.error({ err: error }, "HTTP server failed");
  }
  process.exitCode = 1;
});

process.on("SIGINT", handleSigint);
process.on("SIGTERM", handleSigterm);

server.listen(config.PORT, config.HOST, () => {
  logger.info(
    {
      host: config.HOST,
      port: config.PORT,
    },
    "HTTP server started",
  );
});
