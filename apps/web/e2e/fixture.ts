import { once } from "node:events";
import { createServer, type Server } from "node:http";
import { resolve } from "node:path";
import { test as base } from "@playwright/test";
import { createServer as createViteServer } from "vite";
import { createApp } from "../../api/src/app.js";
import { loadEnv } from "../../api/src/config/env.js";

interface Services {
  web: string;
  api: string;
  ready: boolean;
}

async function listen(server: Server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Expected a loopback TCP listener");
  return `http://127.0.0.1:${address.port}`;
}

// One pair of ephemeral listeners per worker. Only the test process can change readiness.
export const test = base.extend<object, { services: Services }>({
  services: [
    async ({}, provide) => {
      const web = createServer();
      const api = createServer();
      try {
        const services = { web: await listen(web), api: await listen(api), ready: true };
        api.on(
          "request",
          createApp({
            config: loadEnv({ NODE_ENV: "test", LOG_LEVEL: "silent", CORS_ORIGINS: services.web }),
            readiness: async () => ({ postgres: services.ready ? "up" : "down", redis: "up" }),
          }),
        );
        const vite = await createViteServer({
          root: resolve(import.meta.dirname, ".."),
          envDir: false,
          envPrefix: [],
          define: { "import.meta.env.VITE_API_BASE_URL": JSON.stringify(services.api) },
          cacheDir: "node_modules/.vite-e2e",
          server: { middlewareMode: true, hmr: false, watch: null },
        });
        try {
          web.on("request", vite.middlewares);
          await provide(services);
        } finally {
          await vite.close();
        }
      } finally {
        await Promise.all(
          [web, api]
            .filter((server) => server.listening)
            .map((server) => server[Symbol.asyncDispose]()),
        );
      }
    },
    { scope: "worker", timeout: 30000 },
  ],
});

test.beforeEach(({ services }) => {
  services.ready = true;
});
