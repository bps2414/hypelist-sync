import { describe, expect, it } from "vitest";
import type { SearchHit } from "../src/api/schemas.ts";
import { buildItemPayload } from "../src/core/payload.ts";
import { normalizeTitle, pickBest, searchTypeFor } from "../src/core/resolve.ts";
import { normalizeItem } from "../src/core/spec.ts";

const hit = (title: string, subtitle: string, id: string): SearchHit => ({
  title,
  subtitle,
  similarityKey: id,
  origin: "tmdb",
  type: "Movies",
  itemType: "movie",
  image: "https://image.tmdb.org/t/p/original/x.jpg ",
});

const dunes = [
  hit("Dune", "2021 • Science Fiction", "438631"),
  hit("Dune", "1984 • Science Fiction", "841"),
];

describe("pickBest", () => {
  it("uses the year to break ties between exact titles", () => {
    const r = pickBest(normalizeItem("Dune (1984)"), dunes);
    expect(r).toMatchObject({ kind: "matched", confident: true, hit: { similarityKey: "841" } });
  });

  it("flags several exact titles without a year as uncertain", () => {
    expect(pickBest(normalizeItem("Dune"), dunes)).toMatchObject({
      kind: "matched",
      confident: false,
    });
  });

  it("is confident with a single exact title, ignoring case and accents", () => {
    const r = pickBest(normalizeItem("amelie"), [
      hit("Amélie", "2001", "194"),
      hit("Amelia", "2009", "9"),
    ]);
    expect(r).toMatchObject({ kind: "matched", confident: true, hit: { similarityKey: "194" } });
  });

  it("marks a fuzzy top hit as uncertain and an empty search as not found", () => {
    expect(pickBest(normalizeItem("Dun"), dunes)).toMatchObject({
      kind: "matched",
      confident: false,
    });
    expect(pickBest(normalizeItem("Nothing"), [])).toEqual({ kind: "not_found", candidates: [] });
  });

  it("honours a pinned catalog id", () => {
    const r = pickBest(normalizeItem({ title: "Dune", match: "841" }), dunes);
    expect(r).toMatchObject({ kind: "matched", confident: true, hit: { similarityKey: "841" } });
  });
});

describe("searchTypeFor", () => {
  it("searches the list's catalog, all catalogs for mixed lists, none for checklists", () => {
    expect(searchTypeFor(normalizeItem("x"), "movies")).toBe("movies");
    expect(searchTypeFor(normalizeItem("x"), "mixed")).toBeUndefined();
    expect(searchTypeFor(normalizeItem("x"), "checklist")).toBeNull();
    expect(searchTypeFor(normalizeItem({ title: "x", match: "none" }), "movies")).toBeNull();
  });
});

describe("buildItemPayload", () => {
  it("copies the catalog entry like the web app does", () => {
    const payload = buildItemPayload(
      normalizeItem({ title: "Dune", rating: 4.5 }),
      dunes[0],
      "movies",
      "cat1",
    );
    expect(payload).toEqual({
      title: "Dune",
      itemType: "Movies",
      similarityKey: "438631",
      origin: "tmdb",
      subtitle: "2021 • Science Fiction",
      image: "https://image.tmdb.org/t/p/original/x.jpg",
      imageSource: "https://www.themoviedb.org",
      tmdbDetails: { type: "movie", tmdbId: "438631" },
      rate: 45,
      categoryIds: ["cat1"],
    });
  });

  it("builds free-text items with the list type", () => {
    expect(
      buildItemPayload(normalizeItem({ title: "Pack", note: "n" }), undefined, "checklist"),
    ).toEqual({
      title: "Pack",
      itemType: "Checklist",
      notes: "n",
    });
  });
});

it("normalizeTitle strips punctuation and accents", () => {
  expect(normalizeTitle("  Amélie: O Fabuloso & Cia! ")).toBe("amelie o fabuloso and cia");
});
