import base from "../../packages/tooling/jest.config.mjs";

export default {
  ...base,
  testEnvironment: "<rootDir>/test/environment.mjs",
  setupFilesAfterEnv: [...base.setupFilesAfterEnv, "<rootDir>/test/setup.ts"],
  moduleNameMapper: { "\\.(css|mp4|webp)$": "<rootDir>/test/asset.mjs" },
};
