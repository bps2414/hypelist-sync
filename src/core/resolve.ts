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

function tokenSimilarity(a: string, b: string): number {
  const ta = new Set(a.split(" ").filter(Boolean));
  const tb = new Set(b.split(" ").filter(Boolean));
  if (ta.size === 0 || tb.size === 0) return 0;
  let overlap = 0;
  for (const token of ta) {
    if (tb.has(token)) overlap += 1;
  }
  return overlap / (ta.size + tb.size - overlap);
}

function scoreCandidate(
  wanted: string,
  year: string | undefined,
  hit: SearchHit,
  index: number,
): number {
  const norm = normalizeTitle(hit.title);
  let score = 0;
  if (norm === wanted) score += 100;
  else if (norm.startsWith(`${wanted} `) || wanted.startsWith(`${norm} `)) score += 65;
  else score += tokenSimilarity(wanted, norm) * 55;

  if (year && hit.subtitle?.includes(year)) score += 35;
  if (hit.image?.trim()) score += 4;
  // Preserve catalog rank as light tie-breaker.
  score -= index * 0.25;
  return score;
}

/** Picks the best hit for an item using exact, year, token similarity, and artwork signals. Pure & unit-tested. */
export function pickBest(item: NormalizedItem, hits: SearchHit[]): Resolution {
  if (item.match !== "auto") {
    const pinned = hits.find((hit) => hit.similarityKey === item.match);
    return pinned
      ? { kind: "matched", hit: pinned, confident: true, candidates: hits }
      : { kind: "not_found", candidates: hits };
  }
  if (hits.length === 0) return { kind: "not_found", candidates: [] };

  const wanted = normalizeTitle(item.title);
  const year = item.year !== undefined ? String(item.year) : undefined;
  const exact = hits.filter((hit) => normalizeTitle(hit.title) === wanted);

  if (year !== undefined) {
    const pool = exact.length > 0 ? exact : hits;
    const sameYear = pool.filter((hit) => hit.subtitle?.includes(year));
    if (sameYear.length > 0) {
      const best = [...sameYear].sort(
        (a, b) =>
          scoreCandidate(wanted, year, b, hits.indexOf(b)) -
          scoreCandidate(wanted, year, a, hits.indexOf(a)),
      )[0] as SearchHit;
      return {
        kind: "matched",
        hit: best,
        confident: exact.length > 0 && sameYear.length === 1,
        candidates: hits,
      };
    }
  }

  if (exact.length > 0) {
    const best = [...exact].sort(
      (a, b) =>
        scoreCandidate(wanted, year, b, hits.indexOf(b)) -
        scoreCandidate(wanted, year, a, hits.indexOf(a)),
    )[0] as SearchHit;
    return { kind: "matched", hit: best, confident: exact.length === 1, candidates: hits };
  }

  const ranked = hits
    .map((hit, index) => ({ hit, score: scoreCandidate(wanted, year, hit, index) }))
    .sort((a, b) => b.score - a.score);
  return {
    kind: "matched",
    hit: (ranked[0] ?? { hit: hits[0] as SearchHit }).hit,
    confident: false,
    candidates: hits,
  };
}

export async function resolveItem(
  client: HypelistClient,
  item: NormalizedItem,
  listType: ListType,
  signal?: AbortSignal,
): Promise<Resolution> {
  const type = searchTypeFor(item, listType);
  if (type === null) return { kind: "free" };
  const hits = await client.search(item.title, {
    ...(type ? { type } : {}),
    limit: 8,
    signal,
  });
  return pickBest(item, hits);
}
