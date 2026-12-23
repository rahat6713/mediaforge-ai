import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";

export const requestId: RequestHandler = (request, response, next) => {
  const requestId = randomUUID();
  request.id = requestId;
  response.setHeader("X-Request-ID", requestId);

  const originalUrl = request.originalUrl ?? "";
  const pathname = originalUrl.split("?", 1)[0] ?? "";

  if (request.method === "GET" && (pathname === "/api/v1" || pathname === "/health/live")) {
    response.locals["mediaforgeRoute"] = pathname === "/api/v1" ? "/api/v1" : "/health/live";
  } else {
    response.locals["mediaforgeRoute"] = "unknown";
  }

  next();
};
