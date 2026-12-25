import { beforeEach, expect, jest, test } from "@jest/globals";
import { StrictMode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { ConnectionStatus } from "../src/components/layout/ConnectionStatus";
import { renderRoute } from "./render";
import { identity, live, pendingRequest, ready, unavailable } from "./responses";

beforeEach(() => {
  jest.useFakeTimers();
});

function start() {
  return jest
    .mocked(window.fetch)
    .mockResolvedValueOnce(Response.json(identity))
    .mockResolvedValueOnce(Response.json(live));
}

function status() {
  return screen.getByRole("status", { name: "Service connection" });
}

async function tick(ms = 0) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

test("StrictMode starts one check and repeats only readiness while healthy", async () => {
  const fetcher = start().mockImplementation(async () => Response.json(ready));
  const view = render(
    <StrictMode>
      <ConnectionStatus />
    </StrictMode>,
  );
  expect(status()).toHaveTextContent("Checking");
  await tick();
  expect(status()).toHaveTextContent("Connected");
  expect(screen.queryByRole("button", { name: "Retry connection" })).toBeNull();
  await tick(59999);
  expect(fetcher).toHaveBeenCalledTimes(3);
  await tick(1);
  expect(fetcher.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual([
    "/api/v1",
    "/health/live",
    "/health/ready",
    "/health/ready",
  ]);
  view.unmount();
  await tick(60000);
  expect(fetcher).toHaveBeenCalledTimes(4);
});

test("a valid 503 backs off and recovers on a readiness-only retry", async () => {
  const fetcher = start()
    .mockResolvedValueOnce(Response.json(unavailable, { status: 503 }))
    .mockResolvedValueOnce(Response.json(unavailable, { status: 503 }))
    .mockResolvedValueOnce(Response.json(ready));
  render(<ConnectionStatus />);
  await tick();
  expect(status()).toHaveTextContent("Unavailable");
  expect(document.body).not.toHaveTextContent(/postgres|redis/i);
  await tick(5000);
  expect(fetcher).toHaveBeenCalledTimes(4);
  await tick(9999);
  expect(fetcher).toHaveBeenCalledTimes(4);
  await tick(1);
  expect(status()).toHaveTextContent("Connected");
  expect(fetcher).toHaveBeenCalledTimes(5);
});

test("manual retry replaces the pending timer and navigation preserves the connection", async () => {
  const fetcher = jest.mocked(window.fetch).mockRejectedValueOnce(new Error("synthetic-private"));
  start().mockResolvedValueOnce(Response.json(ready));
  const { router } = renderRoute();
  await tick();
  expect(status()).toHaveTextContent("Offline");
  fireEvent.click(screen.getByRole("button", { name: "Retry connection" }));
  expect(status()).toHaveTextContent("Checking");
  await tick();
  expect(status()).toHaveTextContent("Connected");
  await act(async () => {
    await router.navigate("/projects");
    await router.navigate("/dashboard");
  });
  await tick(5000);
  expect(status()).toHaveTextContent("Connected");
  expect(fetcher).toHaveBeenCalledTimes(4);
});

test("timeout stays safe and unmount cancels an in-flight retry", async () => {
  const fetcher = jest.mocked(window.fetch).mockImplementation(pendingRequest);
  const view = render(<ConnectionStatus />);
  await tick();
  await tick(5000);
  expect(status()).toHaveTextContent("Timed out");
  fireEvent.click(screen.getByRole("button", { name: "Retry connection" }));
  fireEvent(document, new Event("visibilitychange"));
  expect(fetcher).toHaveBeenCalledTimes(2);
  view.unmount();
  expect(fetcher.mock.calls[1]?.[1]?.signal?.aborted).toBe(true);
  await tick(60000);
  expect(fetcher).toHaveBeenCalledTimes(2);
});

test("hidden tabs pause checks and late responses cannot replace a newer result", async () => {
  const hidden = jest.spyOn(document, "hidden", "get").mockReturnValue(false);
  let finish!: (response: Response) => void;
  const fetcher = start()
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    )
    .mockResolvedValueOnce(Response.json(ready));
  render(<ConnectionStatus />);
  await tick();
  hidden.mockReturnValue(true);
  fireEvent(document, new Event("visibilitychange"));
  expect(fetcher.mock.calls[2]?.[1]?.signal?.aborted).toBe(true);
  await tick(120000);
  expect(fetcher).toHaveBeenCalledTimes(3);
  hidden.mockReturnValue(false);
  fireEvent(document, new Event("visibilitychange"));
  await tick();
  expect(status()).toHaveTextContent("Connected");
  finish(Response.json(unavailable, { status: 503 }));
  await tick();
  expect(status()).toHaveTextContent("Connected");
  expect(fetcher).toHaveBeenCalledTimes(4);
});

test("incompatible contracts and non-JSON responses offer a safe retry", async () => {
  jest
    .mocked(window.fetch)
    .mockResolvedValueOnce(Response.json(live))
    .mockResolvedValueOnce(new Response("synthetic-private"))
    .mockResolvedValueOnce(new Response(null, { status: 500 }));
  render(<ConnectionStatus />);
  await tick();
  expect(status()).toHaveTextContent("Invalid reply");
  await tick(5000);
  expect(status()).toHaveTextContent("Invalid reply");
  await tick(10000);
  expect(status()).toHaveTextContent("Service error");
  expect(document.body).not.toHaveTextContent("synthetic-private");
});

test("a failed liveness check stops readiness and retries back off to one minute", async () => {
  const fetcher = jest
    .mocked(window.fetch)
    .mockResolvedValueOnce(Response.json(identity))
    .mockRejectedValue(new Error("synthetic-private"));
  render(<ConnectionStatus />);
  await tick();
  expect(status()).toHaveTextContent("Offline");
  expect(fetcher).toHaveBeenCalledTimes(2);
  for (const wait of [5000, 10000, 20000, 40000, 60000, 60000]) {
    const before = fetcher.mock.calls.length;
    await tick(wait - 1);
    expect(fetcher).toHaveBeenCalledTimes(before);
    await tick(1);
    expect(fetcher).toHaveBeenCalledTimes(before + 1);
  }
});
