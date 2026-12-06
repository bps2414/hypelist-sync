import { z } from "zod";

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

export const ListSummarySchema = z.looseObject({
  uid: z.string(),
  slug: z.string().nullish(),
  title: z.string(),
  type: z.string(),
  isPublic: z.boolean().nullish(),
  itemsCount: z.number().nullish(),
});

export const CreatedListSchema = z.looseObject({
  id: z.string(),
  title: z.string(),
  type: z.string(),
  isPublic: z.boolean().nullish(),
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
  notes: z.string().nullish(),
  link: z.string().nullish(),
  rate: z.number().nullish(),
  category: CategorySchema.nullish(),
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
