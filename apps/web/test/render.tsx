import { afterAll, afterEach } from "@jest/globals";
import { render } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { router } from "../src/app/router";

const routers = new Set<typeof router>();
afterEach(() => {
  for (const instance of routers) instance.dispose();
  routers.clear();
});
afterAll(() => router.dispose());

export function renderRoute(path = "/dashboard") {
  const instance = createMemoryRouter(router.routes, { initialEntries: [path] });
  routers.add(instance);
  const user = userEvent.setup();
  const view = render(<RouterProvider router={instance} />);
  return { ...view, user, router: instance };
}
