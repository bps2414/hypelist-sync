import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";
import pkg from "../../package.json" with { type: "json" };
import type { HypelistClient } from "../api/client.ts";
import { fromApiListType, listUrl, SEARCHABLE_TYPES } from "../api/endpoints.ts";
import { createClient } from "../context.ts";
import { applyPlan } from "../core/apply.ts";
import { exportList, findList } from "../core/export.ts";
import { buildPlan, summarizePlan } from "../core/plan.ts";
import { listSpecSchema, parseSpec } from "../core/spec.ts";

const INSTRUCTIONS = `Manage the user's Hypelist lists (an unofficial integration).
Typical flow when the user hands you a messy pile of things to list:
1. Call list_my_lists to see what already exists, and reuse those lists when they fit.
2. Organize the items into lists (and categories inside a list) and call sync_lists with dry_run=true.
3. Show the user the plan. For "uncertain" or "not_found" matches, pick an alternative by setting the item's
   match to its id, or match "none" for free text, and dry-run again if needed.
4. Only after the user confirms, call sync_lists with dry_run=false. It is idempotent: items already on a
   list are skipped. New lists are private unless public=true.`;

const json = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
});

export function createServer(getClient: () => HypelistClient): McpServer {
  const server = new McpServer(
    { name: "hypelist-sync", version: pkg.version },
    { capabilities: { tools: {} }, instructions: INSTRUCTIONS },
  );

  server.registerTool(
    "whoami",
    { description: "Show the connected Hypelist account.", inputSchema: z.object({}) },
    async () => {
      const me = await getClient().me();
      return json({ username: me.username ?? null, displayName: me.display_name ?? null });
    },
  );

  server.registerTool(
    "list_my_lists",
    {
      description: "List the user's Hypelist lists with type, item count and id.",
      inputSchema: z.object({}),
    },
    async () => {
      const lists = await getClient().myLists();
      return json(
        lists.map((l) => ({
          id: l.uid,
          title: l.title,
          type: fromApiListType(l.type),
          public: l.isPublic ?? false,
          items: l.itemsCount ?? null,
          url: listUrl(l.uid),
        })),
      );
    },
  );

  server.registerTool(
    "get_list",
    {
      description:
        "Get one of the user's lists in spec form (categories and items, with catalog ids).",
      inputSchema: z.object({ list: z.string().describe("List title or id") }),
    },
    async ({ list }) => {
      const client = getClient();
      return json(await exportList(client, await findList(client, list)));
    },
  );

  server.registerTool(
    "search_catalog",
    {
      description:
        "Search Hypelist's catalog (movies, tv, books, music, games, places). Returns ids usable as `match`.",
      inputSchema: z.object({
        query: z.string().min(1),
        type: z.enum(SEARCHABLE_TYPES).optional().describe("Restrict to one catalog"),
        limit: z.number().int().min(1).max(20).optional(),
      }),
    },
    async ({ query, type, limit }) => {
      const hits = await getClient().search(query, {
        ...(type ? { type } : {}),
        limit: limit ?? 8,
      });
      return json(
        hits.map((h) => ({
          id: h.similarityKey,
          title: h.title,
          subtitle: h.subtitle ?? null,
          type: h.type,
        })),
      );
    },
  );

  server.registerTool(
    "sync_lists",
    {
      description:
        "Create or update lists so they contain the given items. dry_run=true (default) only returns the plan.",
      inputSchema: z.object({
        lists: z.array(listSpecSchema).min(1),
        dry_run: z.boolean().default(true),
      }),
    },
    async ({ lists, dry_run }) => {
      const client = getClient();
      const plan = await buildPlan(client, parseSpec({ lists }));
      if (dry_run) return json({ dryRun: true, plan: summarizePlan(plan) });
      return json({ dryRun: false, results: await applyPlan(client, plan) });
    },
  );

  return server;
}

export function serveMcp(): void {
  let client: HypelistClient | undefined;
  const getClient = () => (client ??= createClient());
  serveStdio(() => createServer(getClient));
}
