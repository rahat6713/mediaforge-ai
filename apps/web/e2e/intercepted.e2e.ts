import { expect } from "@playwright/test";
import { test } from "./fixture.js";

test("intercepted outage keeps mobile creation local and retry restores the connection", async ({
  page,
  services,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const identity = services.api + "/api/v1";
  await page.route(identity, (route) => route.abort("connectionrefused"));
  await page.goto(services.web);
  const status = page.getByRole("status", { name: "Service connection" });
  await expect(status).toHaveText("Offline");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  const prompt = page.getByRole("textbox", { name: "Creation prompt" });
  const generate = page.getByRole("button", { name: "Generate" });
  await expect(generate).toBeDisabled();
  await prompt.fill("A local example");
  await expect(page.getByRole("combobox", { name: "AI model preset" })).toHaveValue(
    "MediaForge Local",
  );
  const picker = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Attach a local media file" }).click();
  const chooser = await picker;
  await chooser.setFiles({
    name: "local.webp",
    mimeType: "image/webp",
    buffer: Buffer.alloc(2048),
  });
  await expect(page.getByText("local.webp · 2 KB")).toBeVisible();
  await page.getByRole("button", { name: "Remove selected file" }).click();
  await expect(page.getByText(/Selected file removed/)).toBeVisible();
  await generate.click();
  await expect(page.getByText("Generation services are not connected yet.")).toBeVisible();
  await page.unroute(identity);
  await page.getByRole("button", { name: "Retry connection" }).click();
  await expect(status).toHaveText("Connected");
  await expect(prompt).toHaveValue("A local example");
  await generate.click();
  await expect(page.getByText("Generation services are not connected yet.")).toBeVisible();
});

test("intercepted malformed readiness is rejected without rendering the body", async ({
  page,
  services,
}) => {
  await page.route(services.api + "/health/ready", (route) =>
    route.fulfill({
      contentType: "application/json",
      body: '{"synthetic-private":',
      headers: { "access-control-allow-origin": services.web },
    }),
  );
  await page.goto(services.web);
  await expect(page.getByRole("status", { name: "Service connection" })).toHaveText(
    "Invalid reply",
  );
  await expect(page.getByRole("banner")).not.toContainText("synthetic-private");
});

test("intercepted stalled liveness is aborted at the client deadline", async ({
  page,
  services,
}) => {
  const live = services.api + "/health/live";
  // Leave the request pending until the real browser AbortController cancels it.
  await page.route(live, () => {});
  const aborted = page.waitForEvent("requestfailed", (request) => request.url() === live);
  await page.goto(services.web);
  const status = page.getByRole("status", { name: "Service connection" });
  await expect(status).toHaveText("Checking…");
  await expect(status).toHaveText("Timed out");
  await aborted;
});
