import { parseHttpBaseUrl } from "@mediaforge/config";
import {
  apiInfoResponseSchema,
  errorResponseSchema,
  livenessResponseSchema,
  readinessResponseSchema,
  readinessUnavailableSchema,
  type ErrorMetadata,
} from "@mediaforge/contracts";

type FailureKind =
  "network" | "timeout" | "cancelled" | "http" | "unavailable" | "invalid" | "format";

type Failure = {
  kind: FailureKind;
  status?: number;
  requestId?: string;
  correlationId?: string | null;
};

type Result<T> = { kind: "ok"; value: T } | Failure;
type Endpoint = "api/v1" | "health/live" | "health/ready";

function failure(kind: FailureKind, response: Response, error?: ErrorMetadata): Failure {
  const result: Failure = { kind, status: response.status };
  const id = error?.requestId ?? response.headers.get("x-request-id");
  const safeId = /^[a-zA-Z0-9._-]{1,128}$/;
  if (id && safeId.test(id)) result.requestId = id;
  if (error && (error.correlationId === null || safeId.test(error.correlationId))) {
    result.correlationId = error.correlationId;
  }
  return result;
}

export function createApiClient(
  baseUrl: string,
  fetcher: typeof fetch = (...args) => fetch(...args),
) {
  const base = parseHttpBaseUrl(baseUrl);
  if (!base) throw new Error("Invalid API base URL");
  base.pathname = base.pathname.replace(/\/*$/, "/");

  async function get<T>(
    path: Endpoint,
    schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } },
    signal?: AbortSignal,
  ): Promise<Result<T>> {
    if (signal?.aborted) return { kind: "cancelled" };
    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal?.addEventListener("abort", cancel);
    const timer = setTimeout(cancel, 5000);
    try {
      const response = await fetcher(new URL(path, base), {
        method: "GET",
        credentials: "omit",
        redirect: "error",
        cache: "no-store",
        signal: controller.signal,
      });
      controller.signal.throwIfAborted();
      const readinessFailure = path === "health/ready" && response.status === 503;
      const unexpectedStatus = response.status !== 200 && !readinessFailure;
      const contentType = response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
      if (contentType !== "application/json") {
        controller.abort(); // Stop an unexpected body without buffering it.
        return failure(unexpectedStatus ? "http" : "format", response);
      }

      const text = await response.text();
      controller.signal.throwIfAborted();
      let body: unknown;
      try {
        body = JSON.parse(text);
      } catch {
        return failure(unexpectedStatus ? "http" : "format", response);
      }

      if (unexpectedStatus) {
        const parsed = errorResponseSchema.safeParse(body);
        return failure("http", response, parsed.success ? parsed.data.error : undefined);
      }
      if (readinessFailure) {
        const parsed = readinessUnavailableSchema.safeParse(body);
        return parsed.success
          ? failure("unavailable", response, parsed.data.error)
          : failure("invalid", response);
      }
      const parsed = schema.safeParse(body);
      return parsed.success ? { kind: "ok", value: parsed.data } : failure("invalid", response);
    } catch {
      if (signal?.aborted) return { kind: "cancelled" };
      return { kind: controller.signal.aborted ? "timeout" : "network" };
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
    }
  }

  return {
    identity: (signal?: AbortSignal) => get("api/v1", apiInfoResponseSchema, signal),
    liveness: (signal?: AbortSignal) => get("health/live", livenessResponseSchema, signal),
    readiness: (signal?: AbortSignal) => get("health/ready", readinessResponseSchema, signal),
  };
}
