import { describe, expect, it, vi } from "vitest";
import { HypelistClient } from "../src/api/client.ts";
import type { ListSummary } from "../src/api/schemas.ts";
import { deleteLists } from "../src/core/manage.ts";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const sampleLists: ListSummary[] = [
  { uid: "l1", title: "Movies", type: "Movies", isPublic: false, itemsCount: 5 },
  { uid: "l2", title: "Music", type: "Music", isPublic: true, itemsCount: 12 },
  { uid: "l3", title: "Books", type: "Books", isPublic: false, itemsCount: 3 },
];

describe("deleteLists", () => {
  it("deletes all selected lists sequentially and reports progress", async () => {
    const calls: { method: string; url: string }[] = [];
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (url, init) => {
      calls.push({ method: String(init?.method ?? "GET"), url: String(url) });
      return jsonResponse({ data: null });
    });
    const client = new HypelistClient(
      { get: async () => ({ token: "tok", uid: "u1" }) },
      { minIntervalMs: 0, fetchImpl: fetchMock },
    );
    const steps: string[] = [];

    const result = await deleteLists(client, sampleLists, {
      onProgress: (msg) => steps.push(msg),
    });

    expect(result.deleted.map((l) => l.uid)).toEqual(["l1", "l2", "l3"]);
    expect(result.failed).toEqual([]);
    expect(result.stopped).toBeUndefined();
    expect(calls).toEqual([
      { method: "DELETE", url: "https://endpoints.hypelist.com/api/hypelists/hypelist/l1" },
      { method: "DELETE", url: "https://endpoints.hypelist.com/api/hypelists/hypelist/l2" },
      { method: "DELETE", url: "https://endpoints.hypelist.com/api/hypelists/hypelist/l3" },
    ]);
    expect(steps).toEqual(["Deleting 1/3: Movies", "Deleting 2/3: Music", "Deleting 3/3: Books"]);
  });

  it("collects non-fatal per-list errors and continues deleting remaining lists", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (url) => {
      if (String(url).endsWith("/l2")) {
        return jsonResponse({ message: "Not found" }, 404);
      }
      return jsonResponse({ data: null });
    });
    const client = new HypelistClient(
      { get: async () => ({ token: "tok", uid: "u1" }) },
      { minIntervalMs: 0, fetchImpl: fetchMock },
    );

    const result = await deleteLists(client, sampleLists);

    expect(result.deleted.map((l) => l.uid)).toEqual(["l1", "l3"]);
    expect(result.failed).toHaveLength(1);
    expect(result.failed[0]?.list.uid).toBe("l2");
    expect(result.stopped).toBeUndefined();
  });

  it("stops immediately on fatal anti-ban errors (403) without calling remaining lists", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (url) => {
      if (String(url).endsWith("/l2")) {
        return jsonResponse({ message: "Forbidden" }, 403);
      }
      return jsonResponse({ data: null });
    });
    const client = new HypelistClient(
      { get: async () => ({ token: "tok", uid: "u1" }) },
      { minIntervalMs: 0, cooldownMs: 60_000, fetchImpl: fetchMock },
    );

    const result = await deleteLists(client, sampleLists);

    expect(result.deleted.map((l) => l.uid)).toEqual(["l1"]);
    expect(result.failed).toEqual([]);
    expect(result.stopped).toMatchObject({ kind: "blocked" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("stops when AbortSignal is aborted before finishing", async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async () => {
      controller.abort();
      return jsonResponse({ data: null });
    });
    const client = new HypelistClient(
      { get: async () => ({ token: "tok", uid: "u1" }) },
      { minIntervalMs: 0, fetchImpl: fetchMock },
    );

    const result = await deleteLists(client, sampleLists, { signal: controller.signal });

    expect(result.deleted.map((l) => l.uid)).toEqual(["l1"]);
    expect(result.stopped).toMatchObject({ kind: "aborted" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
