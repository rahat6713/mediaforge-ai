// Loaded from each workspace so discovery and coverage stay inside its source tree.
export default {
  rootDir: globalThis.process.cwd(),
  testEnvironment: "node",
  testMatch: ["<rootDir>/test/**/*.spec.ts", "<rootDir>/test/**/*.spec.tsx"],
  extensionsToTreatAsEsm: [".ts", ".tsx"],
  transform: { "^.+\\.tsx?$": import.meta.dirname + "/testing/transform.cjs" },
  resolver: import.meta.dirname + "/testing/resolve.cjs",
  setupFilesAfterEnv: [import.meta.dirname + "/testing/setup.mjs"],
  injectGlobals: false,
  clearMocks: true,
  restoreMocks: true,
  testTimeout: 10000,
  coverageProvider: "v8",
  collectCoverageFrom: ["src/**/*.{ts,tsx,js,jsx}", "!src/**/*.d.ts"],
  coverageDirectory: "<rootDir>/coverage",
  coverageReporters: ["text-summary", "html", "lcovonly", "json-summary"],
};
