import type { HypelistClient } from "../api/client.ts";
import { LIST_TYPES, listUrl } from "../api/endpoints.ts";
import type { SearchHit } from "../api/schemas.ts";
import { buildItemPayload } from "./payload.ts";
import {
  itemKeys,
  type Plan,
  type PlannedItem,
  type PlannedList,
  type ProgressFn,
} from "./plan.ts";
import { normalizeTitle } from "./resolve.ts";

export type Decision = { use: SearchHit } | { free: true } | { skip: true };

/** Called for uncertain or missing matches. The default takes the best guess. */
export type DecideFn = (planned: PlannedItem, list: PlannedList) => Promise<Decision>;

export const bestGuess: DecideFn = async ({ resolution }) => {
  if (resolution.kind === "matched") return { use: resolution.hit };
  return { free: true };
};

export interface ApplyResult {
  title: string;
  listId: string;
  url: string;
  created: boolean;
  added: string[];
  skipped: string[];
  failed: { title: string; error: string }[];
}

export async function applyPlan(
  client: HypelistClient,
  plan: Plan,
  options: { decide?: DecideFn; onProgress?: ProgressFn } = {},
): Promise<ApplyResult[]> {
  const decide = options.decide ?? bestGuess;
  const results: ApplyResult[] = [];

  for (const list of plan.lists) {
    const result: ApplyResult = {
      title: list.title,
      listId: "",
      url: "",
      created: false,
      added: [],
      skipped: [],
      failed: [],
    };
    let listId = list.listId;
    if (!listId) {
      options.onProgress?.(`Creating list "${list.title}"`);
      listId = (
        await client.createList({
          title: list.title,
          type: LIST_TYPES[list.type],
          isPublic: list.isPublic,
        })
      ).id;
      result.created = true;
    }
    result.listId = listId;
    result.url = listUrl(listId);

    const categoryIds = await ensureCategories(client, listId, list.categories);
    const seen = new Set(list.existingKeys);

    for (const planned of list.items) {
      const { item, resolution } = planned;
      if (planned.action === "exists") {
        result.skipped.push(item.title);
        continue;
      }
      const decision =
        resolution.kind === "matched" && resolution.confident
          ? { use: resolution.hit }
          : resolution.kind === "free"
            ? ({ free: true } as const)
            : await decide(planned, list);
      if ("skip" in decision) {
        result.skipped.push(item.title);
        continue;
      }
      const hit = "use" in decision ? decision.use : undefined;
      const keys = itemKeys(hit ? { title: hit.title, similarityKey: hit.similarityKey } : item);
      if (keys.some((key) => seen.has(key))) {
        result.skipped.push(item.title);
        continue;
      }
      const categoryId = item.category ? categoryIds.get(normalizeTitle(item.category)) : undefined;
      try {
        options.onProgress?.(`${list.title}: adding ${hit?.title ?? item.title}`);
        await client.addItem(listId, buildItemPayload(item, hit, list.type, categoryId));
        for (const key of keys) seen.add(key);
        result.added.push(hit?.title ?? item.title);
      } catch (error) {
        result.failed.push({ title: item.title, error: (error as Error).message });
      }
    }
    results.push(result);
  }
  return results;
}

/** Creates the missing categories and returns normalized title -> id for all of them. */
async function ensureCategories(
  client: HypelistClient,
  listId: string,
  wanted: Map<string, string | undefined>,
): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  const missing: string[] = [];
  for (const [title, id] of wanted) {
    if (id) ids.set(normalizeTitle(title), id);
    else missing.push(title);
  }
  if (missing.length === 0) return ids;
  await client.createCategories(listId, missing);
  for (const category of await client.categories(listId)) {
    const key = normalizeTitle(category.title);
    if (!ids.has(key)) ids.set(key, category.id);
  }
  return ids;
}
