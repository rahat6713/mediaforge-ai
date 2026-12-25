import { expect, type Page } from "@playwright/test";
import {
  apiInfoResponseSchema,
  livenessResponseSchema,
  readinessResponseSchema,
  readinessUnavailableSchema,
} from "@mediaforge/contracts";
import { test } from "./fixture.js";

async function checkWidth(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
}

test("real API verifies identity, liveness, CORS and readiness across navigation", async ({
  page,
  services,
}) => {
  const urls: string[] = [];
  page.on("request", (request) => {
    if (request.url().startsWith(services.api)) urls.push(request.url());
  });
  const endpoints = [
    ["/api/v1", apiInfoResponseSchema],
    ["/health/live", livenessResponseSchema],
    ["/health/ready", readinessResponseSchema],
  ] as const;
  const responses = endpoints.map(([path, schema]) => ({
    pending: page.waitForResponse(services.api + path),
    schema,
  }));
  await page.goto(services.web);
  await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible();
  await expect(page.getByRole("status", { name: "Service connection" })).toHaveText("Connected");
  for (const { pending, schema } of responses) {
    const response = await pending;
    expect(response.status()).toBe(200);
    expect(response.request().resourceType()).toBe("fetch");
    expect(response.request().method()).toBe("GET");
    expect(await response.request().headerValue("origin")).toBe(services.web);
    expect(await response.headerValue("access-control-allow-origin")).toBe(services.web);
    expect(await response.headerValue("access-control-allow-credentials")).toBeNull();
    expect(await response.headerValue("x-request-id")).toBeTruthy();
    expect(schema.safeParse(await response.json()).success).toBe(true);
  }
  await checkWidth(page);
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await page.getByRole("button", { name: "Expand sidebar" }).click();
  await page.keyboard.press("Control+k");
  const search = page.getByRole("textbox", { name: "Search navigation destinations" });
  await expect(search).toBeFocused();
  await search.fill("Subt");
  await expect(page.getByRole("dialog").getByRole("link", { name: "Subtitles" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("link", { name: "Projects", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(services.web + "/dashboard");
  await page.goForward();
  await expect(page).toHaveURL(services.web + "/projects");
  expect(urls).toEqual(endpoints.map(([path]) => services.api + path));
});

test("real API returns a structured 503 and recovers without reloading", async ({
  page,
  services,
}) => {
  services.ready = false;
  const failure = page.waitForResponse(services.api + "/health/ready");
  await page.goto(services.web);
  const status = page.getByRole("status", { name: "Service connection" });
  await expect(status).toHaveText("Unavailable");
  const response = await failure;
  expect(response.status()).toBe(503);
  const { error } = readinessUnavailableSchema.parse(await response.json());
  expect(error.requestId).toBe(await response.headerValue("x-request-id"));
  await expect(page.getByRole("banner")).not.toContainText(/postgres|redis|SERVICE_NOT_READY/i);
  services.ready = true;
  const recovery = page.waitForResponse(services.api + "/health/ready");
  await page.getByRole("button", { name: "Retry connection" }).click();
  expect((await recovery).status()).toBe(200);
  await expect(status).toHaveText("Connected");
});

test("mobile drawer supports Escape and destination selection", async ({ page, services }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(services.web);
  await expect(page.getByRole("status", { name: "Service connection" })).toHaveText("Connected");
  await checkWidth(page);
  const open = page.getByRole("button", { name: "Open navigation" });
  await open.click();
  const drawer = page.getByRole("dialog", { name: "MediaForge navigation" });
  await expect(drawer).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await open.click();
  await drawer.getByRole("link", { name: "AI Studio" }).click();
  await expect(drawer).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "AI Studio" })).toBeVisible();
  await checkWidth(page);
});

test("local preview supports fullscreen and handles browser codec availability", async ({
  page,
  services,
}) => {
  await page.goto(services.web);
  const video = page.getByLabel(/Silent 10-second/);
  await expect(video).toHaveAttribute("preload", "none");
  await page.getByRole("button", { name: "Enter fullscreen" }).click();
  await expect(page.getByRole("button", { name: "Exit fullscreen" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Enter fullscreen" })).toBeVisible();
  await page.getByRole("button", { name: "Play Dubai skyline video" }).click();
  if (
    await video.evaluate((v: HTMLVideoElement) => v.canPlayType('video/mp4; codecs="avc1.42E01E"'))
  ) {
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
      .toBeGreaterThan(0);
    await page.getByRole("button", { name: "Pause Dubai video controls" }).click();
    await expect(video).toHaveJSProperty("paused", true);
    const seek = page.getByRole("slider", { name: "Seek Dubai skyline video" });
    await seek.press("End");
    await seek.press("ArrowLeft");
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
      .toBeGreaterThan(9);
    await page.getByRole("button", { name: "Play Dubai video controls" }).click();
    await expect(page.getByRole("button", { name: "Replay Dubai skyline video" })).toBeVisible();
    await page.getByRole("button", { name: "Replay Dubai skyline video" }).click();
    await expect(video).toHaveJSProperty("paused", false);
  } else {
    test.info().annotations.push({ type: "codec", description: "AVC unavailable" });
    await expect(
      page.getByRole("status").filter({ hasText: /playback could not start|poster image/i }),
    ).toBeVisible();
  }
});
