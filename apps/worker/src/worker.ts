import { demoJobName, type DemoResult } from "@mediaforge/contracts";
import { UnrecoverableError, Worker, type Job } from "bullmq";
import type { Logger } from "pino";
import type { WorkerConfig } from "./config.js";
import { processJob, type Processor } from "./processor.js";
import { prefix, queueName, workerConnection } from "./queue.js";

function fields(job: Job | undefined) {
  return {
    jobId: job?.id && /^double-[a-z0-9][a-z0-9-]{0,63}$/.test(job.id) ? job.id : undefined,
    jobName: job?.name === demoJobName ? demoJobName : undefined,
    attempt: job?.attemptsStarted,
    durationMs:
      job?.processedOn === undefined ? undefined : Math.max(0, Date.now() - job.processedOn),
  };
}

export function createWorker(config: WorkerConfig, logger: Logger, processor?: Processor) {
  // BullMQ owns both the command and blocking clients and closes both with the worker.
  const worker = new Worker<unknown, DemoResult>(queueName, (job) => processJob(job, processor), {
    prefix,
    connection: workerConnection(config.redis),
    concurrency: config.concurrency,
    autorun: false,
    removeOnComplete: config.jobs.removeOnComplete,
    removeOnFail: config.jobs.removeOnFail,
  });
  let lastWarning = -Infinity;
  worker.on("error", () => {
    if (Date.now() - lastWarning >= 30000) {
      lastWarning = Date.now();
      logger.warn({ classification: "worker-error" }, "Worker error");
    }
  });
  worker.on("active", (job) => logger.info(fields(job), "Job active"));
  worker.on("completed", (job) => logger.info(fields(job), "Job completed"));
  worker.on("failed", (job, error) => {
    const classification =
      error instanceof UnrecoverableError
        ? "permanent"
        : job && job.attemptsMade < (job.opts.attempts ?? 1)
          ? "retrying"
          : "exhausted";
    logger.warn({ ...fields(job), classification }, "Job failed");
  });
  worker.on("stalled", () => logger.warn("Job stalled"));
  return worker;
}
