import type { DependencyHealth, ReadinessChecks } from "@mediaforge/contracts";
import type { Logger } from "pino";

export interface Dependency {
  check(signal: AbortSignal): Promise<boolean>;
  close(): Promise<void>;
}

type Dependencies = Record<keyof ReadinessChecks, Dependency>;

export const unavailable: ReadinessChecks = { postgres: "down", redis: "down" };

function probe(name: keyof Dependencies, dependency: Dependency, timeout: number, logger: Logger) {
  let previous: DependencyHealth | undefined;
  let running = false;

  return async (): Promise<DependencyHealth> => {
    // A driver may still be unwinding after its deadline. Never queue behind it.
    if (running) return "down";
    running = true;
    const controller = new AbortController();
    const deadline = setTimeout(() => controller.abort(), timeout);
    const expired = new Promise<boolean>((resolve) => {
      controller.signal.addEventListener("abort", () => resolve(false), { once: true });
    });
    const work = Promise.resolve()
      .then(() => dependency.check(controller.signal))
      .catch(() => false)
      .finally(() => {
        running = false;
      });

    const state = (await Promise.race([work, expired])) ? "up" : "down";
    clearTimeout(deadline);
    if (state !== previous) {
      const fields = { dependency: name, state };
      if (state === "down") logger.warn(fields, "Dependency unavailable");
      else if (previous === "down") logger.info(fields, "Dependency recovered");
      previous = state;
    }
    return state;
  };
}

export function createHealthService(dependencies: Dependencies, timeout: number, logger: Logger) {
  const postgres = probe("postgres", dependencies.postgres, timeout, logger);
  const redis = probe("redis", dependencies.redis, timeout, logger);
  let stopping = false;
  let inFlight: Promise<ReadinessChecks> | undefined;
  let cleanup: Promise<void> | undefined;

  async function evaluate(): Promise<ReadinessChecks> {
    try {
      const [pgState, redisState] = await Promise.all([postgres(), redis()]);
      return stopping ? unavailable : { postgres: pgState, redis: redisState };
    } finally {
      inFlight = undefined;
    }
  }

  async function dispose() {
    let failed = false;
    await Promise.all(
      Object.entries(dependencies).map(async ([name, dependency]) => {
        try {
          await dependency.close();
        } catch {
          failed = true;
          logger.error({ dependency: name }, "Dependency cleanup failed");
        }
      }),
    );
    if (failed) throw new Error("Health cleanup failed");
  }

  return {
    readiness(): Promise<ReadinessChecks> {
      if (stopping) return Promise.resolve(unavailable);
      return (inFlight ??= evaluate());
    },
    stop() {
      stopping = true;
    },
    close() {
      stopping = true;
      return (cleanup ??= dispose());
    },
  };
}
