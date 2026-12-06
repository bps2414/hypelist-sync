import { readFile, writeFile } from "node:fs/promises";
import { defineConfig } from "tsdown";

export default defineConfig([
  {
    // Offline CLI (spec validation).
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
    noExternal: [/.*/],
    minify: true,
    clean: true,
    async onSuccess() {
      const pkg = JSON.parse(await readFile("package.json", "utf8")) as { version: string };
      const manifest = JSON.parse(await readFile("extension/manifest.json", "utf8"));
      manifest.version = pkg.version;
      await writeFile("dist/extension/manifest.json", `${JSON.stringify(manifest, null, 2)}\n`);
    },
  },
]);
