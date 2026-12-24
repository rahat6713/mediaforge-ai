import type { ErrorMetadata, ErrorResponse } from "@mediaforge/contracts";
import type { ErrorRequestHandler } from "express";
import { AppError } from "../errors/app-error.js";

type HttpError = Error & {
  status?: number;
  statusCode?: number;
  type?: string;
};

export function createErrorHandler(): ErrorRequestHandler {
  return (error: HttpError, request, response, next) => {
    if (response.headersSent) {
      next(error);
      return;
    }

    let statusCode = 500;
    let code = "INTERNAL_SERVER_ERROR";
    let message = "An unexpected error occurred.";
    let retryable = false;
    let details: ErrorMetadata["details"] = null;

    if (error instanceof AppError) {
      statusCode = error.statusCode;
      code = error.code;
      message = error.message;
      retryable = error.retryable;
      details = error.details;
    } else if (error.type === "entity.parse.failed") {
      statusCode = 400;
      code = "INVALID_JSON";
      message = "The request body contains malformed JSON.";
    } else if (
      error.type === "entity.too.large" ||
      error.status === 413 ||
      error.statusCode === 413
    ) {
      statusCode = 413;
      code = "PAYLOAD_TOO_LARGE";
      message = "The request body is too large.";
    }

    response.status(statusCode).json({
      error: {
        code,
        message,
        requestId: String(request.id),
        correlationId: null,
        retryable,
        details,
      },
    } satisfies ErrorResponse);
  };
}
