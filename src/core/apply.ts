import { type ApiErrorKind, HypelistApiError, type HypelistClient } from "../api/client.ts";
import { LIST_TYPES, listUrl } from "../api/endpoints.ts";
import { extractListVisuals, type SearchHit } from "../api/schemas.ts";
import { buildItemPatch, buildItemPayload } from "./payload.ts";
import {
  itemCategories,
  itemKeys,
  type Plan,
  type PlannedItem,
  type PlannedList,
  type ProgressFn,
} from "./plan.ts";
import { normalizeTitle } from "./resolve.ts";

export type Decision = { use: SearchHit } | { free: true } | { skip: true };

/** Called for uncertain or missing matches. The default takes the best guess. */
export type DecideFn = (planned: PlannedItem, list: PlannedList) => Promise<Decision>;

export const bestGuess: DecideFn = async ({ resolution }) => {
  if (resolution.kind === "matched") return { use: resolution.hit };
  return { free: true };
};

export interface StopReason {
  kind: ApiErrorKind;
  message: string;
  retryAfterMs?: number;
}

export interface ApplyResult {
  title: string;
  listId: string;
  url: string;
  created: boolean;
  visualsUpdated: boolean;
  added: string[];
  updated: string[];
  skipped: string[];
  warnings: string[];
  failed: { title: string; error: string }[];
  stopped?: StopReason;
}

export async function applyPlan(
  client: HypelistClient,
  plan: Plan,
  options: { decide?: DecideFn; onProgress?: ProgressFn; signal?: AbortSignal } = {},
): Promise<ApplyResult[]> {
  const decide = options.decide ?? bestGuess;
  const results: ApplyResult[] = [];
  let fatalStop: StopReason | undefined;

  for (const list of plan.lists) {
    if (fatalStop) break;

    const result: ApplyResult = {
      title: list.title,
      listId: list.listId ?? "",
      url: list.listId ? listUrl(list.listId) : "",
      created: false,
      visualsUpdated: false,
      added: [],
      updated: [],
      skipped: [],
      warnings: [],
      failed: [],
    };

    try {
      let listId = list.listId;
      if (!listId) {
        options.onProgress?.(`Creating list "${list.title}"`);
        const created = await client.createList(
          {
            title: list.title,
            type: LIST_TYPES[list.type],
            isPublic: list.isPublic,
            visuals: list.visuals,
            visualShape: plan.visualShape,
          },
          options.signal,
        );
        listId = created.id;
        result.created = true;
        const returnedVisuals = extractListVisuals({ uid: created.id, ...created });
        const wantedVisualPatch =
          list.updateVisuals &&
          (Boolean(created.visualFallbackWarning) ||
            Boolean(list.visuals.coverImage && !returnedVisuals.coverImage) ||
            Boolean(list.visuals.bannerImage && !returnedVisuals.bannerImage));

        if (wantedVisualPatch) {
          options.onProgress?.(`Applying cover/banner for "${list.title}"`);
          const visResult = await client.updateList(
            listId,
            { visuals: list.visuals, visualShape: plan.visualShape },
            options.signal,
          );
          if (visResult.applied) {
            result.visualsUpdated = true;
            if (visResult.warning) result.warnings.push(visResult.warning);
          } else {
            if (created.visualFallbackWarning) result.warnings.push(created.visualFallbackWarning);
            else if (visResult.warning) result.warnings.push(visResult.warning);
          }
        } else if (created.visualFallbackWarning) {
          result.warnings.push(created.visualFallbackWarning);
        } else if (list.updateVisuals) {
          result.visualsUpdated = true;
        }
      } else if (list.updateVisuals) {
        options.onProgress?.(`Updating cover/details for "${list.title}"`);
        const visResult = await client.updateList(
          listId,
          { visuals: list.visuals, visualShape: plan.visualShape },
          options.signal,
        );
        result.visualsUpdated = visResult.applied;
        if (visResult.warning) result.warnings.push(visResult.warning);
      }

      result.listId = listId;
      result.url = listUrl(listId);

      const categoryIds = await ensureCategories(client, listId, list.categories, options.signal);
      const seen = new Set(list.existingKeys);
      const isRanked = Boolean(list.visuals.ranked || list.visuals.layout === "ranked");
      let rankCounter = 0;

      for (const planned of list.items) {
        const { item } = planned;
        rankCounter += 1;

        if (planned.action === "exists") {
          result.skipped.push(item.title);
          continue;
        }

        if (planned.action === "update" && planned.existingItem) {
          const catIds = resolveItemCategoryIds(item, categoryIds);
          const patch = buildItemPatch(item, planned.existingItem, catIds);
          if (!patch) {
            result.skipped.push(item.title);
            continue;
          }
          try {
            options.onProgress?.(`${list.title}: updating ${item.title}`);
            const upd = await client.updateItem(
              listId,
              planned.existingItem.uid,
              patch,
              options.signal,
            );
            if (upd.applied) result.updated.push(item.title);
            else if (upd.warning) result.warnings.push(`${item.title}: ${upd.warning}`);
          } catch (error) {
            if (isFatalStop(error)) {
              fatalStop = toStopReason(error);
              result.stopped = fatalStop;
              break;
            }
            result.failed.push({ title: item.title, error: (error as Error).message });
          }
          continue;
        }

        const decision = await decide(planned, list);
        if ("skip" in decision) {
          result.skipped.push(item.title);
          continue;
        }
        const hit = "use" in decision ? decision.use : undefined;
        const keys = itemKeys(hit ? { title: hit.title, similarityKey: hit.similarityKey } : item);
        if (keys.some((key) => seen.has(key))) {
          result.skipped.push(item.title);
          continue;
        }
        const catIds = resolveItemCategoryIds(item, categoryIds);
        try {
          options.onProgress?.(`${list.title}: adding ${hit?.title ?? item.title}`);
          await client.addItem(
            listId,
            buildItemPayload(item, hit, list.type, catIds, {
              ...(list.visuals.layout ? { layout: list.visuals.layout } : {}),
              ...(isRanked ? { rank: rankCounter } : {}),
            }),
            options.signal,
          );
          for (const key of keys) seen.add(key);
          result.added.push(hit?.title ?? item.title);
        } catch (error) {
          // Anti-ban circuit breaker: NEVER keep hammering remaining items after 429/403/401/abort!
          if (isFatalStop(error)) {
            fatalStop = toStopReason(error);
            result.stopped = fatalStop;
            break;
          }
          result.failed.push({ title: item.title, error: (error as Error).message });
        }
      }
    } catch (error) {
      if (isFatalStop(error)) {
        fatalStop = toStopReason(error);
        result.stopped = fatalStop;
      } else {
        result.failed.push({ title: list.title, error: (error as Error).message });
      }
    }

    results.push(result);
  }
  return results;
}

function resolveItemCategoryIds(
  item: PlannedItem["item"],
  categoryIds: Map<string, string>,
): string[] {
  const ids: string[] = [];
  for (const name of itemCategories(item)) {
    const id = categoryIds.get(normalizeTitle(name));
    if (id) ids.push(id);
  }
  return ids;
}

function isFatalStop(error: unknown): error is HypelistApiError {
  return error instanceof HypelistApiError && error.fatal;
}

function toStopReason(error: HypelistApiError): StopReason {
  return {
    kind: error.kind,
    message: error.message,
    ...(error.retryAfterMs !== undefined ? { retryAfterMs: error.retryAfterMs } : {}),
  };
}

/** Creates the missing categories and returns normalized title -> id for all of them. */
async function ensureCategories(
  client: HypelistClient,
  listId: string,
  wanted: Map<string, string | undefined>,
  signal?: AbortSignal,
): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  const missing: string[] = [];
  for (const [title, id] of wanted) {
    if (id) ids.set(normalizeTitle(title), id);
    else missing.push(title);
  }
  if (missing.length === 0) return ids;
  await client.createCategories(listId, missing, signal);
  for (const category of await client.categories(listId, signal)) {
    const key = normalizeTitle(category.title);
    if (!ids.has(key)) ids.set(key, category.id);
  }
  return ids;
}
