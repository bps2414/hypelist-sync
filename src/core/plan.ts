import type { HypelistClient } from "../api/client.ts";
import { fromApiListType, type ListType } from "../api/endpoints.ts";
import type { Item } from "../api/schemas.ts";
import { normalizeTitle, type Resolution, resolveItem } from "./resolve.ts";
import { listItems, type NormalizedItem, type Spec } from "./spec.ts";

export interface PlannedItem {
  item: NormalizedItem;
  resolution: Resolution;
  /** "exists": already on the list (or repeated in the spec), so it is skipped. */
  action: "add" | "exists";
}

export interface PlannedList {
  title: string;
  type: ListType;
  isPublic: boolean;
  action: "create" | "update";
  /** Set when the list already exists on the account. */
  listId?: string;
  /** Category title (as on the account, or as written in the spec) -> existing id, if any. */
  categories: Map<string, string | undefined>;
  items: PlannedItem[];
  /** Keys used to skip duplicates: catalog ids and normalized titles already on the list. */
  existingKeys: Set<string>;
}

export interface Plan {
  lists: PlannedList[];
}

export type ProgressFn = (message: string) => void;

export function itemKeys(entry: { title: string; similarityKey?: string | null }): string[] {
  const keys = [`title:${normalizeTitle(entry.title)}`];
  if (entry.similarityKey) keys.push(`id:${entry.similarityKey}`);
  return keys;
}

/** Reads the account and resolves every item, without writing anything. */
export async function buildPlan(
  client: HypelistClient,
  spec: Spec,
  onProgress?: ProgressFn,
): Promise<Plan> {
  const myLists = await client.myLists();
  const lists: PlannedList[] = [];

  for (const listSpec of spec.lists) {
    const existing = myLists.find(
      (list) =>
        normalizeTitle(list.title) === normalizeTitle(listSpec.title) &&
        fromApiListType(list.type) === listSpec.type,
    );
    const existingItems: Item[] = existing ? await client.items(existing.uid) : [];
    const existingCategories = existing ? await client.categories(existing.uid) : [];

    const categories = new Map<string, string | undefined>();
    for (const name of Object.keys(listSpec.categories ?? {})) {
      const found = existingCategories.find(
        (c) => normalizeTitle(c.title) === normalizeTitle(name),
      );
      categories.set(found?.title ?? name, found?.id);
    }

    const existingKeys = new Set(existingItems.flatMap((item) => itemKeys(item)));
    const seen = new Set(existingKeys);
    const items: PlannedItem[] = [];
    for (const item of listItems(listSpec)) {
      onProgress?.(`${listSpec.title}: ${item.title}`);
      const canonicalCategory = item.category
        ? [...categories.keys()].find(
            (c) => normalizeTitle(c) === normalizeTitle(item.category as string),
          )
        : undefined;
      const normalized = canonicalCategory ? { ...item, category: canonicalCategory } : item;
      const resolution = await resolveItem(client, normalized, listSpec.type);
      const keys =
        resolution.kind === "matched"
          ? itemKeys({ title: resolution.hit.title, similarityKey: resolution.hit.similarityKey })
          : itemKeys(normalized);
      const duplicate = keys.some((key) => seen.has(key));
      for (const key of keys) seen.add(key);
      items.push({ item: normalized, resolution, action: duplicate ? "exists" : "add" });
    }

    lists.push({
      title: existing?.title ?? listSpec.title,
      type: listSpec.type,
      isPublic: listSpec.public,
      action: existing ? "update" : "create",
      ...(existing ? { listId: existing.uid } : {}),
      categories,
      items,
      existingKeys,
    });
  }
  return { lists };
}

/** JSON-friendly view of a plan, shared by `plan --json` and the MCP server. */
export function summarizePlan(plan: Plan) {
  return plan.lists.map((list) => ({
    title: list.title,
    type: list.type,
    action: list.action,
    listId: list.listId ?? null,
    newCategories: [...list.categories].filter(([, id]) => !id).map(([title]) => title),
    items: list.items.map(({ item, resolution, action }) => ({
      title: item.title,
      category: item.category ?? null,
      action,
      match:
        resolution.kind === "matched"
          ? {
              status: resolution.confident ? "matched" : "uncertain",
              title: resolution.hit.title,
              subtitle: resolution.hit.subtitle ?? null,
              id: resolution.hit.similarityKey,
            }
          : { status: resolution.kind },
      alternatives:
        resolution.kind === "free" || (resolution.kind === "matched" && resolution.confident)
          ? []
          : resolution.candidates.slice(0, 5).map((hit) => ({
              title: hit.title,
              subtitle: hit.subtitle ?? null,
              id: hit.similarityKey,
            })),
    })),
  }));
}
