import { expect, jest, test } from "@jest/globals";
import { createLogger } from "../src/utils/logger.js";

test("Pino redacts credentials, request URLs and bodies but preserves safe diagnostics", () => {
  const output = jest.spyOn(process.stdout, "write").mockReturnValue(true);
  const logger = createLogger({ NODE_ENV: "test", LOG_LEVEL: "info" });
  const value = "synthetic-private";
  logger.info(
    {
      req: {
        url: value,
        originalUrl: value,
        query: value,
        headers: { authorization: value, cookie: value },
      },
      request: { body: value },
      response: { body: value },
      adapter: { secret: value, token: value, password: value },
      requestId: "safe-id",
    },
    "safe event",
  );
  const line = String(output.mock.calls[0]?.[0]);
  expect(line).not.toContain(value);
  expect(JSON.parse(line)).toMatchObject({
    requestId: "safe-id",
    service: "mediaforge-api",
    environment: "test",
    adapter: { password: "[REDACTED]" },
    msg: "safe event",
  });
});
