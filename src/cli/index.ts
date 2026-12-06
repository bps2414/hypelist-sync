#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { Command } from "commander";
import pkg from "../../package.json" with { type: "json" };
import { normalizeTitle } from "../core/resolve.ts";
import {
  listItems,
  normalizeListVisuals,
  parseSpecYaml,
  SAFE_BATCH_ITEMS_THRESHOLD,
  SAFE_BATCH_LISTS_THRESHOLD,
} from "../core/spec.ts";
import { getTemplateYaml, TEMPLATE_KEYS, type TemplateKey } from "../extension/i18n.ts";

/**
 * Offline helper. Hypelist blocks API calls that don't come from a browser,
 * so syncing happens in the browser extension; this validates, lints, and scaffolds spec files.
 */
const program = new Command()
  .name("hypelist-sync")
  .description("Validate, lint, and scaffold hypelist-sync spec files.")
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
        const vis = normalizeListVisuals(list);
        const badges = [
          list.public ? "public" : "private",
          vis.layout && vis.layout !== "list" ? `layout:${vis.layout}` : null,
          vis.description ? "desc" : null,
          vis.coverMode !== "none" ? `cover:${vis.coverMode}` : null,
          vis.bannerMode !== "none" ? `banner:${vis.bannerMode}` : null,
        ]
          .filter(Boolean)
          .join(", ");
        console.log(
          `  ${list.title} (${list.type}) [${badges}]: ${listItems(list).length} items, ${categories} categories`,
        );
      }
    }
  });

program
  .command("lint")
  .description("Check spec files for anti-ban batch risks, missing visuals, and duplicate titles")
  .argument("<files...>", "spec files (YAML or JSON)")
  .action(async (files: string[]) => {
    let totalWarnings = 0;
    for (const file of files) {
      const spec = parseSpecYaml(await readFile(file, "utf8"));
      const warnings: string[] = [];
      const totalItems = spec.lists.reduce((s, l) => s + listItems(l).length, 0);

      if (totalItems > SAFE_BATCH_ITEMS_THRESHOLD) {
        warnings.push(
          `Large batch (${totalItems} items > ${SAFE_BATCH_ITEMS_THRESHOLD}): consider splitting or using Safe pacing mode.`,
        );
      }
      if (spec.lists.length > SAFE_BATCH_LISTS_THRESHOLD) {
        warnings.push(
          `Many lists in one run (${spec.lists.length} > ${SAFE_BATCH_LISTS_THRESHOLD}): consider syncing in smaller batches.`,
        );
      }

      for (const list of spec.lists) {
        const vis = normalizeListVisuals(list);
        if (list.public) {
          warnings.push(`"${list.title}": marked public: true.`);
        }
        if (!vis.description) {
          warnings.push(`"${list.title}": missing description.`);
        }
        if (vis.coverMode === "none" && !vis.color && !vis.emoji) {
          warnings.push(`"${list.title}": no cover/color/emoji configured (try cover: auto).`);
        }

        const seen = new Set<string>();
        for (const item of listItems(list)) {
          const key = normalizeTitle(item.title);
          if (seen.has(key)) {
            warnings.push(`"${list.title}": duplicate item "${item.title}".`);
          }
          seen.add(key);
        }
      }

      if (warnings.length === 0) {
        console.log(`${file}: clean (0 warnings)`);
      } else {
        totalWarnings += warnings.length;
        console.log(`${file}: ${warnings.length} warning(s)`);
        for (const w of warnings) console.log(`  - ${w}`);
      }
    }
    if (totalWarnings > 0) process.exitCode = 0;
  });

program
  .command("init")
  .description(`Print a starter YAML template (${TEMPLATE_KEYS.join(", ")})`)
  .argument("[template]", "template name", "movies")
  .option("-l, --lang <locale>", "language (pt, en, es)", "en")
  .action((template: string, opts: { lang: string }) => {
    const key = (TEMPLATE_KEYS as readonly string[]).includes(template)
      ? (template as TemplateKey)
      : "movies";
    const loc = opts.lang === "pt" || opts.lang === "es" ? opts.lang : "en";
    console.log("# yaml-language-server: $schema=./schema/hypelist-sync.schema.json");
    process.stdout.write(getTemplateYaml(key, loc));
  });

program.parseAsync().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
