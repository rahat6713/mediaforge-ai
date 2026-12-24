import pino from "pino";
import { ConfigurationError } from "@mediaforge/server-config";
import { loadConfig } from "./config.js";
import { startWorker } from "./lifecycle.js";
import { createWorker } from "./worker.js";

const logger = pino({ base: { service: "mediaforge-worker" } });
try {
  const config = loadConfig();
  logger.level = config.level;
  startWorker(createWorker(config, logger), logger);
} catch (error) {
  logger.error(error instanceof ConfigurationError ? error.message : "Worker startup failed");
  process.exitCode = 1;
}
