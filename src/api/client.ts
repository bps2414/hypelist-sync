import pRetry, { AbortError } from "p-retry";
import type { z } from "zod";
import { API_BASE, type ApiListType, LIST_TYPES, type SearchableType } from "./endpoints.ts";
import {
  type Category,
  CategorySchema,
  type CreatedList,
  CreatedListSchema,
  type Item,
  ItemSchema,
  type ListSummary,
  ListSummarySchema,
  type NewItemPayload,
  type SearchHit,
  SearchHitSchema,
  type User,
  UserSchema,
} from "./schemas.ts";

export class HypelistApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "HypelistApiError";
    this.status = status;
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

export interface ClientOptions {
  /** Minimum gap between requests. Keeps the tool polite toward a private API. */
  minIntervalMs?: number;
}

type Method = "GET" | "POST" | "PATCH" | "DELETE";

export class HypelistClient {
  readonly #auth: AuthProvider;
  readonly #minIntervalMs: number;
  #lastRequestAt = 0;

  constructor(auth: AuthProvider, options: ClientOptions = {}) {
    this.#auth = auth;
    this.#minIntervalMs = options.minIntervalMs ?? 250;
  }

  async uid(): Promise<string> {
    return (await this.#auth.get()).uid;
  }

  async me(): Promise<User> {
    const uid = await this.uid();
    return this.#parse(UserSchema, await this.request("GET", `/users/${uid}`));
  }

  async myLists(): Promise<ListSummary[]> {
    const uid = await this.uid();
    const pageSize = 50;
    const all: ListSummary[] = [];
    for (let offset = 0; ; offset += pageSize) {
      const page = await this.request(
        "GET",
        `/v2/hypelists/hypelists/${uid}?limit=${pageSize}&offset=${offset}`,
      );
      const parsed = this.#parse(ListSummarySchema.array(), page ?? []);
      all.push(...parsed);
      if (parsed.length < pageSize) return all;
    }
  }

  async createList(input: {
    title: string;
    type: ApiListType;
    isPublic: boolean;
  }): Promise<CreatedList> {
    const data = await this.request("POST", "/hypelists", {
      type: input.type,
      title: input.title,
      isPublic: input.isPublic,
      cover: {},
      collaborators: [],
    });
    return this.#parse(CreatedListSchema, data);
  }

  async deleteList(listId: string): Promise<void> {
    await this.request("DELETE", `/hypelists/hypelist/${listId}`);
  }

  async items(listId: string): Promise<Item[]> {
    return this.#parse(
      ItemSchema.array(),
      (await this.request("GET", `/v2/hypelist-items/${listId}`)) ?? [],
    );
  }

  async addItem(listId: string, payload: NewItemPayload): Promise<void> {
    await this.request("POST", `/v2/hypelist-items/${listId}`, payload);
  }

  async categories(listId: string): Promise<Category[]> {
    const data = await this.request("GET", `/hypelists/categoryAll/${listId}/user`);
    return this.#parse(CategorySchema.array(), data ?? []);
  }

  async createCategories(listId: string, titles: string[]): Promise<void> {
    if (titles.length === 0) return;
    await this.request("POST", "/hypelists/category", { titles, hypelistId: listId });
  }

  /** Catalog search (TMDB, ISBN, Spotify, IGDB, Google Places behind one endpoint). */
  async search(
    term: string,
    options: { type?: SearchableType; limit?: number } = {},
  ): Promise<SearchHit[]> {
    const params = new URLSearchParams({ term, limit: String(options.limit ?? 8), offset: "0" });
    if (options.type) params.set("type", LIST_TYPES[options.type]);
    const data = await this.request("GET", `/hypelist-items/source/search?${params}`);
    return this.#parse(SearchHitSchema.array(), data ?? []);
  }

  async request(method: Method, path: string, body?: unknown): Promise<unknown> {
    let forceRefresh = false;
    return pRetry(
      async () => {
        await this.#throttle();
        const { token, uid } = await this.#auth.get(forceRefresh);
        const headers: Record<string, string> = {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
          uid,
        };
        if (body !== undefined) headers["Content-Type"] = "application/json";
        const res = await fetch(API_BASE + path, {
          method,
          headers,
          body: body === undefined ? undefined : JSON.stringify(body),
        });
        const json = parseJson(await res.text());
        if (res.ok) return json?.data ?? null;

        const reason = json?.errorMessage || json?.message || res.statusText || "request failed";
        const error = new HypelistApiError(
          `${method} ${path} -> ${res.status}: ${reason}`,
          res.status,
        );
        if (res.status === 401 && !forceRefresh) {
          forceRefresh = true;
          throw error;
        }
        if (res.status === 429 || res.status >= 500) throw error;
        throw new AbortError(error);
      },
      { retries: 4, minTimeout: 500, factor: 2 },
    );
  }

  async #throttle(): Promise<void> {
    const wait = this.#lastRequestAt + this.#minIntervalMs - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    this.#lastRequestAt = Date.now();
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

function parseJson(
  text: string,
): { data?: unknown; errorMessage?: string; message?: string } | undefined {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
