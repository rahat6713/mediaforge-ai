export const identity = { success: true, data: { service: "mediaforge-api", version: "v1" } };
export const live = { success: true, data: { status: "live" } };
export const ready = {
  success: true,
  data: { status: "ready", checks: { postgres: "up", redis: "up" } },
};
export const unavailable = {
  error: {
    code: "SERVICE_NOT_READY",
    message: "Required dependencies are unavailable",
    details: { postgres: "up", redis: "down" },
    retryable: true,
    requestId: "request-1",
    correlationId: null,
  },
};

export function pendingRequest(_input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return new Promise((_, reject) => {
    init?.signal?.addEventListener("abort", () => reject(new Error("synthetic-private")));
  });
}
