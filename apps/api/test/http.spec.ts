import { createServer } from "node:http";
import { once } from "node:events";
import { afterEach, expect, jest, test } from "@jest/globals";
import {
  apiInfoResponseSchema,
  livenessResponseSchema,
  readinessResponseSchema,
  readinessUnavailableSchema,
  errorResponseSchema,
  type ReadinessChecks,
} from "@mediaforge/contracts";
import pino from "pino";
import request from "supertest";
import { createApp } from "../src/app.js";
import { loadEnv } from "../src/config/env.js";

const origin = "https://allowed.example";
const privateValue = "synthetic-private";
const config = loadEnv({ NODE_ENV: "test", CORS_ORIGINS: origin });
const servers = new Set<ReturnType<typeof createServer>>();
afterEach(async () => {
  for (const server of servers) if (server.listening) await server[Symbol.asyncDispose]();
  servers.clear();
});

async function fixture() {
  const logs: string[] = [];
  const logger = pino(
    { base: null },
    {
      write(line) {
        logs.push(line);
      },
    },
  );
  const readiness = jest
    .fn<() => Promise<ReadinessChecks>>()
    .mockResolvedValue({ postgres: "up", redis: "up" });
  // Supertest otherwise uses an unspecified host for its ephemeral listener.
  const server = createServer(createApp({ config, logger, readiness }));
  servers.add(server);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const http = request(server);
  return { http, readiness, logs };
}

test("API preflight permits only configured origins without credentials", async () => {
  const { http } = await fixture();
  const allowed = await http
    .options("/api/v1")
    .set("Origin", origin)
    .set("Access-Control-Request-Method", "GET")
    .expect(204);
  expect(allowed.headers["access-control-allow-origin"]).toBe(origin);
  expect(allowed.headers.vary).toContain("Origin");
  expect(allowed.headers["access-control-allow-credentials"]).toBeUndefined();
  const blocked = await http
    .get("/api/v1")
    .set("Origin", origin + ".invalid")
    .expect(200);
  expect(blocked.headers["access-control-allow-origin"]).toBeUndefined();
  expect(blocked.headers["x-powered-by"]).toBeUndefined();
  expect(blocked.headers["x-frame-options"]).toBe("SAMEORIGIN");
  expect(blocked.headers["x-content-type-options"]).toBe("nosniff");
  expect(apiInfoResponseSchema.parse(blocked.body)).toEqual(blocked.body);
});

test("liveness never probes dependencies and readiness failures remain uncached and retryable", async () => {
  const { http, readiness } = await fixture();
  const live = await http.get("/health/live").expect(200).expect("Cache-Control", "no-store");
  expect(livenessResponseSchema.parse(live.body)).toEqual(live.body);
  expect(readiness).not.toHaveBeenCalled();
  const ready = await http.get("/health/ready").expect(200).expect("Cache-Control", "no-store");
  expect(readinessResponseSchema.parse(ready.body)).toEqual(ready.body);
  readiness.mockResolvedValueOnce({ postgres: "down", redis: "up" });
  const failed = await http
    .get("/health/ready")
    .set("X-Correlation-ID", privateValue)
    .expect(503)
    .expect("Cache-Control", "no-store");
  expect(readinessUnavailableSchema.parse(failed.body).error).toMatchObject({
    details: { postgres: "down", redis: "up" },
    requestId: failed.headers["x-request-id"],
    correlationId: null,
  });
});

test("one completion log per request uses safe route names and classifies success, client and server failures", async () => {
  const { http, logs, readiness } = await fixture();
  const headers = {
    Authorization: "Bearer " + privateValue,
    Cookie: "token=" + privateValue,
    "X-Request-ID": privateValue,
    "X-Correlation-ID": privateValue,
  };
  readiness.mockRejectedValueOnce(new Error("password=" + privateValue));
  const success = await http
    .get("/api/v1?token=" + privateValue)
    .set(headers)
    .expect(200);
  const unknown = await http
    .get("/" + privateValue)
    .set(headers)
    .expect(404);
  const failed = await http
    .get("/health/ready")
    .set(headers)
    .expect(500)
    .expect("Cache-Control", "no-store");
  const ids = [success, unknown, failed].map((response) => response.headers["x-request-id"]);
  for (const id of ids)
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  expect(new Set(ids).size).toBe(3);
  expect(errorResponseSchema.parse(unknown.body).error).toMatchObject({
    requestId: ids[1],
    correlationId: null,
    code: "NOT_FOUND",
  });
  expect(failed.body).toEqual({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected error occurred.",
      requestId: ids[2],
      correlationId: null,
      retryable: false,
      details: null,
    },
  });
  expect(logs.map((line) => JSON.parse(line))).toMatchObject([
    { level: 30, route: "/api/v1", requestId: ids[0] },
    { level: 40, route: "unknown", requestId: ids[1] },
    { level: 50, route: "/health/ready", requestId: ids[2] },
  ]);
  expect(logs.join("")).not.toContain(privateValue);
});

test("the exact JSON byte limit reaches routing, while one extra byte or invalid JSON fails before routing", async () => {
  const { http, logs } = await fixture();
  const body = JSON.stringify([privateValue]);
  const limit = body.padEnd(1024 ** 2);
  for (const [input, status, code] of [
    [limit, 404, "NOT_FOUND"],
    [limit + " ", 413, "PAYLOAD_TOO_LARGE"],
    [body.slice(0, -1), 400, "INVALID_JSON"],
  ] as const) {
    const response = await http
      .post("/unknown")
      .set("Origin", origin)
      .type("json")
      .send(input)
      .expect(status)
      .expect("Access-Control-Allow-Origin", origin);
    expect(errorResponseSchema.parse(response.body).error).toMatchObject({
      code,
      requestId: response.headers["x-request-id"],
      details: null,
    });
    expect(response.text).not.toContain(privateValue);
  }
  expect(logs.join("")).not.toContain(privateValue);
});
