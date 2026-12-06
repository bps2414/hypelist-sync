import { readFile, writeFile } from "node:fs/promises";
import { defineConfig } from "tsdown";

/**
 * Strips Zod v4's `new Function` JIT fallback from the browser extension bundle so Firefox AMO
 * (`web-ext lint`) reports 0 DANGEROUS_EVAL warnings and auto-signs without manual review delays.
 * Safe because `content.ts` sets `z.config({ jitless: true })`.
 */
const stripZodEvalPlugin = {
  name: "strip-zod-eval",
  transform(code: string, id: string) {
    const norm = id.replace(/\\/g, "/");
    if (norm.endsWith("/zod/v4/core/util.js")) {
      return code.replace(
        /try\s*\{\s*const F = Function;\s*new F\(""\);\s*return true;\s*\}/,
        "try { return false; }",
      );
    }
    if (norm.endsWith("/zod/v4/core/doc.js")) {
      return code.replace(
        /compile\(\)\s*\{[\s\S]*?\n\s*\}/,
        'compile() { throw new Error("Zod JIT disabled in browser extension (jitless mode)."); }',
      );
    }
    return null;
  },
};

export default defineConfig([
  {
    // Offline CLI (spec validation, lint, init).
    entry: { cli: "src/cli/index.ts" },
    format: "esm",
    platform: "node",
    target: "node22",
    outDir: "dist",
    clean: false,
  },
  {
    // Browser extension: one content script that runs in the hypelist.com page.
    entry: { content: "src/extension/content.ts" },
    format: "iife",
    platform: "browser",
    target: ["firefox142", "chrome120"],
    outDir: "dist/extension",
    outputOptions: { entryFileNames: "[name].js" },
    deps: { alwaysBundle: [/.*/] },
    plugins: [stripZodEvalPlugin],
    minify: false,
    clean: true,
    async onSuccess() {
      const pkg = JSON.parse(await readFile("package.json", "utf8")) as { version: string };
      const manifest = JSON.parse(await readFile("extension/manifest.json", "utf8"));
      manifest.version = pkg.version;
      await writeFile("dist/extension/manifest.json", `${JSON.stringify(manifest, null, 2)}\n`);
    },
  },
]);
