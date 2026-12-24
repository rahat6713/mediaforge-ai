import type { Logger } from "pino";
import type { Worker } from "bullmq";

export function startWorker(
  worker: Pick<Worker, "waitUntilReady" | "run" | "close">,
  logger: Logger,
  runtime: Pick<NodeJS.Process, "on" | "off" | "exit" | "exitCode"> = process,
  deadlineMs = 10_000,
) {
  let stopping = false;
  let ready = false;
  const startup = setTimeout(() => stop("startup-timeout"), deadlineMs);

  function interrupt() {
    stop("SIGINT");
  }
  function terminate() {
    stop("SIGTERM");
  }

  function stop(reason: string) {
    if (stopping) return;
    stopping = true;
    clearTimeout(startup);
    const failed = reason !== "SIGINT" && reason !== "SIGTERM";
    if (failed) logger.error({ reason }, "Worker failed");
    logger.info({ reason }, "Shutdown started");
    const deadline = setTimeout(() => {
      logger.error("Shutdown deadline exceeded");
      runtime.exit(1);
    }, deadlineMs);
    void worker
      .close(!ready)
      .then(
        () => {
          runtime.exitCode = failed ? 1 : 0;
          logger.info("Shutdown complete");
        },
        () => {
          logger.error("Shutdown failed");
          runtime.exit(1);
        },
      )
      .finally(() => {
        clearTimeout(deadline);
        runtime.off("SIGINT", interrupt);
        runtime.off("SIGTERM", terminate);
      });
  }

  runtime.on("SIGINT", interrupt);
  runtime.on("SIGTERM", terminate);
  logger.info("Worker starting");
  void worker.waitUntilReady().then(
    () => {
      if (stopping) return;
      clearTimeout(startup);
      ready = true;
      logger.info("Worker ready");
      void worker.run().then(
        () => stop("worker-stopped"),
        () => stop("worker-failed"),
      );
    },
    () => stop("startup-failed"),
  );
}
