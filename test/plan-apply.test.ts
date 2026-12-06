import { describe, expect, it, vi } from "vitest";
import { HypelistClient } from "../src/api/client.ts";
import { applyPlan } from "../src/core/apply.ts";
import { exportList } from "../src/core/export.ts";
import { buildPlan, planStats } from "../src/core/plan.ts";
import { parseSpecYaml } from "../src/core/spec.ts";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("buildPlan + applyPlan + exportList", () => {
  it("skips catalog search for items already on an existing list and auto-picks cover for new lists", async () => {
    const calls: string[] = [];
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (input) => {
      const url = String(input);
      calls.push(url);
      if (url.includes("/v2/hypelists/hypelists/")) {
        return jsonResponse({
          data: [{ uid: "existing-1", title: "Watched", type: "Movies", isPublic: false }],
        });
      }
      if (url.includes("/v2/hypelist-items/existing-1")) {
        return jsonResponse({
          data: [{ uid: "i1", title: "The Matrix", similarityKey: "603", rate: 45 }],
        });
      }
      if (url.includes("/hypelists/categoryAll/")) {
        return jsonResponse({ data: [] });
      }
      if (url.includes("/hypelist-items/source/search")) {
        return jsonResponse({
          data: [
            {
              similarityKey: "438631",
              origin: "tmdb",
              title: "Dune",
              subtitle: "2021 • Sci-Fi",
              image: "https://image.tmdb.org/t/p/original/dune.jpg",
              type: "Movies",
              itemType: "movie",
            },
          ],
        });
      }
      return jsonResponse({ data: null });
    });

    const client = new HypelistClient(
      { get: async () => ({ token: "tok", uid: "u1" }) },
      { minIntervalMs: 0, fetchImpl: fetchMock },
    );

    const spec = parseSpecYaml(`
lists:
  - title: Watched
    type: movies
    items:
      - The Matrix
  - title: Sci-Fi Picks
    type: movies
    description: Great sci-fi
    cover: auto
    items:
      - Dune (2021)
`);

    const plan = await buildPlan(client, spec);
    expect(plan.skippedSearches).toBe(1);
    expect(plan.lists[0]?.items[0]?.action).toBe("exists");
    expect(plan.lists[1]?.visuals.coverImage).toBe("https://image.tmdb.org/t/p/original/dune.jpg");
    expect(plan.lists[1]?.coverCandidates).toHaveLength(1);
    expect(planStats(plan)).toMatchObject({ adds: 1, exists: 1, newLists: 1 });
  });

  it("stops the entire batch immediately when a fatal 403/429 occurs during applyPlan", async () => {
    let postCount = 0;
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (input, init) => {
      const url = String(input);
      if (init?.method === "POST" && url.includes("/hypelists")) {
        return jsonResponse({ data: { id: "new-1", title: "Checklist", type: "Checklist" } });
      }
      if (init?.method === "POST" && url.includes("/v2/hypelist-items/new-1")) {
        postCount += 1;
        if (postCount === 1) return jsonResponse({ data: { id: "ok-1" } });
        return jsonResponse({ message: "Forbidden" }, 403);
      }
      if (url.includes("/v2/hypelists/hypelists/")) return jsonResponse({ data: [] });
      return jsonResponse({ data: [] });
    });

    const client = new HypelistClient(
      { get: async () => ({ token: "tok", uid: "u1" }) },
      { minIntervalMs: 0, cooldownMs: 60_000, fetchImpl: fetchMock },
    );

    const spec = parseSpecYaml(`
lists:
  - title: Checklist
    type: checklist
    items: [One, Two, Three, Four, Five]
`);
    const plan = await buildPlan(client, spec);
    const results = await applyPlan(client, plan);

    expect(results).toHaveLength(1);
    expect(results[0]?.added).toEqual(["One"]);
    expect(results[0]?.stopped?.kind).toBe("blocked");
    // Must NOT keep hammering items Three, Four, Five after item Two hit 403!
    expect(postCount).toBe(2);
  });

  it("follows up with PATCH when POST /hypelists returns without persisting banner/cover", async () => {
    const requests: { method: string; url: string; body?: unknown }[] = [];
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (input, init) => {
      const url = String(input);
      const method = String(init?.method ?? "GET");
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      requests.push({ method, url, body });

      if (url.includes("/v2/hypelists/hypelists/")) return jsonResponse({ data: [] });
      if (url.includes("/hypelist-items/source/search")) {
        return jsonResponse({
          data: [
            {
              similarityKey: "sp1",
              origin: "spotify",
              title: "Joji",
              subtitle: "Pop",
              image: "https://i.scdn.co/image/joji.jpg",
              type: "Music",
            },
          ],
        });
      }
      if (method === "POST" && url.endsWith("/hypelists")) {
        // Simulates Hypelist ignoring cover/banner on initial POST creation.
        return jsonResponse({
          data: { id: "new-music-1", title: "Artistas", type: "Music", isPublic: false },
        });
      }
      if (method === "PATCH" && url.includes("/hypelists/hypelist/new-music-1")) {
        return jsonResponse({ data: { id: "new-music-1" } });
      }
      return jsonResponse({ data: [] });
    });

    const client = new HypelistClient(
      { get: async () => ({ token: "tok", uid: "u1" }) },
      { minIntervalMs: 0, fetchImpl: fetchMock },
    );

    const spec = parseSpecYaml(`
lists:
  - title: Artistas
    type: music
    layout: grid
    cover: auto
    banner: same
    items: [Joji]
`);
    const plan = await buildPlan(client, spec);
    expect(plan.lists[0]?.visuals.coverImage).toBe("https://i.scdn.co/image/joji.jpg");
    expect(plan.lists[0]?.visuals.bannerImage).toBe("https://i.scdn.co/image/joji.jpg");

    const results = await applyPlan(client, plan);
    expect(results[0]?.visualsUpdated).toBe(true);
    const patchCall = requests.find(
      (r) => r.method === "PATCH" && r.url.includes("/hypelists/hypelist/new-music-1"),
    );
    expect(patchCall).toBeDefined();
    expect(patchCall?.body).toMatchObject({
      settings: { view: "grid", sort: "categories" },
      cover: { image: "https://i.scdn.co/image/joji.jpg" },
    });
  });

  it("sends settings.view='tiers' and auto-infers item.tier from section headers for Tier Lists", async () => {
    const requests: { method: string; url: string; body?: unknown }[] = [];
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (input, init) => {
      const url = String(input);
      const method = String(init?.method ?? "GET");
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      requests.push({ method, url, body });

      if (url.includes("/v2/hypelists/hypelists/")) return jsonResponse({ data: [] });
      if (url.includes("/hypelists/categoryAll/")) return jsonResponse({ data: [] });
      if (url.includes("/hypelist-items/source/search")) {
        return jsonResponse({
          data: [
            {
              similarityKey: "123",
              origin: "tmdb",
              title: "Interstellar",
              subtitle: "2014",
              image: "https://image.tmdb.org/t/p/original/interstellar.jpg",
              type: "Movies",
              itemType: "movie",
            },
          ],
        });
      }
      if (method === "POST" && url.endsWith("/hypelists")) {
        return jsonResponse({
          data: {
            id: "tier-1",
            title: "Movies Tier List",
            type: "Movies",
            cover: { image: "https://image.tmdb.org/t/p/original/interstellar.jpg" },
          },
        });
      }
      return jsonResponse({ data: [] });
    });

    const client = new HypelistClient(
      { get: async () => ({ token: "tok", uid: "u1" }) },
      { minIntervalMs: 0, fetchImpl: fetchMock },
    );

    const spec = parseSpecYaml(`
lists:
  - title: Movies Tier List
    type: movies
    layout: tier
    cover: auto
    categories:
      S - Masterpiece:
        - Interstellar (2014)
`);
    const plan = await buildPlan(client, spec);
    await applyPlan(client, plan);

    const createReq = requests.find((r) => r.method === "POST" && r.url.endsWith("/hypelists"));
    expect(createReq?.body).toMatchObject({
      settings: { view: "tiers", sort: "categories" },
      cover: { image: "https://image.tmdb.org/t/p/original/interstellar.jpg" },
    });

    const itemReq = requests.find(
      (r) => r.method === "POST" && r.url.includes("/v2/hypelist-items/tier-1"),
    );
    expect(itemReq?.body).toMatchObject({
      title: "Interstellar",
      tier: "S",
    });
  });

  it("round-trips description, cover, banner, and custom item image on exportList", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        data: [
          {
            uid: "i1",
            title: "Custom Gear",
            subtitle: "Wireless",
            image: "https://cdn.example.com/item.jpg",
            notes: "Great",
            rate: 45,
          },
        ],
      }),
    );

    const client = new HypelistClient(
      { get: async () => ({ token: "tok", uid: "u1" }) },
      { minIntervalMs: 0, fetchImpl: fetchMock },
    );

    const exported = await exportList(client, {
      uid: "l1",
      title: "Setup",
      type: "Products",
      isPublic: false,
      description: "Desk gear",
      cover: { image: "https://cdn.example.com/cover.jpg", emoji: "🛍️", color: "#111827" },
      banner: "https://cdn.example.com/banner.jpg",
    });

    expect(exported).toMatchObject({
      title: "Setup",
      type: "products",
      description: "Desk gear",
      cover: {
        image: "https://cdn.example.com/cover.jpg",
        emoji: "🛍️",
        color: "#111827",
      },
      banner: "https://cdn.example.com/banner.jpg",
      items: [
        {
          title: "Custom Gear",
          subtitle: "Wireless",
          image: "https://cdn.example.com/item.jpg",
          note: "Great",
          rating: 4.5,
          match: "none",
        },
      ],
    });
  });
});
