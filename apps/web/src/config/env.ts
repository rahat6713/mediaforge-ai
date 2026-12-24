const fallbackApiBaseUrl = "http://127.0.0.1:3000";

function validateApiBaseUrl(value: unknown): string {
  if (typeof value !== "string" || value.trim() === "") {
    return fallbackApiBaseUrl;
  }

  try {
    const url = new URL(value);
    if (
      (url.protocol !== "http:" && url.protocol !== "https:") ||
      url.username !== "" ||
      url.password !== "" ||
      url.search !== "" ||
      url.hash !== ""
    ) {
      return fallbackApiBaseUrl;
    }
    return url.toString().replace(/\/$/, "");
  } catch {
    return fallbackApiBaseUrl;
  }
}

export const env = {
  apiBaseUrl: validateApiBaseUrl(import.meta.env.VITE_API_BASE_URL),
} as const;
