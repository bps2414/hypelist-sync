import { z } from "zod";
import { isSafeHttpUrl, LIST_LAYOUTS, type ListLayout } from "./endpoints.ts";

/**
 * Minimal response shapes. Objects are loose so new fields don't break parsing,
 * but a missing required field fails loudly, which is the signal that the private API changed.
 */
const id = z.union([z.string(), z.number()]).transform(String);

export const UserSchema = z.looseObject({
  uid: z.string(),
  username: z.string().nullish(),
  display_name: z.string().nullish(),
});

/** Cover can be an object (e.g. { image, url, color, emoji, banner, ... }) or a direct string URL. */
export const RawCoverSchema = z.union([z.string(), z.record(z.string(), z.unknown())]).nullish();

export const ListSummarySchema = z.looseObject({
  uid: z.string(),
  slug: z.string().nullish(),
  title: z.string(),
  type: z.string(),
  isPublic: z.boolean().nullish(),
  itemsCount: z.number().nullish(),
  description: z.string().nullish(),
  subtitle: z.string().nullish(),
  cover: RawCoverSchema,
  banner: RawCoverSchema,
  image: z.string().nullish(),
  coverImage: z.string().nullish(),
  bannerImage: z.string().nullish(),
  headerImage: z.string().nullish(),
  backgroundImage: z.string().nullish(),
  dominantColor: z.string().nullish(),
  color: z.string().nullish(),
  emoji: z.string().nullish(),
  icon: z.string().nullish(),
  layout: z.string().nullish(),
  viewType: z.string().nullish(),
  displayType: z.string().nullish(),
  listStyle: z.string().nullish(),
  viewMode: z.string().nullish(),
  isRanked: z.boolean().nullish(),
  ranked: z.boolean().nullish(),
  settings: z
    .looseObject({
      view: z.string().nullish(),
      sort: z.string().nullish(),
    })
    .nullish(),
  customBackground: z
    .looseObject({
      type: z.string().nullish(),
      value: z.unknown().nullish(),
    })
    .nullish(),
  imageCarousel: z.array(z.string()).nullish(),
});

export const CreatedListSchema = z.looseObject({
  id: z.string(),
  title: z.string(),
  type: z.string(),
  isPublic: z.boolean().nullish(),
  description: z.string().nullish(),
  subtitle: z.string().nullish(),
  cover: RawCoverSchema,
  banner: RawCoverSchema,
  coverImage: z.string().nullish(),
  bannerImage: z.string().nullish(),
  headerImage: z.string().nullish(),
  backgroundImage: z.string().nullish(),
  layout: z.string().nullish(),
  viewType: z.string().nullish(),
  displayType: z.string().nullish(),
  listStyle: z.string().nullish(),
  viewMode: z.string().nullish(),
  isRanked: z.boolean().nullish(),
  ranked: z.boolean().nullish(),
  settings: z
    .looseObject({
      view: z.string().nullish(),
      sort: z.string().nullish(),
    })
    .nullish(),
});

export const CategorySchema = z.looseObject({
  id: z.string(),
  title: z.string(),
});

export const ItemSchema = z.looseObject({
  uid: z.string(),
  title: z.string(),
  subtitle: z.string().nullish(),
  similarityKey: id.nullish(),
  origin: z.string().nullish(),
  itemType: z.string().nullish(),
  image: z.string().nullish(),
  imageSource: z.string().nullish(),
  notes: z.string().nullish(),
  link: z.string().nullish(),
  rate: z.number().nullish(),
  tier: z.string().nullish(),
  rank: z.number().nullish(),
  checkmark: z.boolean().nullish(),
  category: CategorySchema.nullish(),
  categories: CategorySchema.array().nullish(),
});

export const SearchHitSchema = z.looseObject({
  similarityKey: id,
  origin: z.string(),
  title: z.string(),
  subtitle: z.string().nullish(),
  image: z.string().nullish(),
  type: z.string(),
  itemType: z.string().nullish(),
  location: z.object({ lat: z.number(), lng: z.number() }).nullish(),
});

export type User = z.infer<typeof UserSchema>;
export type ListSummary = z.infer<typeof ListSummarySchema>;
export type CreatedList = z.infer<typeof CreatedListSchema>;
export type Category = z.infer<typeof CategorySchema>;
export type Item = z.infer<typeof ItemSchema>;
export type SearchHit = z.infer<typeof SearchHitSchema>;

/** Normalized visual configuration for a list (cover, banner, description, theme, layout). */
export interface ListVisuals {
  description?: string;
  coverImage?: string;
  bannerImage?: string;
  color?: string;
  emoji?: string;
  style?: string;
  layout?: ListLayout;
  ranked?: boolean;
  /** Optional raw cover object cloned from an existing Hypelist list. */
  rawCover?: Record<string, unknown>;
}

/**
 * Key names inferred at runtime from the user's existing Hypelist lists, so rich fields
 * automatically match the exact shape Hypelist's private API returns.
 */
export interface ListVisualShape {
  coverImageKey: string;
  coverColorKey?: string;
  coverEmojiKey?: string;
  coverBannerKey?: string;
  topLevelBannerKey?: string;
  topLevelColorKey: string;
  bannerIsObject?: boolean;
  bannerImageKey?: string;
  layoutKey?: string;
  rankedKey?: string;
  usesSettingsView: boolean;
  descriptionKey: string;
  coverIsObject: boolean;
}

export const DEFAULT_VISUAL_SHAPE: ListVisualShape = {
  coverImageKey: "image",
  topLevelColorKey: "dominantColor",
  usesSettingsView: true,
  descriptionKey: "description",
  coverIsObject: true,
};

function normalizeLayoutValue(raw: unknown): ListLayout | undefined {
  if (typeof raw !== "string") return undefined;
  const low = raw.trim().toLowerCase();
  if ((LIST_LAYOUTS as readonly string[]).includes(low)) return low as ListLayout;
  if (low.includes("tier")) return "tier";
  if (low.includes("rank") || low.includes("top")) return "ranked";
  if (low.includes("shelf")) return "shelf";
  if (low.includes("grid") || low.includes("poster") || low.includes("gallery")) return "grid";
  if (low.includes("list") || low.includes("default") || low.includes("row")) return "list";
  return undefined;
}

/** Extracts readable visual fields (cover image, banner, color, emoji, description, layout) from a ListSummary or CreatedList. */
export function extractListVisuals(list: Partial<ListSummary>): ListVisuals {
  const visuals: ListVisuals = {};
  const desc = list.description ?? list.subtitle;
  if (typeof desc === "string" && desc.trim()) visuals.description = desc.trim();

  const cover = list.cover;
  if (typeof cover === "string" && isSafeHttpUrl(cover)) {
    visuals.coverImage = cover.trim();
  } else if (cover && typeof cover === "object") {
    visuals.rawCover = { ...cover };
    const img = firstString(cover, ["image", "url", "imageUrl", "src", "coverUrl", "photo"]);
    if (img && isSafeHttpUrl(img)) visuals.coverImage = img.trim();
    const bannerInCover = firstString(cover, [
      "banner",
      "bannerUrl",
      "bannerImage",
      "backgroundImage",
      "headerImage",
    ]);
    if (bannerInCover && isSafeHttpUrl(bannerInCover)) visuals.bannerImage = bannerInCover.trim();
    const color = firstString(cover, ["color", "backgroundColor", "bgColor", "hex", "accentColor"]);
    if (color) visuals.color = color.trim();
    const emoji = firstString(cover, ["emoji", "icon"]);
    if (emoji) visuals.emoji = emoji.trim();
    const style = firstString(cover, ["style", "type", "theme", "template"]);
    if (style) visuals.style = style.trim();
  }

  if (!visuals.coverImage) {
    const topImg = list.coverImage ?? list.image;
    if (typeof topImg === "string" && isSafeHttpUrl(topImg)) visuals.coverImage = topImg.trim();
  }

  if (!visuals.bannerImage) {
    const rawBanner = list.banner;
    const topBanner =
      typeof rawBanner === "string"
        ? rawBanner
        : rawBanner && typeof rawBanner === "object"
          ? firstString(rawBanner, ["image", "url", "imageUrl", "src", "photo"])
          : (list.bannerImage ?? list.headerImage ?? list.backgroundImage);
    if (typeof topBanner === "string" && isSafeHttpUrl(topBanner)) {
      visuals.bannerImage = topBanner.trim();
    }
  }

  if (!visuals.color) {
    const c =
      (typeof list.dominantColor === "string" && list.dominantColor.trim()
        ? list.dominantColor
        : undefined) ??
      (typeof list.color === "string" && list.color.trim() ? list.color : undefined);
    if (c) visuals.color = c.trim();
  }
  if (!visuals.emoji) {
    const e = list.emoji ?? list.icon;
    if (typeof e === "string" && e.trim()) visuals.emoji = e.trim();
  }

  const rawLayout =
    list.settings?.view ??
    list.layout ??
    list.viewType ??
    list.displayType ??
    list.listStyle ??
    list.viewMode;
  const parsedLayout = normalizeLayoutValue(rawLayout);
  if (parsedLayout) visuals.layout = parsedLayout;
  const rankedFlag =
    list.isRanked ??
    list.ranked ??
    (typeof list.settings?.sort === "string" && list.settings.sort.toLowerCase().includes("rank")
      ? true
      : undefined);
  if (typeof rankedFlag === "boolean" && rankedFlag) {
    visuals.ranked = true;
    if (!visuals.layout || visuals.layout === "list") visuals.layout = "ranked";
  }

  return visuals;
}

/** Infers Hypelist's actual cover/banner/description/layout key names from the user's existing lists. */
export function inferVisualShape(lists: ListSummary[]): ListVisualShape {
  const shape: ListVisualShape = { ...DEFAULT_VISUAL_SHAPE };
  for (const list of lists) {
    if (typeof list.description === "string") shape.descriptionKey = "description";
    else if (typeof list.subtitle === "string" && shape.descriptionKey === "description") {
      shape.descriptionKey = "subtitle";
    }

    if (typeof list.bannerImage === "string") shape.topLevelBannerKey = "bannerImage";
    else if (typeof list.headerImage === "string") shape.topLevelBannerKey = "headerImage";
    else if (typeof list.backgroundImage === "string") shape.topLevelBannerKey = "backgroundImage";
    else if (list.banner !== undefined && list.banner !== null) {
      shape.topLevelBannerKey = "banner";
      if (typeof list.banner === "object") {
        shape.bannerIsObject = true;
        for (const k of ["image", "url", "imageUrl", "src", "photo"]) {
          if (typeof list.banner[k] === "string" && list.banner[k]) {
            shape.bannerImageKey = k;
            break;
          }
        }
      }
    }

    for (const k of ["layout", "viewType", "displayType", "listStyle", "viewMode"] as const) {
      if (typeof list[k] === "string" && list[k]) {
        shape.layoutKey = k;
        break;
      }
    }
    if (typeof list.isRanked === "boolean") shape.rankedKey = "isRanked";
    else if (typeof list.ranked === "boolean") shape.rankedKey = "ranked";

    const cover = list.cover;
    if (typeof cover === "string" && cover) {
      shape.coverIsObject = false;
    } else if (cover && typeof cover === "object") {
      shape.coverIsObject = true;
      for (const k of ["image", "url", "imageUrl", "src", "coverUrl", "photo"]) {
        if (typeof cover[k] === "string" && cover[k]) {
          shape.coverImageKey = k;
          break;
        }
      }
      for (const k of ["color", "backgroundColor", "bgColor", "hex", "accentColor"]) {
        if (typeof cover[k] === "string" && cover[k]) {
          shape.coverColorKey = k;
          break;
        }
      }
      for (const k of ["emoji", "icon"]) {
        if (typeof cover[k] === "string" && cover[k]) {
          shape.coverEmojiKey = k;
          break;
        }
      }
      for (const k of ["banner", "bannerUrl", "bannerImage", "backgroundImage", "headerImage"]) {
        if (typeof cover[k] === "string" && cover[k]) {
          shape.coverBannerKey = k;
          break;
        }
      }
    }
  }
  return shape;
}

/**
 * Produces a privacy-safe structural snapshot of raw Hypelist list objects (field names,
 * value shapes, enum-like fields, and URL hostnames only — never titles, tokens, or personal data).
 */
export function sanitizeSchemaSnapshot(
  lists: Record<string, unknown>[],
  detail?: Record<string, unknown> | null,
): Record<string, unknown> {
  const preserveKeys = new Set([
    "type",
    "layout",
    "view",
    "sort",
    "tier",
    "viewType",
    "displayType",
    "listStyle",
    "viewMode",
    "style",
    "theme",
    "template",
    "isRanked",
    "ranked",
    "isPublic",
    "checkmark",
    "pinned",
    "comments",
    "kind",
    "format",
    "mode",
  ]);

  const redact = (value: unknown, key?: string, depth = 0): unknown => {
    if (value === null || value === undefined) return value;
    if (depth > 4) return "<max-depth>";
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return "<number>";
    if (typeof value === "string") {
      if (key && preserveKeys.has(key) && value.length <= 40) return value;
      if (/^#[0-9a-fA-F]{3,8}$/.test(value)) return value;
      if (isSafeHttpUrl(value)) {
        try {
          return `<url:${new URL(value).hostname}>`;
        } catch {
          return "<url>";
        }
      }
      return `<string:${value.length}>`;
    }
    if (Array.isArray(value)) {
      if (value.length === 0) return [];
      return [redact(value[0], undefined, depth + 1), `<array:${value.length}>`];
    }
    if (typeof value === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        out[k] = redact(v, k, depth + 1);
      }
      return out;
    }
    return typeof value;
  };

  const uniqueTypes = [
    ...new Set(lists.map((l) => l.type).filter((v): v is string => typeof v === "string")),
  ];
  const samples = lists.slice(0, 5).map((l) => redact(l));
  return {
    capturedAt: new Date().toISOString(),
    listCount: lists.length,
    observedTypes: uniqueTypes,
    samples,
    ...(detail ? { detailSample: redact(detail) } : {}),
  };
}

function firstString(obj: Record<string, unknown>, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === "string" && value.trim()) return value;
  }
  return undefined;
}

/** Body accepted by POST /v2/hypelist-items/{listId}. */
export interface NewItemPayload {
  title: string;
  itemType: string;
  subtitle?: string;
  similarityKey?: string;
  origin?: string;
  image?: string;
  imageSource?: string;
  location?: { lat: number; lng: number };
  tmdbDetails?: { type: string; tmdbId: string };
  notes?: string;
  link?: string;
  rate?: number;
  tier?: string;
  rank?: number;
  checkmark?: boolean;
  categoryIds?: string[];
}

/** Partial metadata patch for updating an existing item. */
export interface UpdateItemPayload {
  title?: string;
  subtitle?: string;
  image?: string;
  notes?: string;
  link?: string;
  rate?: number;
  tier?: string;
  rank?: number;
  checkmark?: boolean;
  categoryIds?: string[];
}
