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
