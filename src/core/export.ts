import { stringify } from "yaml";
import type { HypelistClient } from "../api/client.ts";
import { fromApiListType } from "../api/endpoints.ts";
import type { Item, ListSummary } from "../api/schemas.ts";
import { normalizeTitle } from "./resolve.ts";
import type { ItemSpec, ListSpec } from "./spec.ts";

export async function findList(client: HypelistClient, idOrTitle: string): Promise<ListSummary> {
  const lists = await client.myLists();
  const wanted = normalizeTitle(idOrTitle);
  const found =
    lists.find((list) => list.uid === idOrTitle || list.slug === idOrTitle) ??
    lists.find((list) => normalizeTitle(list.title) === wanted);
  if (!found) throw new Error(`No list named "${idOrTitle}" on your account.`);
  return found;
}

function toItemSpec(item: Item): ItemSpec {
  const spec: Exclude<ItemSpec, string> = { title: item.title };
  if (item.similarityKey) spec.match = item.similarityKey;
  else spec.match = "none";
  if (item.notes) spec.note = item.notes;
  if (item.link) spec.link = item.link;
  if (typeof item.rate === "number") spec.rating = item.rate / 10;
  return spec;
}

/** Turns a list on the account back into spec form, pinning catalog ids so it round-trips. */
export async function exportList(client: HypelistClient, list: ListSummary): Promise<ListSpec> {
  const items = await client.items(list.uid);
  const categories: Record<string, ItemSpec[]> = {};
  const uncategorized: ItemSpec[] = [];
  for (const item of items) {
    if (!item.category) {
      uncategorized.push(toItemSpec(item));
      continue;
    }
    const bucket = categories[item.category.title] ?? [];
    bucket.push(toItemSpec(item));
    categories[item.category.title] = bucket;
  }
  return {
    title: list.title,
    type: fromApiListType(list.type),
    public: list.isPublic ?? false,
    ...(Object.keys(categories).length > 0 ? { categories } : {}),
    ...(uncategorized.length > 0 ? { items: uncategorized } : {}),
  };
}

export function specToYaml(lists: ListSpec[]): string {
  return stringify({ lists }, { lineWidth: 0 });
}
