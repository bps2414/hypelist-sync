import { LIST_TYPES, type ListType } from "../api/endpoints.ts";
import type { NewItemPayload, SearchHit } from "../api/schemas.ts";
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
  categoryId?: string,
): NewItemPayload {
  const payload: NewItemPayload = hit
    ? {
        title: hit.title,
        itemType: hit.type,
        similarityKey: hit.similarityKey,
        origin: hit.origin,
        ...(hit.subtitle ? { subtitle: hit.subtitle } : {}),
        ...(hit.image ? { image: hit.image.trim() } : {}),
        ...(IMAGE_SOURCES[hit.origin] ? { imageSource: IMAGE_SOURCES[hit.origin] } : {}),
        ...(hit.location ? { location: hit.location } : {}),
        ...(hit.origin === "tmdb" && hit.itemType
          ? { tmdbDetails: { type: hit.itemType, tmdbId: hit.similarityKey } }
          : {}),
      }
    : { title: item.title, itemType: LIST_TYPES[item.type ?? listType] };

  if (item.note) payload.notes = item.note;
  if (item.link) payload.link = item.link;
  if (item.rating !== undefined) payload.rate = Math.round(item.rating * 10);
  if (categoryId) payload.categoryIds = [categoryId];
  return payload;
}
