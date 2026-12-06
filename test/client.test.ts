import { describe, expect, it, vi } from "vitest";
import {
  buildRichListFields,
  HypelistApiError,
  HypelistClient,
  parseRetryAfterMs,
} from "../src/api/client.ts";
import { inferVisualShape, type ListSummary } from "../src/api/schemas.ts";

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

describe("HypelistClient anti-ban & resilience", () => {
  it("caches catalog search responses within the session", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async () =>
      jsonResponse({
        data: [
          {
            similarityKey: "438631",
            origin: "tmdb",
            title: "Dune",
            subtitle: "2021",
            type: "Movies",
          },
        ],
      }),
    );
    const client = new HypelistClient(
      { get: async () => ({ token: "tok", uid: "u1" }) },
      { minIntervalMs: 0, fetchImpl: fetchMock },
    );

    const first = await client.search("Dune", { type: "movies" });
    const second = await client.search("  dune  ", { type: "movies" });
    expect(first).toHaveLength(1);
    expect(second).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("immediately trips fatal circuit breaker on 403 / Cloudflare HTML without retrying", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response("<html><title>Attention Required! | Cloudflare</title></html>", {
        status: 403,
        headers: { "content-type": "text/html" },
      }),
    );
    const client = new HypelistClient(
      { get: async () => ({ token: "tok", uid: "u1" }) },
      { minIntervalMs: 0, cooldownMs: 60_000, fetchImpl: fetchMock },
    );

    await expect(client.myLists()).rejects.toMatchObject({
      name: "HypelistApiError",
      status: 403,
      kind: "blocked",
      fatal: true,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(client.cooldownRemainingMs()).toBeGreaterThan(0);

    // Subsequent call is blocked locally by cooldown without hitting network.
    await expect(client.myLists()).rejects.toMatchObject({
      kind: "rate_limited",
      fatal: true,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("trips circuit breaker on consecutive 429s and honors Retry-After parsing", async () => {
    expect(parseRetryAfterMs("12")).toBe(12_000);

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(async () =>
        jsonResponse({ message: "Too many requests" }, 429, { "retry-after": "0" }),
      );
    const client = new HypelistClient(
      { get: async () => ({ token: "tok", uid: "u1" }) },
      { minIntervalMs: 0, cooldownMs: 30_000, fetchImpl: fetchMock, random: () => 0 },
    );

    await expect(client.myLists()).rejects.toMatchObject({
      status: 429,
      kind: "rate_limited",
      fatal: true,
    });
    // At most 2 attempts before circuit breaker trips.
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(client.cooldownRemainingMs()).toBeGreaterThan(0);
  });

  it("does not repeat 401 when auth refresh returns the exact same stale token", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse({ message: "Unauthorized" }, 401));
    const auth = { get: vi.fn(async () => ({ token: "same-token", uid: "u1" })) };
    const client = new HypelistClient(auth, { minIntervalMs: 0, fetchImpl: fetchMock });

    await expect(client.myLists()).rejects.toMatchObject({
      status: 401,
      kind: "auth",
      fatal: true,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(auth.get).toHaveBeenCalledWith(true);
  });

  it("cancels immediately when AbortSignal is aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    const fetchMock = vi.fn<typeof fetch>();
    const client = new HypelistClient(
      { get: async () => ({ token: "tok", uid: "u1" }) },
      { minIntervalMs: 0, fetchImpl: fetchMock },
    );

    await expect(client.myLists(controller.signal)).rejects.toBeInstanceOf(HypelistApiError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends clean Hypelist cover/dominantColor/settings on createList and gracefully falls back on 400", async () => {
    const bodies: unknown[] = [];
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (_url, init) => {
      const parsed = JSON.parse(String(init?.body ?? "{}"));
      bodies.push(parsed);
      if (bodies.length <= 2) {
        return jsonResponse({ errorMessage: "validation error" }, 400);
      }
      return jsonResponse({
        data: { id: "list-1", title: "Cinema", type: "Movies", isPublic: false },
      });
    });

    const client = new HypelistClient(
      { get: async () => ({ token: "tok", uid: "u1" }) },
      { minIntervalMs: 0, fetchImpl: fetchMock },
    );

    const created = await client.createList({
      title: "Cinema",
      type: "Movies",
      isPublic: false,
      visuals: {
        description: "Sci-fi",
        coverImage: "https://cdn.example.com/a.jpg",
        color: "#111827",
        layout: "tier",
      },
    });

    expect(created.id).toBe("list-1");
    expect(created.visualFallbackWarning).toBeTruthy();
    expect(bodies[0]).toMatchObject({
      description: "Sci-fi",
      dominantColor: "#111827",
      settings: { view: "tiers", sort: "categories" },
      cover: {
        image: "https://cdn.example.com/a.jpg",
      },
    });
    // Stage 1 fallback retries clean cover + description without settings/dominantColor
    expect(bodies[1]).toMatchObject({
      description: "Sci-fi",
      cover: { image: "https://cdn.example.com/a.jpg" },
    });
    // Stage 2 fallback retries minimal payload
    expect(bodies[2]).toMatchObject({ cover: {} });
  });

  it("infers cover/banner keys dynamically from existing account lists", () => {
    const existing: ListSummary[] = [
      {
        uid: "l1",
        title: "Existing",
        type: "Movies",
        description: "My films",
        cover: { imageUrl: "https://cdn.example.com/1.jpg", backgroundColor: "#000", icon: "🎞️" },
        bannerImage: "https://cdn.example.com/b.jpg",
      },
    ];
    const shape = inferVisualShape(existing);
    expect(shape).toMatchObject({
      coverImageKey: "imageUrl",
      coverColorKey: "backgroundColor",
      coverEmojiKey: "icon",
      topLevelBannerKey: "bannerImage",
    });

    const built = buildRichListFields(
      {
        description: "Test",
        coverImage: "https://cdn.example.com/new.jpg",
        bannerImage: "https://cdn.example.com/ban.jpg",
        color: "#222",
        emoji: "🔥",
      },
      shape,
    );
    expect(built.cover).toEqual({
      imageUrl: "https://cdn.example.com/new.jpg",
      backgroundColor: "#222",
      icon: "🔥",
    });
    expect(built.extra).toEqual({
      description: "Test",
      bannerImage: "https://cdn.example.com/ban.jpg",
    });
  });
});
