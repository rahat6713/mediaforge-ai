import type { LivenessResponse, ReadinessChecks, ReadinessResponse } from "@mediaforge/contracts";
import { Router } from "express";
import { AppError } from "../errors/app-error.js";
import { unavailable } from "../health/service.js";

export function healthRouter(readiness: () => Promise<ReadinessChecks> = async () => unavailable) {
  const router = Router();

  router.get("/live", (_request, response) => {
    response
      .set("Cache-Control", "no-store")
      .status(200)
      .json({
        success: true,
        data: { status: "live" },
      } satisfies LivenessResponse);
  });

  router.get("/ready", async (_request, response) => {
    response.set("Cache-Control", "no-store");
    const { postgres, redis } = await readiness();
    if (postgres !== "up" || redis !== "up") {
      throw new AppError("Required dependencies are unavailable", {
        statusCode: 503,
        code: "SERVICE_NOT_READY",
        retryable: true,
        details: { postgres, redis },
      });
    }
    response.status(200).json({
      success: true,
      data: { status: "ready", checks: { postgres, redis } },
    } satisfies ReadinessResponse);
  });
  return router;
}
