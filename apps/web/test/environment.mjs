import { TestEnvironment } from "jest-environment-jsdom";

export default class RouterEnvironment extends TestEnvironment {
  async setup() {
    await super.setup();
    // React Router needs the Fetch data types. Keep network access out of the DOM.
    const { TextEncoder, TextDecoder, Request, Response, Headers, AbortController, AbortSignal } =
      globalThis;
    Object.assign(this.global, {
      TextEncoder,
      TextDecoder,
      Request,
      Response,
      Headers,
      AbortController,
      AbortSignal,
    });
  }
}
