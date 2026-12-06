/**
 * Hypelist has no public API. Everything here mirrors what the hypelist.com web app calls,
 * so it can change without notice.
 */
export const API_BASE = "https://endpoints.hypelist.com/api";
export const WEB_BASE = "https://hypelist.com";
export const FIREBASE_TOKEN_URL = "https://securetoken.googleapis.com/v1/token";

/** Spec-facing list types mapped to the values the API uses. */
export const LIST_TYPES = {
  movies: "Movies",
  tv: "TV",
  books: "Books",
  music: "Music",
  games: "VideoGames",
  places: "Places",
  products: "Products",
  fitness: "Fitness",
  links: "Links",
  checklist: "Checklist",
  mixed: "MixedMedia",
  other: "Other",
} as const;

export type ListType = keyof typeof LIST_TYPES;
export type ApiListType = (typeof LIST_TYPES)[ListType];

/** Visual layout / presentation modes for lists. */
export const LIST_LAYOUTS = ["list", "ranked", "tier", "grid", "shelf"] as const;
export type ListLayout = (typeof LIST_LAYOUTS)[number];

/** Catalog-backed list types vs custom/free-text list types for organized UI pickers. */
export const CATALOG_LIST_TYPES: readonly ListType[] = [
  "movies",
  "tv",
  "music",
  "books",
  "games",
  "places",
  "mixed",
] as const;

export const CUSTOM_LIST_TYPES: readonly ListType[] = [
  "checklist",
  "products",
  "links",
  "fitness",
  "other",
] as const;

/** Types the catalog search can filter by. Other list types only hold free-text items. */
export const SEARCHABLE_TYPES = ["movies", "tv", "books", "music", "games", "places"] as const;
export type SearchableType = (typeof SEARCHABLE_TYPES)[number];

export function isSearchable(type: ListType): type is SearchableType {
  return (SEARCHABLE_TYPES as readonly string[]).includes(type);
}

export function fromApiListType(api: string): ListType {
  const found = Object.entries(LIST_TYPES).find(([, value]) => value === api);
  return (found?.[0] as ListType | undefined) ?? "other";
}

export function listUrl(listId: string): string {
  return `${WEB_BASE}/hypelist/${encodeURIComponent(listId)}`;
}

/** Strict URL check: only http(s) without embedded credentials. Rejects javascript:, data:, file:, etc. */
export function isSafeHttpUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value || value.length > 2048) return false;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    if (parsed.username || parsed.password) return false;
    return parsed.hostname.length > 0;
  } catch {
    return false;
  }
}
