import type { z } from "zod";
import { API_BASE, type ApiListType, LIST_TYPES, type SearchableType } from "./endpoints.ts";
import {
  type Category,
  CategorySchema,
  type CreatedList,
  CreatedListSchema,
  DEFAULT_VISUAL_SHAPE,
  type Item,
  ItemSchema,
  type ListSummary,
  ListSummarySchema,
  type ListVisualShape,
  type ListVisuals,
  type NewItemPayload,
  type SearchHit,
  SearchHitSchema,
  type UpdateItemPayload,
  type User,
  UserSchema,
} from "./schemas.ts";

export type ApiErrorKind =
  | "auth"
  | "rate_limited"
  | "blocked"
  | "aborted"
  | "validation"
  | "server"
  | "network";

export class HypelistApiError extends Error {
  readonly status: number;
  readonly kind: ApiErrorKind;
  readonly retryAfterMs?: number;
  /** True when continuing a batch would risk account suspension or cannot succeed. */
  readonly fatal: boolean;

  constructor(
    message: string,
    status: number,
    options: { kind?: ApiErrorKind; retryAfterMs?: number; fatal?: boolean } = {},
  ) {
    super(message);
    this.name = "HypelistApiError";
    this.status = status;
    this.kind = options.kind ?? (status >= 500 ? "server" : "validation");
    this.retryAfterMs = options.retryAfterMs;
    this.fatal = options.fatal ?? false;
  }
}

export interface AccessToken {
  token: string;
  uid: string;
}

/** Anything that can hand out a valid Hypelist access token (see extension/auth.ts). */
export interface AuthProvider {
  get(forceRefresh?: boolean): Promise<AccessToken>;
}

export type PacingProfile = "safe" | "moderate";

export interface PacingConfig {
  readMinMs: number;
  readMaxMs: number;
  writeMinMs: number;
  writeMaxMs: number;
  burstEveryWrites: number;
  burstPauseMinMs: number;
  burstPauseMaxMs: number;
}

export const PACING_PROFILES: Record<PacingProfile, PacingConfig> = {
  safe: {
    readMinMs: 450,
    readMaxMs: 900,
    writeMinMs: 1100,
    writeMaxMs: 2200,
    burstEveryWrites: 12,
    burstPauseMinMs: 3500,
    burstPauseMaxMs: 6500,
  },
  moderate: {
    readMinMs: 280,
    readMaxMs: 550,
    writeMinMs: 650,
    writeMaxMs: 1200,
    burstEveryWrites: 20,
    burstPauseMinMs: 2000,
    burstPauseMaxMs: 3500,
  },
};

export interface CooldownStore {
  getUntil(): number;
  setUntil(timestampMs: number): void;
}

export interface ClientOptions {
  /** Pacing preset. Defaults to "safe" (human-like jitter + pauses). */
  profile?: PacingProfile;
  /** Override pacing directly (handy for tests). */
  pacing?: Partial<PacingConfig>;
  /** Legacy shorthand: sets both read/write min interval with zero jitter when 0. */
  minIntervalMs?: number;
  /** Default cooldown duration when circuit breaker trips on 429/403 (ms). */
  cooldownMs?: number;
  /** Optional persistent cooldown store (e.g. sessionStorage) so reloads keep cooling down. */
  cooldownStore?: CooldownStore;
  /** Custom fetch implementation (handy for tests). */
  fetchImpl?: typeof fetch;
  /** Custom RNG in [0, 1) for deterministic tests. */
  random?: () => number;
  /** Max retries for transient 429/5xx errors. Defaults to 2 (polite, never hammers). */
  maxRetries?: number;
}

export interface CreateListResult extends CreatedList {
  visualFallbackWarning?: string;
}

export interface VisualUpdateResult {
  applied: boolean;
  warning?: string;
}

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

const MAX_SEARCH_CACHE = 250;
const MAX_RETRY_AFTER_MS = 60_000;
const DEFAULT_COOLDOWN_MS = 5 * 60_000;

/** Maps spec layout values to Hypelist's real `settings.view` strings (e.g. "tier" -> "tiers"). */
export function toHypelistView(layout: ListVisuals["layout"]): string {
  switch (layout) {
    case "tier":
      return "tiers";
    case "grid":
      return "grid";
    case "shelf":
      return "shelf";
    default:
      return "list";
  }
}

export function buildRichListFields(
  visuals: ListVisuals | undefined,
  shape: ListVisualShape = DEFAULT_VISUAL_SHAPE,
): { cover: Record<string, unknown>; extra: Record<string, unknown>; hasVisuals: boolean } {
  if (!visuals) return { cover: {}, extra: {}, hasVisuals: false };

  const cover: Record<string, unknown> = visuals.rawCover ? { ...visuals.rawCover } : {};
  const extra: Record<string, unknown> = {};
  let hasVisuals = false;

  if (visuals.description?.trim()) {
    extra[shape.descriptionKey] = visuals.description.trim();
    hasVisuals = true;
  }

  const coverUrl = visuals.coverImage?.trim();
  const bannerUrl = visuals.bannerImage?.trim();
  // On Hypelist, `cover.image` renders both the top banner header and the sidebar cover.
  // If no separate banner slot exists on the API, prefer an explicit bannerImage when coverImage isn't set.
  const primaryImage = coverUrl || bannerUrl;
  if (primaryImage) {
    cover[shape.coverImageKey] = primaryImage;
    hasVisuals = true;
  }

  if (visuals.color?.trim()) {
    if (shape.coverColorKey) {
      cover[shape.coverColorKey] = visuals.color.trim();
    } else if (shape.topLevelColorKey) {
      extra[shape.topLevelColorKey] = visuals.color.trim();
    }
    hasVisuals = true;
  }
  if (visuals.emoji?.trim() && shape.coverEmojiKey) {
    cover[shape.coverEmojiKey] = visuals.emoji.trim();
    hasVisuals = true;
  }
  if (visuals.style?.trim()) {
    cover.style = visuals.style.trim();
    hasVisuals = true;
  }

  if (bannerUrl) {
    if (shape.coverBannerKey) {
      cover[shape.coverBannerKey] = bannerUrl;
      hasVisuals = true;
    } else if (shape.topLevelBannerKey) {
      if (shape.bannerIsObject) {
        extra[shape.topLevelBannerKey] = { [shape.bannerImageKey ?? "image"]: bannerUrl };
      } else {
        extra[shape.topLevelBannerKey] = bannerUrl;
      }
      hasVisuals = true;
    } else if (!coverUrl) {
      cover[shape.coverImageKey] = bannerUrl;
      hasVisuals = true;
    }
  }

  const wantsLayout = Boolean(visuals.layout && visuals.layout !== "list");
  const wantsRanked = Boolean(visuals.ranked || visuals.layout === "ranked");
  if (wantsLayout || wantsRanked) {
    if (shape.usesSettingsView) {
      extra.settings = {
        view: toHypelistView(visuals.layout),
        sort: wantsRanked ? "rank" : "categories",
      };
    } else {
      if (wantsLayout && shape.layoutKey) extra[shape.layoutKey] = visuals.layout;
      if (wantsRanked) extra[shape.rankedKey ?? "isRanked"] = true;
    }
    hasVisuals = true;
  }

  return { cover, extra, hasVisuals };
}

export class HypelistClient {
  readonly #auth: AuthProvider;
  #profile: PacingProfile;
  #pacingOverride?: Partial<PacingConfig>;
  readonly #cooldownMs: number;
  readonly #cooldownStore?: CooldownStore;
  readonly #fetch: typeof fetch;
  readonly #random: () => number;
  readonly #maxRetries: number;

  #queue: Promise<void> = Promise.resolve();
  #lastRequestAt = 0;
  #writesSincePause = 0;
  #consecutive429 = 0;
  #cooldownUntil = 0;
  readonly #searchCache = new Map<string, SearchHit[]>();

  constructor(auth: AuthProvider, options: ClientOptions = {}) {
    this.#auth = auth;
    this.#profile = options.profile ?? "safe";
    if (options.pacing) {
      this.#pacingOverride = options.pacing;
    } else if (options.minIntervalMs !== undefined) {
      const n = Math.max(0, options.minIntervalMs);
      this.#pacingOverride = {
        readMinMs: n,
        readMaxMs: n,
        writeMinMs: n,
        writeMaxMs: n,
        burstEveryWrites: 0,
        burstPauseMinMs: 0,
        burstPauseMaxMs: 0,
      };
    }
    this.#cooldownMs = options.cooldownMs ?? DEFAULT_COOLDOWN_MS;
    this.#cooldownStore = options.cooldownStore;
    this.#fetch = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
    this.#random = options.random ?? Math.random;
    this.#maxRetries = options.maxRetries ?? 2;
    this.#cooldownUntil = options.cooldownStore?.getUntil() ?? 0;
  }

  get profile(): PacingProfile {
    return this.#profile;
  }

  setProfile(profile: PacingProfile): void {
    this.#profile = profile;
  }

  /** Remaining circuit-breaker cooldown in milliseconds (0 when ready). */
  cooldownRemainingMs(): number {
    const stored = this.#cooldownStore?.getUntil() ?? 0;
    const until = Math.max(this.#cooldownUntil, stored);
    this.#cooldownUntil = until;
    return Math.max(0, until - Date.now());
  }

  /** Clears session search cache (e.g. if user explicitly wants fresh catalog lookups). */
  clearSearchCache(): void {
    this.#searchCache.clear();
  }

  /** Estimate how long a batch of read/write calls will take under the current pacing profile. */
  estimateDurationSeconds(reads: number, writes: number): number {
    const p = this.#effectivePacing();
    const avgRead = (p.readMinMs + p.readMaxMs) / 2;
    const avgWrite = (p.writeMinMs + p.writeMaxMs) / 2;
    const bursts = p.burstEveryWrites > 0 ? Math.floor(writes / p.burstEveryWrites) : 0;
    const avgBurst = (p.burstPauseMinMs + p.burstPauseMaxMs) / 2;
    const totalMs = reads * (avgRead + 180) + writes * (avgWrite + 220) + bursts * avgBurst;
    return Math.max(1, Math.round(totalMs / 1000));
  }

  async uid(): Promise<string> {
    return (await this.#auth.get()).uid;
  }

  async me(signal?: AbortSignal): Promise<User> {
    const uid = await this.uid();
    return this.#parse(UserSchema, await this.request("GET", `/users/${uid}`, undefined, signal));
  }

  async myLists(signal?: AbortSignal): Promise<ListSummary[]> {
    const uid = await this.uid();
    const pageSize = 50;
    const all: ListSummary[] = [];
    for (let offset = 0; ; offset += pageSize) {
      const page = await this.request(
        "GET",
        `/v2/hypelists/hypelists/${uid}?limit=${pageSize}&offset=${offset}`,
        undefined,
        signal,
      );
      const parsed = this.#parse(ListSummarySchema.array(), page ?? []);
      all.push(...parsed);
      if (parsed.length < pageSize) return all;
    }
  }

  async createList(
    input: {
      title: string;
      type: ApiListType;
      isPublic: boolean;
      visuals?: ListVisuals;
      visualShape?: ListVisualShape;
    },
    signal?: AbortSignal,
  ): Promise<CreateListResult> {
    const { cover, extra, hasVisuals } = buildRichListFields(input.visuals, input.visualShape);
    const richBody = {
      type: input.type,
      title: input.title,
      isPublic: input.isPublic,
      cover,
      collaborators: [],
      ...extra,
    };

    try {
      const data = await this.request("POST", "/hypelists", richBody, signal);
      return this.#parse(CreatedListSchema, data);
    } catch (error) {
      // Graceful 2-stage fallback on 400/422:
      // 1) Try clean cover + description (dropping optional settings/dominantColor if rejected)
      // 2) Fall back to minimal verified payload so the user's sync never breaks.
      if (
        hasVisuals &&
        error instanceof HypelistApiError &&
        (error.status === 400 || error.status === 422)
      ) {
        const shape = input.visualShape ?? DEFAULT_VISUAL_SHAPE;
        const coreExtra: Record<string, unknown> = {};
        if (input.visuals?.description?.trim()) {
          coreExtra[shape.descriptionKey] = input.visuals.description.trim();
        }
        const hasExtraKeysBeyondCore = Object.keys(extra).length > Object.keys(coreExtra).length;

        if (
          hasExtraKeysBeyondCore &&
          (Object.keys(cover).length > 0 || Object.keys(coreExtra).length > 0)
        ) {
          try {
            const coreData = await this.request(
              "POST",
              "/hypelists",
              {
                type: input.type,
                title: input.title,
                isPublic: input.isPublic,
                cover,
                collaborators: [],
                ...coreExtra,
              },
              signal,
            );
            return this.#parse(CreatedListSchema, coreData);
          } catch (coreErr) {
            if (coreErr instanceof HypelistApiError && coreErr.fatal) throw coreErr;
          }
        }

        const fallbackData = await this.request(
          "POST",
          "/hypelists",
          {
            type: input.type,
            title: input.title,
            isPublic: input.isPublic,
            cover: {},
            collaborators: [],
          },
          signal,
        );
        const created = this.#parse(CreatedListSchema, fallbackData);
        return {
          ...created,
          visualFallbackWarning:
            "List created, but Hypelist rejected the cover/banner/description fields on creation.",
        };
      }
      throw error;
    }
  }

  /** Best-effort read of a single list's full detail object (for schema diagnostics). */
  async listDetail(listId: string, signal?: AbortSignal): Promise<Record<string, unknown> | null> {
    const candidates = [`/hypelists/hypelist/${listId}`, `/v2/hypelists/hypelist/${listId}`];
    for (const path of candidates) {
      try {
        const data = await this.request("GET", path, undefined, signal);
        if (data && typeof data === "object" && !Array.isArray(data)) {
          return data as Record<string, unknown>;
        }
      } catch (error) {
        if (error instanceof HypelistApiError && error.fatal) throw error;
        if (error instanceof HypelistApiError && (error.status === 404 || error.status === 405)) {
          continue;
        }
        throw error;
      }
    }
    return null;
  }

  /** Best-effort update of an existing list's description, cover, banner, layout, or visibility. */
  async updateList(
    listId: string,
    input: {
      title?: string;
      isPublic?: boolean;
      visuals?: ListVisuals;
      visualShape?: ListVisualShape;
    },
    signal?: AbortSignal,
  ): Promise<VisualUpdateResult> {
    const shape = input.visualShape ?? DEFAULT_VISUAL_SHAPE;
    const { cover, extra, hasVisuals } = buildRichListFields(input.visuals, shape);
    const body: Record<string, unknown> = { ...extra };
    if (input.title !== undefined) body.title = input.title;
    if (input.isPublic !== undefined) body.isPublic = input.isPublic;
    if (Object.keys(cover).length > 0) body.cover = cover;
    if (!hasVisuals && input.title === undefined && input.isPublic === undefined) {
      return { applied: false };
    }

    // Core fallback body (cover + description only) in case Hypelist rejects extra banner/layout keys.
    const coreBody: Record<string, unknown> = {};
    if (input.title !== undefined) coreBody.title = input.title;
    if (input.isPublic !== undefined) coreBody.isPublic = input.isPublic;
    if (input.visuals?.description?.trim()) {
      coreBody[shape.descriptionKey] = input.visuals.description.trim();
    }
    if (Object.keys(cover).length > 0) coreBody.cover = cover;
    const hasCoreFallback =
      Object.keys(coreBody).length > 0 && Object.keys(coreBody).length < Object.keys(body).length;

    const candidates: { method: "PATCH" | "PUT"; path: string }[] = [
      { method: "PATCH", path: `/hypelists/hypelist/${listId}` },
      { method: "PUT", path: `/hypelists/hypelist/${listId}` },
      { method: "PATCH", path: `/hypelists/${listId}` },
    ];
    let lastWarning: string | undefined;
    for (const { method, path } of candidates) {
      try {
        await this.request(method, path, body, signal);
        return { applied: true };
      } catch (error) {
        if (error instanceof HypelistApiError && error.fatal) throw error;
        if (error instanceof HypelistApiError && (error.status === 400 || error.status === 422)) {
          lastWarning = error.message;
          if (hasCoreFallback) {
            try {
              await this.request(method, path, coreBody, signal);
              return {
                applied: true,
                warning:
                  "Cover/description saved, but Hypelist rejected extra layout/color fields.",
              };
            } catch (fallbackErr) {
              if (fallbackErr instanceof HypelistApiError && fallbackErr.fatal) throw fallbackErr;
            }
          }
          continue;
        }
        if (error instanceof HypelistApiError && (error.status === 404 || error.status === 405)) {
          lastWarning = error.message;
          continue;
        }
        throw error;
      }
    }
    return {
      applied: false,
      warning: lastWarning ?? "Could not update list cover/description on this Hypelist endpoint.",
    };
  }

  /** Permanently deletes a list on the user's account, respecting write pacing and circuit breaker. */
  async deleteList(listId: string, signal?: AbortSignal): Promise<void> {
    await this.request("DELETE", `/hypelists/hypelist/${listId}`, undefined, signal);
  }

  async items(listId: string, signal?: AbortSignal): Promise<Item[]> {
    return this.#parse(
      ItemSchema.array(),
      (await this.request("GET", `/v2/hypelist-items/${listId}`, undefined, signal)) ?? [],
    );
  }

  async addItem(listId: string, payload: NewItemPayload, signal?: AbortSignal): Promise<void> {
    await this.request("POST", `/v2/hypelist-items/${listId}`, payload, signal);
  }

  /** Best-effort metadata update for an existing item (notes, rating, link, image, category). */
  async updateItem(
    listId: string,
    itemId: string,
    payload: UpdateItemPayload,
    signal?: AbortSignal,
  ): Promise<VisualUpdateResult> {
    const candidates = [`/v2/hypelist-items/${listId}/${itemId}`, `/v2/hypelist-items/${itemId}`];
    let lastWarning: string | undefined;
    for (const path of candidates) {
      try {
        await this.request("PATCH", path, payload, signal);
        return { applied: true };
      } catch (error) {
        if (error instanceof HypelistApiError && error.fatal) throw error;
        if (
          error instanceof HypelistApiError &&
          (error.status === 404 ||
            error.status === 405 ||
            error.status === 400 ||
            error.status === 422)
        ) {
          lastWarning = error.message;
          continue;
        }
        throw error;
      }
    }
    return {
      applied: false,
      warning: lastWarning ?? "Hypelist did not accept metadata update for this item.",
    };
  }

  async categories(listId: string, signal?: AbortSignal): Promise<Category[]> {
    const data = await this.request(
      "GET",
      `/hypelists/categoryAll/${listId}/user`,
      undefined,
      signal,
    );
    return this.#parse(CategorySchema.array(), data ?? []);
  }

  async createCategories(listId: string, titles: string[], signal?: AbortSignal): Promise<void> {
    if (titles.length === 0) return;
    await this.request("POST", "/hypelists/category", { titles, hypelistId: listId }, signal);
  }

  /** Catalog search (TMDB, ISBN, Spotify, IGDB, Google Places behind one endpoint), cached per session. */
  async search(
    term: string,
    options: {
      type?: SearchableType;
      limit?: number;
      bypassCache?: boolean;
      signal?: AbortSignal;
    } = {},
  ): Promise<SearchHit[]> {
    const limit = options.limit ?? 8;
    const cacheKey = `${options.type ?? "*"}:${limit}:${term.trim().toLowerCase()}`;
    if (!options.bypassCache) {
      const cached = this.#searchCache.get(cacheKey);
      if (cached) return cached;
    }

    const params = new URLSearchParams({ term, limit: String(limit), offset: "0" });
    if (options.type) params.set("type", LIST_TYPES[options.type]);
    const data = await this.request(
      "GET",
      `/hypelist-items/source/search?${params}`,
      undefined,
      options.signal,
    );
    const hits = this.#parse(SearchHitSchema.array(), data ?? []);

    if (this.#searchCache.size >= MAX_SEARCH_CACHE) {
      const oldest = this.#searchCache.keys().next().value;
      if (oldest !== undefined) this.#searchCache.delete(oldest);
    }
    this.#searchCache.set(cacheKey, hits);
    return hits;
  }

  async request(
    method: Method,
    path: string,
    body?: unknown,
    signal?: AbortSignal,
  ): Promise<unknown> {
    const cooldown = this.cooldownRemainingMs();
    if (cooldown > 0) {
      throw new HypelistApiError(
        `Safety cooldown active (${Math.ceil(cooldown / 1000)}s remaining) to protect your account.`,
        429,
        { kind: "rate_limited", retryAfterMs: cooldown, fatal: true },
      );
    }

    return this.#enqueue(async () => {
      let attempt = 0;
      let triedRefresh = false;
      let lastTokenSent: string | undefined;

      while (true) {
        throwIfAborted(signal);
        await this.#pace(method, signal);

        const { token, uid } = await this.#auth.get(triedRefresh);
        if (triedRefresh && token === lastTokenSent) {
          throw new HypelistApiError(
            "Session expired (401). Reload hypelist.com and sign in again.",
            401,
            { kind: "auth", fatal: true },
          );
        }
        lastTokenSent = token;

        const headers: Record<string, string> = {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
          uid,
        };
        if (body !== undefined) headers["Content-Type"] = "application/json";

        let res: Response;
        try {
          res = await this.#fetch(API_BASE + path, {
            method,
            headers,
            body: body === undefined ? undefined : JSON.stringify(body),
            signal,
          });
        } catch (err) {
          if (isAbortError(err) || signal?.aborted) {
            throw new HypelistApiError("Operation cancelled.", 0, { kind: "aborted", fatal: true });
          }
          if (attempt < this.#maxRetries) {
            attempt += 1;
            await sleepWithSignal(this.#backoffMs(attempt), signal);
            continue;
          }
          throw new HypelistApiError(
            `Network error calling ${method} ${path}: ${(err as Error).message}`,
            0,
            { kind: "network", fatal: false },
          );
        }

        const contentType = res.headers.get("content-type") ?? "";
        const rawText = await res.text();
        const json = parseJson(rawText);

        if (res.ok) {
          this.#consecutive429 = 0;
          if (method !== "GET") this.#writesSincePause += 1;
          return json?.data ?? null;
        }

        // Detect Cloudflare / WAF HTML blocks immediately -> fatal circuit breaker!
        if (isChallengeOrWafBlock(res.status, contentType, rawText, json)) {
          this.#tripCooldown(this.#cooldownMs);
          throw new HypelistApiError(
            `Request blocked by protection (${res.status}). Stopped immediately to keep your account safe.`,
            res.status,
            { kind: "blocked", retryAfterMs: this.#cooldownMs, fatal: true },
          );
        }

        const reason = sanitizeReason(
          json?.errorMessage || json?.message || res.statusText || "request failed",
        );

        // 401 Unauthorized: attempt refresh once, and only retry if token actually changed.
        if (res.status === 401) {
          if (!triedRefresh) {
            triedRefresh = true;
            continue;
          }
          throw new HypelistApiError(
            `Session expired (401): ${reason}. Reload hypelist.com and try again.`,
            401,
            { kind: "auth", fatal: true },
          );
        }

        // 403 Forbidden: never retry — stop batch immediately to avoid ban escalation.
        if (res.status === 403) {
          this.#tripCooldown(this.#cooldownMs);
          throw new HypelistApiError(
            `Access denied (403): ${reason}. Batch stopped to protect your account.`,
            403,
            { kind: "blocked", retryAfterMs: this.#cooldownMs, fatal: true },
          );
        }

        // 429 Too Many Requests: honor Retry-After; trip circuit breaker on repeated 429s.
        if (res.status === 429) {
          this.#consecutive429 += 1;
          const retryAfterMs = parseRetryAfterMs(res.headers.get("retry-after"));
          if (this.#consecutive429 >= 2 || attempt >= this.#maxRetries) {
            const cooldown = Math.max(this.#cooldownMs, retryAfterMs ?? 0);
            this.#tripCooldown(cooldown);
            throw new HypelistApiError(
              `Rate limit reached (429). Paused for ${Math.ceil(cooldown / 1000)}s to keep your account safe.`,
              429,
              { kind: "rate_limited", retryAfterMs: cooldown, fatal: true },
            );
          }
          attempt += 1;
          const waitMs = Math.min(
            MAX_RETRY_AFTER_MS,
            (retryAfterMs ?? this.#backoffMs(attempt) * 2) + Math.round(this.#random() * 1000),
          );
          await sleepWithSignal(waitMs, signal);
          continue;
        }

        // 5xx Server error: polite limited retry.
        if (res.status >= 500 && attempt < this.#maxRetries) {
          attempt += 1;
          await sleepWithSignal(this.#backoffMs(attempt), signal);
          continue;
        }

        throw new HypelistApiError(`${method} ${path} -> ${res.status}: ${reason}`, res.status, {
          kind: res.status >= 500 ? "server" : "validation",
          fatal: false,
        });
      }
    });
  }

  #effectivePacing(): PacingConfig {
    return { ...PACING_PROFILES[this.#profile], ...this.#pacingOverride };
  }

  #tripCooldown(durationMs: number): void {
    const until = Date.now() + durationMs;
    this.#cooldownUntil = Math.max(this.#cooldownUntil, until);
    this.#cooldownStore?.setUntil(this.#cooldownUntil);
  }

  #backoffMs(attempt: number): number {
    const p = this.#effectivePacing();
    if (p.readMaxMs === 0 && p.writeMaxMs === 0) return 0;
    const base = 1000 * 2 ** (attempt - 1);
    return base + Math.round(this.#random() * 500);
  }

  /** Serializes requests in this tab and, when supported, across tabs on the same origin. */
  #enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = async (): Promise<T> => {
      const locks = (globalThis.navigator as { locks?: LockManager } | undefined)?.locks;
      if (locks && typeof locks.request === "function") {
        return locks.request("hypelist-sync-pacing", () => task());
      }
      return task();
    };
    const next = this.#queue.then(run, run);
    this.#queue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  async #pace(method: Method, signal?: AbortSignal): Promise<void> {
    const p = this.#effectivePacing();
    const isWrite = method !== "GET";
    let delay = isWrite
      ? this.#jitter(p.writeMinMs, p.writeMaxMs)
      : this.#jitter(p.readMinMs, p.readMaxMs);

    if (isWrite && p.burstEveryWrites > 0 && this.#writesSincePause >= p.burstEveryWrites) {
      this.#writesSincePause = 0;
      delay += this.#jitter(p.burstPauseMinMs, p.burstPauseMaxMs);
    }

    const wait = this.#lastRequestAt === 0 ? 0 : this.#lastRequestAt + delay - Date.now();
    if (wait > 0) await sleepWithSignal(wait, signal);
    this.#lastRequestAt = Date.now();
  }

  #jitter(minMs: number, maxMs: number): number {
    if (maxMs <= minMs) return minMs;
    return Math.round(minMs + this.#random() * (maxMs - minMs));
  }

  #parse<S extends z.ZodType>(schema: S, data: unknown): z.output<S> {
    const result = schema.safeParse(data);
    if (!result.success) {
      throw new Error(
        `Unexpected response from Hypelist (the private API may have changed): ${result.error.message}`,
      );
    }
    return result.data;
  }
}

export function parseRetryAfterMs(header: string | null): number | undefined {
  if (!header) return undefined;
  const trimmed = header.trim();
  if (/^\d+$/.test(trimmed)) {
    return Math.max(0, Number(trimmed) * 1000);
  }
  const dateMs = Date.parse(trimmed);
  if (!Number.isNaN(dateMs)) {
    return Math.max(0, dateMs - Date.now());
  }
  return undefined;
}

function isChallengeOrWafBlock(
  status: number,
  contentType: string,
  rawText: string,
  json: unknown,
): boolean {
  if (json !== undefined) return false;
  if (status !== 403 && status !== 429 && status !== 503) return false;
  if (contentType.toLowerCase().includes("text/html")) return true;
  const lower = rawText.slice(0, 1000).toLowerCase();
  return (
    lower.includes("cloudflare") ||
    lower.includes("attention required") ||
    lower.includes("cf-ray") ||
    lower.includes("captcha")
  );
}

function sanitizeReason(text: string): string {
  return text
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [redacted]")
    .trim()
    .slice(0, 180);
}

function parseJson(
  text: string,
): { data?: unknown; errorMessage?: string; message?: string } | undefined {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function isAbortError(err: unknown): boolean {
  return err instanceof Error && (err.name === "AbortError" || err.name === "TimeoutError");
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new HypelistApiError("Operation cancelled.", 0, { kind: "aborted", fatal: true });
  }
}

function sleepWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) {
    throwIfAborted(signal);
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new HypelistApiError("Operation cancelled.", 0, { kind: "aborted", fatal: true }));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new HypelistApiError("Operation cancelled.", 0, { kind: "aborted", fatal: true }));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
