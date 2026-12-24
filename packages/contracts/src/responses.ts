import { z } from "zod";

export function successResponseSchema<T extends z.ZodTypeAny>(data: T) {
  return z.object({ success: z.literal(true), data }).strict();
}

export type SuccessResponse<T> = z.infer<ReturnType<typeof successResponseSchema<z.ZodType<T>>>>;

export const apiInfoResponseSchema = successResponseSchema(
  z.object({ service: z.literal("mediaforge-api"), version: z.literal("v1") }),
);
export type ApiInfoResponse = z.infer<typeof apiInfoResponseSchema>;

export const livenessResponseSchema = successResponseSchema(
  z.object({ status: z.literal("live") }),
);
export type LivenessResponse = z.infer<typeof livenessResponseSchema>;

export const requestIdSchema = z.string().min(1);
export const correlationIdSchema = z.string().min(1).nullable();

// A missing field is different from an explicit null. Zod 3 treats z.unknown() as optional.
const scalarSchema = z.union([z.string(), z.number().finite(), z.boolean(), z.null()]);
type JsonValue = z.infer<typeof scalarSchema> | JsonValue[] | { [key: string]: JsonValue };
const detailsSchema: z.ZodType<JsonValue> = z.lazy(() =>
  z.union([scalarSchema, z.array(detailsSchema), z.record(detailsSchema)]),
);

export const errorMetadataSchema = z.object({
  code: z.string(),
  message: z.string(),
  requestId: requestIdSchema,
  correlationId: correlationIdSchema,
  retryable: z.boolean(),
  details: detailsSchema,
});
export type ErrorMetadata = z.infer<typeof errorMetadataSchema>;

export const errorResponseSchema = z.object({ error: errorMetadataSchema }).strict();
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
