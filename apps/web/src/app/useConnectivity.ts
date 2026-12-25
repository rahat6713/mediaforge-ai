import { useEffect, useRef, useState } from "react";
import { env } from "../config/env";
import { createApiClient } from "../lib/api";

const api = createApiClient(env.apiBaseUrl);
const initialRetryMs = 5000;
const refreshMs = 60000;

type Connection = "checking" | "ready" | "unavailable" | "network" | "timeout" | "invalid" | "http";

export function useConnectivity() {
  const [state, setState] = useState<Connection>("checking");
  const retry = useRef<() => void>(() => {});

  useEffect(() => {
    let verified = false;
    let delay = initialRetryMs;
    let timer: ReturnType<typeof setTimeout>;
    let active: AbortController | undefined;
    let disposed = false;

    async function probe(signal: AbortSignal) {
      if (!verified) {
        const identity = await api.identity(signal);
        if (identity.kind !== "ok") return identity;
        const live = await api.liveness(signal);
        if (live.kind !== "ok") return live;
        verified = true;
      }
      return api.readiness(signal);
    }

    async function check(manual = false) {
      if (disposed || document.hidden || active) return;
      clearTimeout(timer);
      if (manual) setState("checking");
      const request = new AbortController();
      active = request;
      const { kind } = await probe(request.signal);
      if (request.signal.aborted) return;
      active = undefined;
      if (kind === "cancelled") return;

      const next = kind === "ok" ? "ready" : kind === "format" ? "invalid" : kind;
      setState(next);
      if (next === "network" || next === "invalid" || next === "http") verified = false;
      timer = setTimeout(() => void check(), next === "ready" ? refreshMs : delay);
      delay = next === "ready" ? initialRetryMs : Math.min(delay * 2, refreshMs);
    }

    function pause() {
      clearTimeout(timer);
      active?.abort();
      active = undefined;
    }

    function visibilityChanged() {
      if (document.hidden) pause();
      else void check();
    }

    retry.current = () => void check(true);
    document.addEventListener("visibilitychange", visibilityChanged);
    // Let StrictMode finish its setup/cleanup pass before issuing the first request.
    void Promise.resolve().then(() => check());
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", visibilityChanged);
      pause();
    };
  }, []);

  return { state, retry: () => retry.current() };
}
