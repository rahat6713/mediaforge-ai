import { afterEach, beforeEach, jest } from "@jest/globals";
import "@testing-library/jest-dom/jest-globals";
import { cleanup } from "@testing-library/react";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
beforeEach(() => {
  window.fetch = jest.fn<typeof fetch>().mockRejectedValue(new Error("Unexpected request"));
  jest.spyOn(XMLHttpRequest.prototype, "send").mockImplementation(() => {
    throw new Error("Unexpected request");
  });
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  Reflect.deleteProperty(window, "fetch");
});
