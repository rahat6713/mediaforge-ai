const { transformSync } = require("esbuild");

module.exports = {
  process(source, filename, { supportsStaticESM }) {
    const { code, map } = transformSync(source, {
      sourcefile: filename,
      loader: filename.endsWith(".tsx") ? "tsx" : "ts",
      format: supportsStaticESM ? "esm" : "cjs",
      target: "es2023",
      jsx: "automatic",
      sourcemap: "both",
      // Vite's real environment substitution is covered separately by the Node bundle test.
      define: { "import.meta.env.VITE_API_BASE_URL": "undefined" },
    });
    return { code, map };
  },
};
