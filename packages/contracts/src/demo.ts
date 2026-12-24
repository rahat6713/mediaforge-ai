import { z } from "zod";

export const demoJobName = "demo.double";
export const demoJobSchema = z
  .object({
    schemaVersion: z.literal(1),
    operationId: z
      .string()
      .min(1)
      .max(64)
      .regex(/^[a-z0-9][a-z0-9-]*$/),
    payload: z.object({ value: z.number().int().min(0).max(1_000_000) }).strict(),
  })
  .strict();

export const demoResultSchema = z
  .object({
    doubled: z.number().int().min(0).max(2_000_000).multipleOf(2),
  })
  .strict();

export type DemoJob = z.infer<typeof demoJobSchema>;
export type DemoResult = z.infer<typeof demoResultSchema>;
