import { parse as parseYaml } from "yaml";
import { z } from "zod";
import {
  isSafeHttpUrl,
  LIST_LAYOUTS,
  LIST_TYPES,
  type ListLayout,
  type ListType,
  SEARCHABLE_TYPES,
  type SearchableType,
} from "../api/endpoints.ts";
import type { ListVisuals } from "../api/schemas.ts";

export const MAX_SPEC_BYTES = 512 * 1024; // 512 KB anti-DoS cap
export const MAX_LISTS_PER_SPEC = 25;
export const MAX_ITEMS_PER_LIST = 300;
export const SAFE_BATCH_ITEMS_THRESHOLD = 30;
export const SAFE_BATCH_LISTS_THRESHOLD = 3;

const safeHttpUrlSchema = z.string().trim().max(2048).refine(isSafeHttpUrl, {
  message: "Must be a valid http(s) URL (javascript:, data:, and file: links are not allowed).",
});

const coverValueSchema = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine((value) => value === "auto" || value === "none" || isSafeHttpUrl(value), {
    message: 'Must be "auto", "none", or a valid http(s) image URL.',
  });

const bannerValueSchema = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine(
    (value) => value === "auto" || value === "same" || value === "none" || isSafeHttpUrl(value),
    {
      message: 'Must be "auto", "same", "none", or a valid http(s) image URL.',
    },
  );

const listLayoutSchema = z
  .enum(LIST_LAYOUTS as unknown as [ListLayout, ...ListLayout[]])
  .describe("Visual presentation format: list, ranked, tier, grid, or shelf.");

const colorSchema = z
  .string()
  .trim()
  .min(1)
  .max(40)
  .refine((v) => /^#[0-9a-fA-F]{3,8}$/.test(v) || /^[a-zA-Z0-9_-]{2,32}$/.test(v), {
    message: "Color must be a hex code (e.g. #111827) or color name.",
  });

const listCoverObjectSchema = z
  .object({
    image: coverValueSchema.optional().describe('Cover image URL, "auto", or "none".'),
    color: colorSchema.optional().describe("Accent or background color (e.g. #111827)."),
    emoji: z.string().trim().min(1).max(12).optional().describe("Optional cover emoji or icon."),
    style: z.string().trim().min(1).max(40).optional().describe("Optional cover theme/style name."),
  })
  .strict();

export const listCoverSpecSchema = z
  .union([coverValueSchema, listCoverObjectSchema])
  .describe(
    'List cover: "auto" (uses first item poster), "none", an https:// URL, or { image, color, emoji }.',
  );

const listTypeSchema = z
  .enum(Object.keys(LIST_TYPES) as [ListType, ...ListType[]])
  .describe(
    "List type. movies, tv, books, music, games and places are matched against the catalog.",
  );

const itemObjectSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .describe("Title to search for, or the text of a free-text item."),
    subtitle: z
      .string()
      .trim()
      .max(200)
      .optional()
      .describe("Optional subtitle (useful for free-text items)."),
    year: z
      .number()
      .int()
      .min(1000)
      .max(3000)
      .optional()
      .describe("Release year, used to pick the right match."),
    type: z
      .enum(SEARCHABLE_TYPES)
      .optional()
      .describe(
        "Catalog to search for this item. Defaults to the list type; useful in mixed lists.",
      ),
    image: safeHttpUrlSchema
      .optional()
      .describe("Custom cover image URL (https://) for this item."),
    note: z.string().max(2000).optional().describe("Your note or review."),
    link: safeHttpUrlSchema.optional().describe("Optional http(s) link."),
    rating: z
      .number()
      .min(0)
      .max(5)
      .optional()
      .describe("Rating from 0 to 5 (half steps allowed)."),
    tier: z
      .string()
      .trim()
      .min(1)
      .max(12)
      .optional()
      .describe("Tier grade for Tier Lists (e.g. S, A, B, C, D, F)."),
    rank: z
      .number()
      .int()
      .min(1)
      .max(1000)
      .optional()
      .describe("Explicit rank position for ranked lists."),
    done: z.boolean().optional().describe("Checked state for checklist items."),
    categories: z
      .array(z.string().trim().min(1).max(80))
      .max(10)
      .optional()
      .describe("Optional extra categories for this item."),
    match: z
      .string()
      .min(1)
      .max(120)
      .optional()
      .describe(
        '"auto" (default) searches the catalog, "none" adds free text, anything else pins a catalog id.',
      ),
  })
  .strict();

export const itemSpecSchema = z
  .union([z.string().trim().min(1).max(200), itemObjectSchema])
  .describe('An item. A plain string is a title; "Dune (2021)" also sets the year.');

export const listSpecSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    type: listTypeSchema,
    layout: listLayoutSchema.optional(),
    ranked: z.boolean().optional().describe("Mark list as ranked/numbered (e.g. Top 10)."),
    description: z
      .string()
      .trim()
      .max(500)
      .optional()
      .describe("Optional list description / subtitle."),
    public: z.boolean().default(false).describe("New lists are private unless this is true."),
    cover: listCoverSpecSchema.optional(),
    banner: bannerValueSchema
      .optional()
      .describe('Optional banner image URL (https://), "auto", "same", or "none".'),
    color: colorSchema.optional().describe("Optional cover accent/background color."),
    emoji: z.string().trim().min(1).max(12).optional().describe("Optional list emoji."),
    categories: z
      .record(z.string().trim().min(1).max(80), z.array(itemSpecSchema))
      .optional()
      .describe("Category name -> items. Missing categories are created."),
    items: z.array(itemSpecSchema).optional().describe("Items without a category."),
  })
  .strict()
  .refine(
    (list) => {
      const catCount = Object.values(list.categories ?? {}).reduce((s, a) => s + a.length, 0);
      return catCount + (list.items?.length ?? 0) <= MAX_ITEMS_PER_LIST;
    },
    { message: `A single list spec cannot exceed ${MAX_ITEMS_PER_LIST} items.` },
  );

export const specSchema = z
  .object({
    lists: z.array(listSpecSchema).min(1).max(MAX_LISTS_PER_SPEC),
  })
  .strict()
  .describe("hypelist-sync spec: the lists you want to exist on your Hypelist account.");

export type Spec = z.output<typeof specSchema>;
export type ListSpec = z.output<typeof listSpecSchema>;
export type ItemSpec = z.output<typeof itemSpecSchema>;
export type ListCoverSpec = z.output<typeof listCoverSpecSchema>;

/** Resolved list visual instructions prior to auto-cover selection. */
export interface NormalizedListVisuals extends ListVisuals {
  coverMode: "auto" | "custom" | "none";
  bannerMode: "auto" | "same" | "custom" | "none";
}

/** An item with shorthand expanded and its category attached. */
export interface NormalizedItem {
  title: string;
  subtitle?: string;
  year?: number;
  type?: SearchableType;
  image?: string;
  note?: string;
  link?: string;
  rating?: number;
  tier?: string;
  rank?: number;
  done?: boolean;
  /** "auto" searches, "none" is free text, any other value is a pinned catalog id. */
  match: string;
  category?: string;
  categories?: string[];
}

const TITLE_WITH_YEAR = /^(.*\S)\s*\((\d{4})\)$/;

export function normalizeItem(item: ItemSpec, category?: string): NormalizedItem {
  const base = typeof item === "string" ? { title: item } : item;
  let { title, year } = base;
  const withYear = year === undefined ? TITLE_WITH_YEAR.exec(title) : null;
  if (withYear?.[1] && withYear[2]) {
    title = withYear[1];
    year = Number(withYear[2]);
  }
  const normalized: NormalizedItem = { ...base, title, match: base.match ?? "auto" };
  if (year !== undefined) normalized.year = year;
  if (category !== undefined) normalized.category = category;
  return normalized;
}

export function normalizeListVisuals(list: ListSpec): NormalizedListVisuals {
  let coverMode: "auto" | "custom" | "none" = "none";
  let coverImage: string | undefined;
  let color = list.color;
  let emoji = list.emoji;
  let style: string | undefined;

  if (typeof list.cover === "string") {
    if (list.cover === "auto") coverMode = "auto";
    else if (list.cover === "none") coverMode = "none";
    else {
      coverMode = "custom";
      coverImage = list.cover;
    }
  } else if (list.cover) {
    if (list.cover.image === "auto") coverMode = "auto";
    else if (list.cover.image && list.cover.image !== "none") {
      coverMode = "custom";
      coverImage = list.cover.image;
    }
    if (list.cover.color) color = list.cover.color;
    if (list.cover.emoji) emoji = list.cover.emoji;
    if (list.cover.style) style = list.cover.style;
  }

  let bannerMode: "auto" | "same" | "custom" | "none" = "none";
  let bannerImage: string | undefined;
  if (list.banner === "auto") bannerMode = "auto";
  else if (list.banner === "same") bannerMode = "same";
  else if (list.banner && list.banner !== "none") {
    bannerMode = "custom";
    bannerImage = list.banner;
  }

  const ranked = list.ranked ?? (list.layout === "ranked" ? true : undefined);

  return {
    coverMode,
    bannerMode,
    ...(list.description ? { description: list.description } : {}),
    ...(coverImage ? { coverImage } : {}),
    ...(bannerImage ? { bannerImage } : {}),
    ...(color ? { color } : {}),
    ...(emoji ? { emoji } : {}),
    ...(style ? { style } : {}),
    ...(list.layout ? { layout: list.layout } : {}),
    ...(ranked !== undefined ? { ranked } : {}),
  };
}

export function listItems(list: ListSpec): NormalizedItem[] {
  const fromCategories = Object.entries(list.categories ?? {}).flatMap(([category, items]) =>
    items.map((item) => normalizeItem(item, category)),
  );
  return [...fromCategories, ...(list.items ?? []).map((item) => normalizeItem(item))];
}

/** Collects all category names referenced by a list (both section keys and item.categories). */
export function listCategoryNames(list: ListSpec): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  const add = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      ordered.push(trimmed);
    }
  };
  for (const name of Object.keys(list.categories ?? {})) add(name);
  for (const item of listItems(list)) {
    for (const extra of item.categories ?? []) add(extra);
  }
  return ordered;
}

export class SpecError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SpecError";
  }
}

export function parseSpec(input: unknown): Spec {
  const result = specSchema.safeParse(input);
  if (!result.success) throw new SpecError(`Invalid spec:\n${z.prettifyError(result.error)}`);
  return result.data;
}

export function parseSpecYaml(text: string): Spec {
  if (new TextEncoder().encode(text).byteLength > MAX_SPEC_BYTES) {
    throw new SpecError(`Spec is too large (max ${Math.round(MAX_SPEC_BYTES / 1024)} KB).`);
  }
  let data: unknown;
  try {
    data = parseYaml(text, { maxAliasCount: 25 });
  } catch (error) {
    throw new SpecError(`Invalid YAML: ${(error as Error).message}`);
  }
  return parseSpec(data);
}
