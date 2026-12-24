import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";

export const requestId: RequestHandler = (request, response, next) => {
  const requestId = randomUUID();
  request.id = requestId;
  response.setHeader("X-Request-ID", requestId);

  const originalUrl = request.originalUrl ?? "";
  const pathname = originalUrl.split("?", 1)[0] ?? "";

  if (request.method === "GET" && ["/api/v1", "/health/live", "/health/ready"].includes(pathname)) {
    response.locals["mediaforgeRoute"] = pathname;
  } else {
    response.locals["mediaforgeRoute"] = "unknown";
  }

  next();
};
