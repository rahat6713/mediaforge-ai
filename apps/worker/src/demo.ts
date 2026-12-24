import pino from "pino";
import { ConfigurationError } from "@mediaforge/server-config";
import { loadConfig } from "./config.js";
import { createProducer, SubmissionError } from "./producer.js";

const logger = pino({ base: { service: "mediaforge-producer" } });
try {
  const config = loadConfig();
  logger.level = config.level;
  const producer = createProducer(config);
  try {
    const [operationId, input] = process.argv.slice(2);
    const value = input && /^\d+$/.test(input) ? Number(input) : undefined;
    const jobId = await producer.enqueue({ schemaVersion: 1, operationId, payload: { value } });
    logger.info({ jobId }, "Job submitted");
  } finally {
    await producer.close();
  }
} catch (error) {
  logger.error(
    error instanceof ConfigurationError || error instanceof SubmissionError
      ? error.message
      : "Submission failed",
  );
  process.exitCode = 1;
}
