import type { ErrorResponse } from "@mediaforge/contracts";
import type { RequestHandler } from "express";

export const notFound: RequestHandler = (request, response) => {
  const requestId = String(request.id);
  response.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "The requested resource was not found.",
      requestId,
      correlationId: null,
      retryable: false,
      details: null,
    },
  } satisfies ErrorResponse);
};
