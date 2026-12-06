import type { HypelistClient } from "../api/client.ts";
import { isSearchable, type ListType, type SearchableType } from "../api/endpoints.ts";
import type { SearchHit } from "../api/schemas.ts";
import type { NormalizedItem } from "./spec.ts";

export type Resolution =
  /** A catalog entry was chosen. `confident` is false when a human should double-check it. */
  | { kind: "matched"; hit: SearchHit; confident: boolean; candidates: SearchHit[] }
  | { kind: "not_found"; candidates: SearchHit[] }
  /** Free-text item: `match: none`, or a list type the catalog doesn't cover. */
  | { kind: "free" };

/** Which catalog to search; `null` means don't search at all, `undefined` means search every catalog. */
export function searchTypeFor(
  item: NormalizedItem,
  listType: ListType,
): SearchableType | null | undefined {
  if (item.match === "none") return null;
  if (item.type) return item.type;
  if (isSearchable(listType)) return listType;
  return listType === "mixed" ? undefined : null;
}

export function normalizeTitle(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Picks the best hit for an item. Pure, so it is unit-tested. */
export function pickBest(item: NormalizedItem, hits: SearchHit[]): Resolution {
  if (item.match !== "auto") {
    const pinned = hits.find((hit) => hit.similarityKey === item.match);
    return pinned
      ? { kind: "matched", hit: pinned, confident: true, candidates: hits }
      : { kind: "not_found", candidates: hits };
  }
  if (hits.length === 0) return { kind: "not_found", candidates: [] };

  const wanted = normalizeTitle(item.title);
  const exact = hits.filter((hit) => normalizeTitle(hit.title) === wanted);
  if (item.year !== undefined) {
    const year = String(item.year);
    const pool = exact.length > 0 ? exact : hits;
    const sameYear = pool.find((hit) => hit.subtitle?.includes(year));
    if (sameYear)
      return { kind: "matched", hit: sameYear, confident: exact.length > 0, candidates: hits };
  }
  const [first] = exact;
  if (first)
    return { kind: "matched", hit: first, confident: exact.length === 1, candidates: hits };
  return { kind: "matched", hit: hits[0] as SearchHit, confident: false, candidates: hits };
}

export async function resolveItem(
  client: HypelistClient,
  item: NormalizedItem,
  listType: ListType,
): Promise<Resolution> {
  const type = searchTypeFor(item, listType);
  if (type === null) return { kind: "free" };
  const hits = await client.search(item.title, { ...(type ? { type } : {}), limit: 8 });
  return pickBest(item, hits);
}
