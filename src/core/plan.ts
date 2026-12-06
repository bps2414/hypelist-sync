import type { HypelistClient } from "../api/client.ts";
import { fromApiListType, isSafeHttpUrl, type ListType } from "../api/endpoints.ts";
import {
  extractListVisuals,
  type Item,
  inferVisualShape,
  type ListVisualShape,
  type ListVisuals,
} from "../api/schemas.ts";
import { buildItemPatch } from "./payload.ts";
import { normalizeTitle, type Resolution, resolveItem } from "./resolve.ts";
import {
  listCategoryNames,
  listItems,
  type NormalizedItem,
  type NormalizedListVisuals,
  normalizeListVisuals,
  SAFE_BATCH_ITEMS_THRESHOLD,
  SAFE_BATCH_LISTS_THRESHOLD,
  type Spec,
} from "./spec.ts";

export interface PlannedItem {
  item: NormalizedItem;
  resolution: Resolution;
  /** "add": new item; "update": existing item with metadata changes; "exists": already up-to-date. */
  action: "add" | "update" | "exists";
  /** Present when matching an existing item on the list. */
  existingItem?: Item;
}

export interface CoverCandidate {
  title: string;
  image: string;
}

export interface PlannedList {
  title: string;
  type: ListType;
  isPublic: boolean;
  action: "create" | "update";
  /** Set when the list already exists on the account. */
  listId?: string;
  /** Category title (as on the account, or as written in the spec) -> existing id, if any. */
  categories: Map<string, string | undefined>;
  items: PlannedItem[];
  /** Keys used to skip duplicates: catalog ids and normalized titles already on the list. */
  existingKeys: Set<string>;
  /** Resolved visual config (description, cover, banner, color, emoji) to apply. */
  visuals: ListVisuals;
  /** Existing visuals currently saved on the account (when updating an existing list). */
  existingVisuals?: ListVisuals;
  /** True when the spec specifies visual fields that should be written/updated on the list. */
  updateVisuals: boolean;
  /** Poster/artwork candidates collected from items for 1-click cover/banner selection in Review. */
  coverCandidates: CoverCandidate[];
}

export interface Plan {
  lists: PlannedList[];
  visualShape: ListVisualShape;
  skippedSearches: number;
}

export type ProgressFn = (message: string) => void;

export interface BuildPlanOptions {
  onProgress?: ProgressFn;
  signal?: AbortSignal;
  /** When true, existing items whose note/rating/link/image/category differ are planned as "update". */
  updateExisting?: boolean;
  /** When true (default), new lists without an explicit cover automatically pick a poster from items. */
  autoCover?: boolean;
}

export function itemKeys(entry: { title: string; similarityKey?: string | null }): string[] {
  const keys = [`title:${normalizeTitle(entry.title)}`];
  if (entry.similarityKey) keys.push(`id:${entry.similarityKey}`);
  return keys;
}

export function itemCategories(item: NormalizedItem): string[] {
  const out: string[] = [];
  if (item.category) out.push(item.category);
  for (const extra of item.categories ?? []) {
    if (!out.some((c) => normalizeTitle(c) === normalizeTitle(extra))) out.push(extra);
  }
  return out;
}

/** Reads the account and resolves every item, without writing anything. */
export async function buildPlan(
  client: HypelistClient,
  spec: Spec,
  optionsOrProgress?: ProgressFn | BuildPlanOptions,
): Promise<Plan> {
  const options: BuildPlanOptions =
    typeof optionsOrProgress === "function"
      ? { onProgress: optionsOrProgress }
      : (optionsOrProgress ?? {});
  const autoCover = options.autoCover ?? true;

  options.onProgress?.("Loading your lists…");
  const myLists = await client.myLists(options.signal);
  const visualShape = inferVisualShape(myLists);
  const lists: PlannedList[] = [];
  let skippedSearches = 0;

  for (const listSpec of spec.lists) {
    const existing = myLists.find(
      (list) =>
        normalizeTitle(list.title) === normalizeTitle(listSpec.title) &&
        fromApiListType(list.type) === listSpec.type,
    );
    const existingItems: Item[] = existing ? await client.items(existing.uid, options.signal) : [];
    const existingCategories = existing
      ? await client.categories(existing.uid, options.signal)
      : [];
    const existingVisuals = existing ? extractListVisuals(existing) : undefined;

    const categories = new Map<string, string | undefined>();
    for (const name of listCategoryNames(listSpec)) {
      const found = existingCategories.find(
        (c) => normalizeTitle(c.title) === normalizeTitle(name),
      );
      categories.set(found?.title ?? name, found?.id);
    }

    const existingByKey = new Map<string, Item>();
    const existingKeys = new Set<string>();
    for (const entry of existingItems) {
      for (const key of itemKeys(entry)) {
        existingKeys.add(key);
        if (!existingByKey.has(key)) existingByKey.set(key, entry);
      }
    }

    const seen = new Set(existingKeys);
    const items: PlannedItem[] = [];
    const coverCandidates: CoverCandidate[] = [];
    const seenImages = new Set<string>();

    const addCandidate = (title: string, image?: string | null) => {
      const clean = image?.trim();
      if (!clean || !isSafeHttpUrl(clean) || seenImages.has(clean)) return;
      seenImages.add(clean);
      coverCandidates.push({ title, image: clean });
    };

    for (const item of listItems(listSpec)) {
      const canonicalCategory = item.category
        ? [...categories.keys()].find(
            (c) => normalizeTitle(c) === normalizeTitle(item.category as string),
          )
        : undefined;
      const normalized = canonicalCategory ? { ...item, category: canonicalCategory } : item;

      // Anti-ban optimization: skip catalog search if already matched in existingKeys (exact title or pinned ID).
      const preMatchKey = findExistingKey(normalized, existingByKey);
      if (preMatchKey) {
        const existingItem = existingByKey.get(preMatchKey);
        skippedSearches += 1;
        options.onProgress?.(`${listSpec.title}: ${normalized.title}`);
        if (existingItem?.image) addCandidate(existingItem.title, existingItem.image);
        if (normalized.image) addCandidate(normalized.title, normalized.image);

        const resolvedCatIds = resolveKnownCategoryIds(normalized, categories);
        const hasDiff =
          options.updateExisting && existingItem
            ? Boolean(buildItemPatch(normalized, existingItem, resolvedCatIds))
            : false;

        items.push({
          item: normalized,
          resolution: { kind: "free" },
          action: hasDiff ? "update" : "exists",
          ...(existingItem ? { existingItem } : {}),
        });
        continue;
      }

      options.onProgress?.(`${listSpec.title}: ${normalized.title}`);
      const resolution = await resolveItem(client, normalized, listSpec.type, options.signal);
      const keys =
        resolution.kind === "matched"
          ? itemKeys({ title: resolution.hit.title, similarityKey: resolution.hit.similarityKey })
          : itemKeys(normalized);

      if (normalized.image) addCandidate(normalized.title, normalized.image);
      if (resolution.kind === "matched" && resolution.hit.image) {
        addCandidate(resolution.hit.title, resolution.hit.image);
      }

      const matchedExistingKey = keys.find((key) => existingByKey.has(key));
      const duplicateInRun = !matchedExistingKey && keys.some((key) => seen.has(key));
      for (const key of keys) seen.add(key);

      if (matchedExistingKey) {
        const existingItem = existingByKey.get(matchedExistingKey);
        const resolvedCatIds = resolveKnownCategoryIds(normalized, categories);
        const hasDiff =
          options.updateExisting && existingItem
            ? Boolean(buildItemPatch(normalized, existingItem, resolvedCatIds))
            : false;
        items.push({
          item: normalized,
          resolution,
          action: hasDiff ? "update" : "exists",
          ...(existingItem ? { existingItem } : {}),
        });
      } else {
        items.push({
          item: normalized,
          resolution,
          action: duplicateInRun ? "exists" : "add",
        });
      }
    }

    const requested = normalizeListVisuals(listSpec);
    const visuals = resolveListVisuals(requested, coverCandidates, !existing && autoCover);
    const updateVisuals = existing
      ? hasVisualChanges(visuals, existingVisuals)
      : hasAnyVisuals(visuals);

    lists.push({
      title: existing?.title ?? listSpec.title,
      type: listSpec.type,
      isPublic: listSpec.public,
      action: existing ? "update" : "create",
      ...(existing ? { listId: existing.uid } : {}),
      categories,
      items,
      existingKeys,
      visuals,
      ...(existingVisuals ? { existingVisuals } : {}),
      updateVisuals,
      coverCandidates,
    });
  }
  return { lists, visualShape, skippedSearches };
}

function findExistingKey(
  item: NormalizedItem,
  existingByKey: Map<string, Item>,
): string | undefined {
  if (item.match !== "auto" && item.match !== "none") {
    const idKey = `id:${item.match}`;
    if (existingByKey.has(idKey)) return idKey;
  }
  const titleKey = `title:${normalizeTitle(item.title)}`;
  if (existingByKey.has(titleKey)) return titleKey;
  return undefined;
}

function resolveKnownCategoryIds(
  item: NormalizedItem,
  categories: Map<string, string | undefined>,
): string[] {
  const ids: string[] = [];
  for (const name of itemCategories(item)) {
    for (const [catName, catId] of categories) {
      if (catId && normalizeTitle(catName) === normalizeTitle(name)) {
        ids.push(catId);
      }
    }
  }
  return ids;
}

function resolveListVisuals(
  requested: NormalizedListVisuals,
  candidates: CoverCandidate[],
  fallbackAutoCover: boolean,
): ListVisuals {
  const visuals: ListVisuals = {
    ...(requested.description ? { description: requested.description } : {}),
    ...(requested.coverImage ? { coverImage: requested.coverImage } : {}),
    ...(requested.bannerImage ? { bannerImage: requested.bannerImage } : {}),
    ...(requested.color ? { color: requested.color } : {}),
    ...(requested.emoji ? { emoji: requested.emoji } : {}),
    ...(requested.style ? { style: requested.style } : {}),
    ...(requested.layout ? { layout: requested.layout } : {}),
    ...(requested.ranked !== undefined ? { ranked: requested.ranked } : {}),
  };

  const wantAutoCover =
    requested.coverMode === "auto" ||
    (fallbackAutoCover && !visuals.coverImage && requested.coverMode !== "custom");

  // If user gave a custom banner URL without a custom cover, use it as the cover/header too.
  if (
    requested.bannerMode === "custom" &&
    visuals.bannerImage &&
    requested.coverMode !== "custom"
  ) {
    visuals.coverImage = visuals.bannerImage;
  } else if (wantAutoCover && !visuals.coverImage && candidates[0]) {
    visuals.coverImage = candidates[0].image;
  }

  if (requested.bannerMode === "same" && !visuals.bannerImage && visuals.coverImage) {
    visuals.bannerImage = visuals.coverImage;
  } else if (requested.bannerMode === "auto" && !visuals.bannerImage) {
    const pick = visuals.coverImage ? { image: visuals.coverImage } : candidates[0];
    if (pick) visuals.bannerImage = pick.image;
  }

  return visuals;
}

function hasAnyVisuals(v: ListVisuals): boolean {
  return Boolean(
    v.description ||
      v.coverImage ||
      v.bannerImage ||
      v.color ||
      v.emoji ||
      v.style ||
      (v.layout && v.layout !== "list") ||
      v.ranked ||
      v.rawCover,
  );
}

function hasVisualChanges(next: ListVisuals, current?: ListVisuals): boolean {
  if (!hasAnyVisuals(next)) return false;
  if (!current) return true;
  if (next.description && next.description !== current.description) return true;
  if (next.coverImage && next.coverImage !== current.coverImage) return true;
  if (next.bannerImage && next.bannerImage !== current.bannerImage) return true;
  if (next.color && next.color !== current.color) return true;
  if (next.emoji && next.emoji !== current.emoji) return true;
  if (next.style && next.style !== current.style) return true;
  if (next.layout && next.layout !== current.layout) return true;
  if (next.ranked !== undefined && next.ranked !== current.ranked) return true;
  return false;
}

export interface PlanStats {
  adds: number;
  updates: number;
  exists: number;
  newLists: number;
  publicCreates: number;
  visualUpdates: number;
  writeOps: number;
  isLargeBatch: boolean;
}

export function planStats(plan: Plan): PlanStats {
  let adds = 0;
  let updates = 0;
  let exists = 0;
  let newLists = 0;
  let publicCreates = 0;
  let visualUpdates = 0;
  let writeOps = 0;

  for (const list of plan.lists) {
    if (list.action === "create") {
      newLists += 1;
      writeOps += 1;
      if (list.isPublic) publicCreates += 1;
    } else if (list.updateVisuals) {
      visualUpdates += 1;
      writeOps += 1;
    }
    const missingCats = [...list.categories].filter(([, id]) => !id).length;
    if (missingCats > 0) writeOps += 1;

    for (const item of list.items) {
      if (item.action === "add") {
        adds += 1;
        writeOps += 1;
      } else if (item.action === "update") {
        updates += 1;
        writeOps += 1;
      } else {
        exists += 1;
      }
    }
  }

  return {
    adds,
    updates,
    exists,
    newLists,
    publicCreates,
    visualUpdates,
    writeOps,
    isLargeBatch:
      adds + updates > SAFE_BATCH_ITEMS_THRESHOLD || plan.lists.length > SAFE_BATCH_LISTS_THRESHOLD,
  };
}

/** JSON-friendly view of a plan, shared by `plan --json` and CLI summaries. */
export function summarizePlan(plan: Plan) {
  return plan.lists.map((list) => ({
    title: list.title,
    type: list.type,
    action: list.action,
    listId: list.listId ?? null,
    visuals: list.visuals,
    newCategories: [...list.categories].filter(([, id]) => !id).map(([title]) => title),
    items: list.items.map(({ item, resolution, action }) => ({
      title: item.title,
      category: item.category ?? null,
      action,
      match:
        resolution.kind === "matched"
          ? {
              status: resolution.confident ? "matched" : "uncertain",
              title: resolution.hit.title,
              subtitle: resolution.hit.subtitle ?? null,
              id: resolution.hit.similarityKey,
            }
          : { status: resolution.kind },
      alternatives:
        resolution.kind === "free" || (resolution.kind === "matched" && resolution.confident)
          ? []
          : resolution.candidates.slice(0, 5).map((hit) => ({
              title: hit.title,
              subtitle: hit.subtitle ?? null,
              id: hit.similarityKey,
            })),
    })),
  }));
}
