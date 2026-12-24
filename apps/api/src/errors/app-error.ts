import type { ErrorMetadata } from "@mediaforge/contracts";

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details: ErrorMetadata["details"];
  readonly retryable: boolean;

  constructor(
    message: string,
    options: {
      statusCode: number;
      code: string;
      details?: ErrorMetadata["details"];
      retryable?: boolean;
    },
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = options.statusCode;
    this.code = options.code;
    this.details = options.details ?? null;
    this.retryable = options.retryable ?? false;
  }
}
