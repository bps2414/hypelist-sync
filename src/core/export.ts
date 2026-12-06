import { stringify } from "yaml";
import type { HypelistClient } from "../api/client.ts";
import { fromApiListType, isSafeHttpUrl } from "../api/endpoints.ts";
import { extractListVisuals, type Item, type ListSummary } from "../api/schemas.ts";
import type { ProgressFn } from "./plan.ts";
import { normalizeTitle } from "./resolve.ts";
import type { ItemSpec, ListSpec } from "./spec.ts";

export async function findList(
  client: HypelistClient,
  idOrTitle: string,
  signal?: AbortSignal,
): Promise<ListSummary> {
  const lists = await client.myLists(signal);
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
  if (!item.similarityKey && item.subtitle?.trim()) spec.subtitle = item.subtitle.trim();
  if (!item.similarityKey && item.image && isSafeHttpUrl(item.image))
    spec.image = item.image.trim();
  if (item.notes) spec.note = item.notes;
  if (item.link && isSafeHttpUrl(item.link)) spec.link = item.link.trim();
  if (item.rate) spec.rating = item.rate / 10;
  if (item.tier?.trim()) spec.tier = item.tier.trim();
  if (item.checkmark) spec.done = true;
  return spec;
}

/** Turns a list on the account back into spec form, preserving cover, banner, description & catalog ids. */
export async function exportList(
  client: HypelistClient,
  list: ListSummary,
  signal?: AbortSignal,
): Promise<ListSpec> {
  const items = await client.items(list.uid, signal);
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

  const visuals = extractListVisuals(list);
  const coverSpec =
    visuals.coverImage && !visuals.color && !visuals.emoji && !visuals.style
      ? visuals.coverImage
      : visuals.coverImage || visuals.color || visuals.emoji || visuals.style
        ? {
            ...(visuals.coverImage ? { image: visuals.coverImage } : {}),
            ...(visuals.color ? { color: visuals.color } : {}),
            ...(visuals.emoji ? { emoji: visuals.emoji } : {}),
            ...(visuals.style ? { style: visuals.style } : {}),
          }
        : undefined;

  return {
    title: list.title,
    type: fromApiListType(list.type),
    ...(visuals.layout && visuals.layout !== "list" ? { layout: visuals.layout } : {}),
    ...(visuals.ranked ? { ranked: true } : {}),
    public: list.isPublic ?? false,
    ...(visuals.description ? { description: visuals.description } : {}),
    ...(coverSpec ? { cover: coverSpec } : {}),
    ...(visuals.bannerImage ? { banner: visuals.bannerImage } : {}),
    ...(Object.keys(categories).length > 0 ? { categories } : {}),
    ...(uncategorized.length > 0 ? { items: uncategorized } : {}),
  };
}

/** Exports every list on the account sequentially (respecting pacing) as a full YAML backup. */
export async function exportAllLists(
  client: HypelistClient,
  lists: ListSummary[],
  options: { onProgress?: ProgressFn; signal?: AbortSignal } = {},
): Promise<ListSpec[]> {
  const exported: ListSpec[] = [];
  for (let i = 0; i < lists.length; i++) {
    const list = lists[i] as ListSummary;
    options.onProgress?.(`Exporting ${i + 1}/${lists.length}: ${list.title}`);
    exported.push(await exportList(client, list, options.signal));
  }
  return exported;
}

export function specToYaml(lists: ListSpec[]): string {
  return stringify({ lists }, { lineWidth: 0 });
}
