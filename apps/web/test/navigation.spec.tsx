import { expect, jest, test } from "@jest/globals";
import { render, screen, within } from "@testing-library/react";
import { App } from "../src/app/App";
import { router } from "../src/app/router";
import { navigationGroups } from "../src/config/navigation";
import { env } from "../src/config/env";
import { renderRoute } from "./render";

function navigation() {
  return within(screen.getByRole("navigation", { name: "Primary navigation" }));
}

test("the root replaces history with the disconnected dashboard", async () => {
  const view = renderRoute("/");
  expect(await screen.findByRole("heading", { name: /Welcome back/ })).toBeInTheDocument();
  expect(view.router.state.location.pathname).toBe("/dashboard");
  expect(view.router.state.historyAction).toBe("REPLACE");
  expect(
    navigation().getByRole("link", { name: "Dashboard", current: "page" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "Creation prompt" })).toBeEmptyDOMElement();
  expect(env.apiBaseUrl).toBe("http://127.0.0.1:3000");
  expect(await screen.findByText("Offline")).toHaveAccessibleName("Service connection");
  expect(window.fetch).toHaveBeenCalledTimes(1);
  expect(window.fetch).toHaveBeenCalledWith(
    new URL("http://127.0.0.1:3000/api/v1"),
    expect.objectContaining({ method: "GET" }),
  );
});

test("every non-dashboard destination selects the corresponding planned workspace", async () => {
  const { user } = renderRoute();
  for (const { to, label } of navigationGroups.flatMap((group) => group.items)) {
    if (to === "/dashboard") continue;
    const link = navigation().getByRole("link", { name: label });
    expect(link).toHaveAttribute("href", to);
    await user.click(link);
    expect(link).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("heading", { level: 1, name: label })).toBeInTheDocument();
    expect(screen.getByText(/functionality is not connected/)).toBeInTheDocument();
  }
  await user.click(screen.getByRole("link", { name: "Return to dashboard" }));
  expect(screen.getByRole("heading", { name: /Welcome back/ })).toBeInTheDocument();
});

test("an unknown path offers a working route home", async () => {
  const { user } = renderRoute("/unknown");
  expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
  await user.click(screen.getByRole("link", { name: "Open dashboard" }));
  expect(screen.getByRole("heading", { name: /Welcome back/ })).toBeInTheDocument();
});

test("sidebar collapse persists and keyboard expansion restores labels", async () => {
  const first = renderRoute("/projects");
  await first.user.click(screen.getByRole("button", { name: "Collapse sidebar", expanded: true }));
  expect(
    navigation().getByRole("link", { name: "Projects", current: "page" }),
  ).toHaveAccessibleName("Projects");
  first.unmount();
  const { user } = renderRoute("/projects");
  const expand = screen.getByRole("button", { name: "Expand sidebar", expanded: false });
  expand.focus();
  await user.keyboard("{Enter}");
  expect(screen.getByRole("button", { name: "Collapse sidebar", expanded: true })).toHaveFocus();
  expect(navigation().getByText("Workspace")).toBeInTheDocument();
});

test("mobile navigation closes on Escape and destination selection", async () => {
  const { user } = renderRoute("/projects");
  const trigger = screen.getByRole("button", { name: "Open navigation" });
  await user.click(trigger);
  expect(screen.getByRole("button", { name: "Close navigation" })).toBeInTheDocument();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await user.click(trigger);
  const drawer = screen.getByRole("dialog", { name: "MediaForge navigation" });
  await user.click(within(drawer).getByRole("link", { name: "AI Studio" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "AI Studio" })).toBeInTheDocument();
});

test("keyboard search filters destinations, shows an empty result and dismisses with Escape", async () => {
  const { user } = renderRoute("/projects");
  await user.keyboard("{Control>}k{/Control}");
  const query = screen.getByRole("textbox", { name: "Search navigation destinations" });
  await user.type(query, "  SuBt ");
  const results = within(screen.getByRole("navigation", { name: "Search results" }));
  expect(results.getAllByRole("link")).toHaveLength(1);
  expect(results.getByRole("link", { name: "Subtitles" })).toHaveAttribute("href", "/subtitles");
  await user.type(query, "missing");
  expect(results.getByText("No destinations found.")).toBeInTheDocument();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Search navigation destinations" }));
  await user.clear(screen.getByRole("textbox"));
  await user.click(screen.getByRole("link", { name: "Audio" }));
  expect(screen.getByRole("heading", { name: "Audio" })).toBeInTheDocument();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("notification and profile menus expose the empty state and settings action", async () => {
  const { user } = renderRoute("/projects");
  await user.click(screen.getByRole("button", { name: "Notifications" }));
  expect(screen.getByRole("menu")).toHaveTextContent("You're all caught up.");
  await user.keyboard("{Escape}");
  await user.click(screen.getByRole("button", { name: "Open profile menu" }));
  expect(screen.getByRole("menuitem", { name: "Profile unavailable" })).toBeInTheDocument();
  await user.click(screen.getByRole("menuitem", { name: "Settings" }));
  expect(screen.getByRole("heading", { level: 1, name: "Settings" })).toBeInTheDocument();
});

test("the outer application boundary replaces a failed router with a safe refresh message", () => {
  const log = jest.spyOn(console, "error").mockImplementation(() => {});
  jest.spyOn(router, "subscribe").mockImplementation(() => {
    throw new Error("synthetic-private");
  });
  render(<App />);
  const alert = screen.getByRole("alert");
  expect(alert).toHaveTextContent("MediaForge AI is unavailable");
  expect(alert).toHaveTextContent("Refresh the page to try again.");
  expect(alert).not.toHaveTextContent("synthetic-private");
  expect(log).toHaveBeenCalledWith(
    "MediaForge application error",
    expect.objectContaining({ name: "Error" }),
  );
});
