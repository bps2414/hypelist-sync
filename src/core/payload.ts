import { isSafeHttpUrl, LIST_TYPES, type ListType } from "../api/endpoints.ts";
import type { Item, NewItemPayload, SearchHit, UpdateItemPayload } from "../api/schemas.ts";
import type { NormalizedItem } from "./spec.ts";

const IMAGE_SOURCES: Record<string, string> = {
  tmdb: "https://www.themoviedb.org",
  igdb: "https://www.igdb.com",
  spotify: "https://open.spotify.com",
};

/** Builds the body the web app sends when adding an item. Pure, so it is unit-tested. */
export function buildItemPayload(
  item: NormalizedItem,
  hit: SearchHit | undefined,
  listType: ListType,
  categoryId?: string | string[],
): NewItemPayload {
  const customImage = item.image && isSafeHttpUrl(item.image) ? item.image.trim() : undefined;
  const hitImage = hit?.image && isSafeHttpUrl(hit.image) ? hit.image.trim() : undefined;
  const image = customImage ?? hitImage;

  const payload: NewItemPayload = hit
    ? {
        title: hit.title,
        itemType: hit.type,
        similarityKey: hit.similarityKey,
        origin: hit.origin,
        ...(hit.subtitle || item.subtitle
          ? { subtitle: item.subtitle ?? hit.subtitle ?? undefined }
          : {}),
        ...(image ? { image } : {}),
        ...(!customImage && IMAGE_SOURCES[hit.origin]
          ? { imageSource: IMAGE_SOURCES[hit.origin] }
          : {}),
        ...(hit.location ? { location: hit.location } : {}),
        ...(hit.origin === "tmdb" && hit.itemType
          ? { tmdbDetails: { type: hit.itemType, tmdbId: hit.similarityKey } }
          : {}),
      }
    : {
        title: item.title,
        itemType: LIST_TYPES[item.type ?? listType],
        ...(item.subtitle ? { subtitle: item.subtitle } : {}),
        ...(image ? { image } : {}),
      };

  if (item.note) payload.notes = item.note;
  if (item.link) payload.link = item.link;
  if (item.rating !== undefined) payload.rate = Math.round(item.rating * 10);

  const ids = Array.isArray(categoryId)
    ? categoryId.filter(Boolean)
    : categoryId
      ? [categoryId]
      : [];
  if (ids.length > 0) payload.categoryIds = [...new Set(ids)];
  return payload;
}

/** Computes a minimal metadata patch when an existing item differs from the spec. */
export function buildItemPatch(
  item: NormalizedItem,
  existing: Item,
  categoryIds?: string[],
): UpdateItemPayload | undefined {
  const patch: UpdateItemPayload = {};
  let changed = false;

  if (item.note !== undefined && item.note.trim() !== (existing.notes ?? "").trim()) {
    patch.notes = item.note;
    changed = true;
  }
  if (item.link !== undefined && item.link.trim() !== (existing.link ?? "").trim()) {
    patch.link = item.link;
    changed = true;
  }
  if (item.rating !== undefined) {
    const rate = Math.round(item.rating * 10);
    if (rate !== (existing.rate ?? undefined)) {
      patch.rate = rate;
      changed = true;
    }
  }
  if (
    item.image &&
    isSafeHttpUrl(item.image) &&
    item.image.trim() !== (existing.image ?? "").trim()
  ) {
    patch.image = item.image.trim();
    changed = true;
  }
  if (item.subtitle && item.subtitle.trim() !== (existing.subtitle ?? "").trim()) {
    patch.subtitle = item.subtitle.trim();
    changed = true;
  }
  if (categoryIds && categoryIds.length > 0) {
    const currentIds = new Set<string>();
    if (existing.category?.id) currentIds.add(existing.category.id);
    for (const c of existing.categories ?? []) currentIds.add(c.id);
    const missing = categoryIds.some((id) => !currentIds.has(id));
    if (missing) {
      patch.categoryIds = [...new Set(categoryIds)];
      changed = true;
    }
  }
  return changed ? patch : undefined;
}
