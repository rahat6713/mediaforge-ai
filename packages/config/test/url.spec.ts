import { expect, test } from "@jest/globals";
import { parseHttpBaseUrl } from "../src/index.js";

test("canonicalizes absolute HTTP bases while retaining IPv6 ports and escaped path segments", () => {
  expect(parseHttpBaseUrl("  HTTPS://[::1]:8443/a%2Fb/  ")?.href).toBe("https://[::1]:8443/a%2Fb/");
  expect(parseHttpBaseUrl("http://EXAMPLE.org:80/a/../v1")?.href).toBe("http://example.org/v1");
});

test("rejects ambiguous bases without coercing objects or exposing credentials", () => {
  for (const value of [
    new URL("https://example.org"),
    " ",
    "//example.org",
    "data:text/plain,local",
    "https://user@example.org",
    "https://:test@example.org",
    "https://example.org/path?mode=test",
    "https://example.org/path#section",
  ])
    expect(parseHttpBaseUrl(value)).toBeUndefined();
});
