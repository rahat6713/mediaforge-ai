import { afterEach, beforeEach, jest } from "@jest/globals";

beforeEach(() => {
  jest.replaceProperty(globalThis.process, "env", { ...globalThis.process.env });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});
