import { Redis } from "ioredis";
import type { DependencyConfig } from "../config/dependencies.js";
import type { Dependency } from "./service.js";

export function createRedis({ password, ...options }: DependencyConfig["redis"]): Dependency {
  const client = new Redis({
    ...options,
    lazyConnect: true,
    enableReadyCheck: false,
    disableClientInfo: true,
    enableOfflineQueue: false,
    autoResendUnfulfilledCommands: false,
    maxRetriesPerRequest: 0,
    retryStrategy: () => null,
    disconnectTimeout: 250,
  });
  // Errors also reject the active command. Only log state changes in the service.
  client.on("error", () => {});
  let closed = false;
  let retryAfter = 0;
  let delay = 100;

  function disconnect() {
    if (client.status === "end") return Promise.resolve();
    const ended = new Promise<void>((resolve) => client.once("end", resolve));
    client.disconnect();
    return ended;
  }

  return {
    async check(signal) {
      if (closed || signal.aborted || Date.now() < retryAfter) return false;
      const abort = () => client.disconnect();
      signal.addEventListener("abort", abort, { once: true });
      try {
        if (client.status !== "ready") {
          await client.connect();
          // Require explicit AUTH acknowledgement even on a misconfigured server allowing anonymous PING.
          if ((await client.auth(password)) !== "OK") throw new Error("Authentication failed");
        }
        if ((await client.ping()) !== "PONG") throw new Error("Unexpected response");
        delay = 100;
        return true;
      } catch {
        // Only future probes retry. Drop any pending commands on a timed-out socket.
        retryAfter = Date.now() + delay;
        delay = Math.min(delay * 2, 2000);
        await disconnect();
        return false;
      } finally {
        signal.removeEventListener("abort", abort);
      }
    },
    close() {
      closed = true;
      return disconnect();
    },
  };
}
