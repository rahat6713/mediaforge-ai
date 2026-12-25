import { expect, jest, test } from "@jest/globals";
import { createApiClient } from "../src/lib/api";
import { identity, live, pendingRequest, ready, unavailable } from "./responses";

const base = "https://example.test/prefix/";

test("fixed GETs preserve the base path, omit credentials and validate each response", async () => {
  const fetcher = jest
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json(identity))
    .mockResolvedValueOnce(Response.json(live))
    .mockResolvedValueOnce(Response.json(ready));
  const api = createApiClient(base, fetcher);
  expect(await api.identity()).toEqual({ kind: "ok", value: identity });
  expect(await api.liveness()).toEqual({ kind: "ok", value: live });
  expect(await api.readiness()).toEqual({ kind: "ok", value: ready });
  expect(fetcher.mock.calls.map(([url]) => String(url))).toEqual(
    ["api/v1", "health/live", "health/ready"].map((path) => base + path),
  );
  for (const [, options] of fetcher.mock.calls) {
    expect(options).toMatchObject({
      method: "GET",
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
    });
  }
});

test("invalid endpoint bases fail before transport without echoing input", () => {
  for (const url of [
    "//host",
    "file:///path",
    "https://u:p@host",
    base + "?key=value",
    base + "#x",
  ]) {
    expect(() => createApiClient(url)).toThrow(/^Invalid API base URL$/);
  }
});

test("only a valid readiness 503 means unavailable", async () => {
  const api = createApiClient(base, async () => Response.json(unavailable, { status: 503 }));
  expect(await api.readiness()).toEqual({
    kind: "unavailable",
    status: 503,
    requestId: "request-1",
    correlationId: null,
  });
  expect(await api.liveness()).toMatchObject({ kind: "http", status: 503 });
  const inconsistent = { error: { ...unavailable.error, details: ready.data.checks } };
  const broken = createApiClient(base, async () => Response.json(inconsistent, { status: 503 }));
  expect(await broken.readiness()).toEqual({ kind: "invalid", status: 503 });
});

test("structured errors retain only safe diagnostics and discard internal details", async () => {
  const error = {
    ...unavailable.error,
    message: "synthetic-private",
    details: "/private/file",
    correlationId: "corr-1",
  };
  const api = createApiClient(base, async () => Response.json({ error }, { status: 500 }));
  expect(await api.identity()).toEqual({
    kind: "http",
    status: 500,
    requestId: "request-1",
    correlationId: "corr-1",
  });
  error.requestId = "/private/path";
  error.correlationId = "x".repeat(129);
  expect(await api.identity()).toEqual({ kind: "http", status: 500 });
});

test.each([
  [
    "malformed JSON",
    new Response('{"private":', { headers: { "content-type": "application/json" } }),
    "format",
  ],
  ["HTML", new Response("<p>synthetic-private</p>"), "format"],
  ["wrong contract", Response.json(identity), "invalid"],
  ["unexpected success", Response.json(ready, { status: 201 }), "http"],
  [
    "malformed error",
    new Response("{", { status: 500, headers: { "content-type": "application/json" } }),
    "http",
  ],
  ["gateway error", new Response("synthetic-private", { status: 502 }), "http"],
] as const)("rejects %s without leaking content", async (_, response, kind) => {
  const api = createApiClient(base, async () => response);
  expect(await api.readiness()).toEqual({ kind, status: response.status });
});

test("network exceptions stay private", async () => {
  const api = createApiClient(base, async () => {
    throw new Error("synthetic-private");
  });
  expect(await api.liveness()).toEqual({ kind: "network" });
});

test("the deadline aborts the request and releases caller listeners", async () => {
  jest.useFakeTimers();
  const controller = new AbortController();
  const remove = jest.spyOn(controller.signal, "removeEventListener");
  const result = createApiClient(base, pendingRequest).identity(controller.signal);
  await jest.advanceTimersByTimeAsync(5000);
  expect(await result).toEqual({ kind: "timeout" });
  expect(remove).toHaveBeenCalledWith("abort", expect.any(Function));
  expect(jest.getTimerCount()).toBe(0);
});

test("cancellation before and during a request never becomes a network error", async () => {
  jest.useFakeTimers();
  const controller = new AbortController();
  const fetcher = jest.fn<typeof fetch>(pendingRequest);
  const api = createApiClient(base, fetcher);
  const result = api.liveness(controller.signal);
  controller.abort("synthetic-private");
  expect(await result).toEqual({ kind: "cancelled" });
  expect(await api.identity(controller.signal)).toEqual({ kind: "cancelled" });
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(jest.getTimerCount()).toBe(0);
});

test("success releases the timer and detaches cancellation", async () => {
  jest.useFakeTimers();
  const controller = new AbortController();
  const fetcher = jest.fn<typeof fetch>().mockResolvedValue(Response.json(ready));
  await createApiClient(base, fetcher).readiness(controller.signal);
  controller.abort();
  expect(fetcher.mock.calls[0]?.[1]?.signal?.aborted).toBe(false);
  expect(jest.getTimerCount()).toBe(0);
});
