import { writeFile } from "node:fs/promises";
import type { Command } from "commander";
import {
  fromApiListType,
  listUrl,
  SEARCHABLE_TYPES,
  type SearchableType,
} from "../../api/endpoints.ts";
import { createClient } from "../../context.ts";
import { exportList, findList, specToYaml } from "../../core/export.ts";
import { bold, dim } from "../format.ts";

export function registerListCommands(program: Command): void {
  program
    .command("lists")
    .description("Show your lists")
    .option("--json", "print JSON")
    .action(async (options: { json?: boolean }) => {
      const lists = await createClient().myLists();
      if (options.json) {
        const out = lists.map((l) => ({
          id: l.uid,
          title: l.title,
          type: fromApiListType(l.type),
          public: l.isPublic ?? false,
          items: l.itemsCount ?? null,
          url: listUrl(l.uid),
        }));
        return console.log(JSON.stringify(out, null, 2));
      }
      for (const l of lists) {
        const visibility = l.isPublic ? "public" : "private";
        console.log(
          `${bold(l.title)} ${dim(`${fromApiListType(l.type)} · ${l.itemsCount ?? "?"} items · ${visibility} · ${l.uid}`)}`,
        );
      }
    });

  program
    .command("search")
    .description("Search the Hypelist catalog")
    .argument("<query...>", "what to search for")
    .option("-t, --type <type>", `catalog: ${SEARCHABLE_TYPES.join(", ")}`)
    .option("-n, --limit <n>", "max results", "8")
    .option("--json", "print JSON")
    .action(async (query: string[], options: { type?: string; limit: string; json?: boolean }) => {
      if (options.type && !(SEARCHABLE_TYPES as readonly string[]).includes(options.type)) {
        throw new Error(`--type must be one of: ${SEARCHABLE_TYPES.join(", ")}`);
      }
      const hits = await createClient().search(query.join(" "), {
        ...(options.type ? { type: options.type as SearchableType } : {}),
        limit: Number(options.limit),
      });
      if (options.json) return console.log(JSON.stringify(hits, null, 2));
      for (const hit of hits) {
        console.log(
          `${bold(hit.title)} ${dim(`${hit.subtitle ?? ""} · ${hit.type} · id ${hit.similarityKey}`)}`,
        );
      }
    });

  program
    .command("export")
    .description("Write one of your lists as a spec file (catalog ids pinned)")
    .argument("<list>", "list title or id")
    .option("-o, --out <file>", "write to a file instead of stdout")
    .action(async (name: string, options: { out?: string }) => {
      const client = createClient();
      const yaml = specToYaml([await exportList(client, await findList(client, name))]);
      if (options.out) {
        await writeFile(options.out, yaml, "utf8");
        console.log(`Wrote ${options.out}`);
      } else {
        process.stdout.write(yaml);
      }
    });
}
