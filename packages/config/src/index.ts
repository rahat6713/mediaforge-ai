/** Both applications accept HTTP(S) URLs without credentials, queries or fragments. */
export function parseHttpBaseUrl(value: unknown): URL | undefined {
  if (typeof value !== "string" || value.trim() === "") return undefined;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return undefined;
  }

  if (
    (url.protocol !== "http:" && url.protocol !== "https:") ||
    url.username !== "" ||
    url.password !== "" ||
    url.search !== "" ||
    url.hash !== ""
  ) {
    return undefined;
  }

  return url;
}
