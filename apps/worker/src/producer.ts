import { demoJobName, demoJobSchema, type DemoJob, type DemoResult } from "@mediaforge/contracts";
import { Queue } from "bullmq";
import { Redis } from "ioredis";
import type { WorkerConfig } from "./config.js";
import { jobId, prefix, queueName } from "./queue.js";

export class SubmissionError extends Error {}

export function createProducer(config: WorkerConfig) {
  const { password, ...options } = config.redis;
  const client = new Redis({
    ...options,
    lazyConnect: true,
    enableReadyCheck: false,
    enableOfflineQueue: false,
    disableClientInfo: true,
    autoResendUnfulfilledCommands: false,
    maxRetriesPerRequest: 0,
    retryStrategy: () => null,
    disconnectTimeout: 250,
  });
  // Connection errors are reported through the bounded submission.
  client.on("error", () => {});
  let queue: Queue<DemoJob, DemoResult> | undefined;
  let opening: Promise<Queue<DemoJob, DemoResult>> | undefined;
  let closing: Promise<void> | undefined;

  async function open() {
    await client.connect();
    if ((await client.auth(password)) !== "OK" || closing) throw new SubmissionError();
    queue = new Queue<DemoJob, DemoResult>(queueName, {
      connection: client,
      prefix,
      defaultJobOptions: config.jobs,
      streams: { events: { maxLen: 1000 } },
    });
    queue.on("error", () => {});
    return queue;
  }

  function close() {
    closing ??= (async () => {
      client.disconnect();
      await queue?.close();
    })();
    return closing;
  }

  async function enqueue(input: unknown) {
    const parsed = demoJobSchema.safeParse(input);
    if (!parsed.success) throw new SubmissionError("Invalid demonstration job");
    if (closing) throw new SubmissionError("Producer closed");
    const id = jobId(parsed.data);
    let timer: NodeJS.Timeout | undefined;
    try {
      const ready = (opening ??= open());
      await Promise.race([
        ready.then((q) => q.add(demoJobName, parsed.data, { jobId: id })),
        new Promise<never>((_, reject) => {
          timer = setTimeout(reject, options.connectTimeout + 3 * options.commandTimeout);
        }),
      ]);
      return id;
    } catch {
      await close();
      throw new SubmissionError("Queue unavailable");
    } finally {
      clearTimeout(timer);
    }
  }

  return { enqueue, close };
}
