import { z } from "zod";
import { isSafeHttpUrl } from "./endpoints.ts";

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
  color: z.string().nullish(),
  emoji: z.string().nullish(),
  icon: z.string().nullish(),
});

export const CreatedListSchema = z.looseObject({
  id: z.string(),
  title: z.string(),
  type: z.string(),
  isPublic: z.boolean().nullish(),
  description: z.string().nullish(),
  cover: RawCoverSchema,
  banner: RawCoverSchema,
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

/** Normalized visual configuration for a list (cover, banner, description, theme). */
export interface ListVisuals {
  description?: string;
  coverImage?: string;
  bannerImage?: string;
  color?: string;
  emoji?: string;
  style?: string;
  /** Optional raw cover object cloned from an existing Hypelist list. */
  rawCover?: Record<string, unknown>;
}

/**
 * Key names inferred at runtime from the user's existing Hypelist lists, so rich fields
 * automatically match the exact shape Hypelist's private API returns.
 */
export interface ListVisualShape {
  coverImageKey: string;
  coverColorKey: string;
  coverEmojiKey: string;
  coverBannerKey?: string;
  topLevelBannerKey: string;
  descriptionKey: string;
  coverIsObject: boolean;
}

export const DEFAULT_VISUAL_SHAPE: ListVisualShape = {
  coverImageKey: "image",
  coverColorKey: "color",
  coverEmojiKey: "emoji",
  topLevelBannerKey: "banner",
  descriptionKey: "description",
  coverIsObject: true,
};

/** Extracts readable visual fields (cover image, banner, color, emoji, description) from a ListSummary. */
export function extractListVisuals(list: ListSummary): ListVisuals {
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
    const bannerInCover = firstString(cover, ["banner", "bannerUrl", "backgroundImage"]);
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
          ? firstString(rawBanner, ["image", "url", "imageUrl", "src"])
          : list.bannerImage;
    if (typeof topBanner === "string" && isSafeHttpUrl(topBanner)) {
      visuals.bannerImage = topBanner.trim();
    }
  }

  if (!visuals.color && typeof list.color === "string" && list.color.trim()) {
    visuals.color = list.color.trim();
  }
  if (!visuals.emoji) {
    const e = list.emoji ?? list.icon;
    if (typeof e === "string" && e.trim()) visuals.emoji = e.trim();
  }
  return visuals;
}

/** Infers Hypelist's actual cover/banner/description key names from the user's existing lists. */
export function inferVisualShape(lists: ListSummary[]): ListVisualShape {
  const shape: ListVisualShape = { ...DEFAULT_VISUAL_SHAPE };
  for (const list of lists) {
    if (typeof list.description === "string") shape.descriptionKey = "description";
    else if (typeof list.subtitle === "string" && shape.descriptionKey === "description") {
      shape.descriptionKey = "subtitle";
    }
    if (typeof list.bannerImage === "string") shape.topLevelBannerKey = "bannerImage";
    else if (list.banner !== undefined && list.banner !== null) shape.topLevelBannerKey = "banner";

    const cover = list.cover;
    if (cover && typeof cover === "object") {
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
      for (const k of ["banner", "bannerUrl", "backgroundImage"]) {
        if (typeof cover[k] === "string" && cover[k]) {
          shape.coverBannerKey = k;
          break;
        }
      }
    }
  }
  return shape;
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
  categoryIds?: string[];
}
