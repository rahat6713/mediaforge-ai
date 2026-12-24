import { parseHttpBaseUrl } from "@mediaforge/config";

export function loadPublicConfig(apiBaseUrl: unknown) {
  const url = parseHttpBaseUrl(apiBaseUrl);
  return {
    apiBaseUrl: url ? url.toString().replace(/\/$/, "") : "http://127.0.0.1:3000",
  } as const;
}
