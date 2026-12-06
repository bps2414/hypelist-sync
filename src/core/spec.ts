import { readFile } from "node:fs/promises";
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import {
  LIST_TYPES,
  type ListType,
  SEARCHABLE_TYPES,
  type SearchableType,
} from "../api/endpoints.ts";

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
      .describe("Title to search for, or the text of a free-text item."),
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
    note: z.string().optional().describe("Your note or review."),
    link: z.url().optional().describe("Optional link."),
    rating: z
      .number()
      .min(0)
      .max(5)
      .optional()
      .describe("Rating from 0 to 5 (half steps allowed)."),
    match: z
      .string()
      .min(1)
      .optional()
      .describe(
        '"auto" (default) searches the catalog, "none" adds free text, anything else pins a catalog id.',
      ),
  })
  .strict();

export const itemSpecSchema = z
  .union([z.string().trim().min(1), itemObjectSchema])
  .describe('An item. A plain string is a title; "Dune (2021)" also sets the year.');

export const listSpecSchema = z
  .object({
    title: z.string().trim().min(1),
    type: listTypeSchema,
    public: z.boolean().default(false).describe("New lists are private unless this is true."),
    categories: z
      .record(z.string().trim().min(1), z.array(itemSpecSchema))
      .optional()
      .describe("Category name -> items. Missing categories are created."),
    items: z.array(itemSpecSchema).optional().describe("Items without a category."),
  })
  .strict();

export const specSchema = z
  .object({
    lists: z.array(listSpecSchema).min(1),
  })
  .strict()
  .describe("hypelist-sync spec: the lists you want to exist on your Hypelist account.");

export type Spec = z.output<typeof specSchema>;
export type ListSpec = z.output<typeof listSpecSchema>;
export type ItemSpec = z.output<typeof itemSpecSchema>;

/** An item with shorthand expanded and its category attached. */
export interface NormalizedItem {
  title: string;
  year?: number;
  type?: SearchableType;
  note?: string;
  link?: string;
  rating?: number;
  /** "auto" searches, "none" is free text, any other value is a pinned catalog id. */
  match: string;
  category?: string;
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

export function listItems(list: ListSpec): NormalizedItem[] {
  const fromCategories = Object.entries(list.categories ?? {}).flatMap(([category, items]) =>
    items.map((item) => normalizeItem(item, category)),
  );
  return [...fromCategories, ...(list.items ?? []).map((item) => normalizeItem(item))];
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
  let data: unknown;
  try {
    data = parseYaml(text);
  } catch (error) {
    throw new SpecError(`Invalid YAML: ${(error as Error).message}`);
  }
  return parseSpec(data);
}

export async function loadSpecFile(path: string): Promise<Spec> {
  return parseSpecYaml(await readFile(path, "utf8"));
}
