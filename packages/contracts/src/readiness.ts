import { z } from "zod";
import { errorMetadataSchema, errorResponseSchema, successResponseSchema } from "./responses.js";

export const dependencyHealthSchema = z.enum(["up", "down"]);
export type DependencyHealth = z.infer<typeof dependencyHealthSchema>;

export const readinessChecksSchema = z
  .object({
    postgres: dependencyHealthSchema,
    redis: dependencyHealthSchema,
  })
  .strict();
export type ReadinessChecks = z.infer<typeof readinessChecksSchema>;

export const readinessResponseSchema = successResponseSchema(
  z
    .object({
      status: z.literal("ready"),
      checks: readinessChecksSchema.extend({ postgres: z.literal("up"), redis: z.literal("up") }),
    })
    .strict(),
);
export type ReadinessResponse = z.infer<typeof readinessResponseSchema>;

export const readinessUnavailableSchema = errorResponseSchema.extend({
  error: errorMetadataSchema
    .extend({
      code: z.literal("SERVICE_NOT_READY"),
      message: z.literal("Required dependencies are unavailable"),
      retryable: z.literal(true),
      details: readinessChecksSchema.refine(
        ({ postgres, redis }) => postgres === "down" || redis === "down",
      ),
    })
    .strict(),
});
export type ReadinessUnavailable = z.infer<typeof readinessUnavailableSchema>;
