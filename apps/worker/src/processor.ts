import {
  demoJobName,
  demoJobSchema,
  demoResultSchema,
  type DemoJob,
  type DemoResult,
} from "@mediaforge/contracts";
import { UnrecoverableError, type Job } from "bullmq";
import { jobId } from "./queue.js";

export class TransientError extends Error {}
export type Processor = (data: DemoJob) => DemoResult | Promise<DemoResult>;

const double: Processor = ({ payload }) => ({ doubled: payload.value * 2 });

export async function processJob(
  job: Pick<Job<unknown>, "id" | "name" | "data">,
  process: Processor = double,
): Promise<DemoResult> {
  const input = demoJobSchema.safeParse(job.data);
  if (job.name !== demoJobName || !input.success || job.id !== jobId(input.data)) {
    throw new UnrecoverableError("Invalid demonstration job");
  }
  try {
    return demoResultSchema.parse(await process(input.data));
  } catch (error) {
    // Only explicitly classified transient failures may be retried. Redis retains the reason.
    if (error instanceof TransientError) throw new Error("Transient processor failure");
    throw new UnrecoverableError("Permanent processor failure");
  }
}
