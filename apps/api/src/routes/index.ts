import type { ApiInfoResponse } from "@mediaforge/contracts";
import { Router } from "express";

export const apiRouter = Router();

apiRouter.get("/", (_request, response) => {
  response.status(200).json({
    success: true,
    data: {
      service: "mediaforge-api",
      version: "v1",
    },
  } satisfies ApiInfoResponse);
});
