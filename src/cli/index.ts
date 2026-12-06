#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { Command } from "commander";
import pkg from "../../package.json" with { type: "json" };
import { listItems, parseSpecYaml } from "../core/spec.ts";

/**
 * Offline helper. Hypelist blocks API calls that don't come from a browser,
 * so syncing happens in the browser extension; this only checks spec files.
 */
const program = new Command()
  .name("hypelist-sync")
  .description("Check hypelist-sync spec files. Syncing itself runs in the browser extension.")
  .version(pkg.version);

program
  .command("validate")
  .description("Validate one or more spec files and summarize them")
  .argument("<files...>", "spec files (YAML or JSON)")
  .action(async (files: string[]) => {
    for (const file of files) {
      const spec = parseSpecYaml(await readFile(file, "utf8"));
      console.log(`${file}: ok`);
      for (const list of spec.lists) {
        const categories = Object.keys(list.categories ?? {}).length;
        console.log(
          `  ${list.title} (${list.type}): ${listItems(list).length} items, ${categories} categories`,
        );
      }
    }
  });

program.parseAsync().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
