import { describe, expect, it } from "vitest";
import {
  listItems,
  normalizeItem,
  normalizeListVisuals,
  parseSpecYaml,
  SpecError,
} from "../src/core/spec.ts";

describe("normalizeItem", () => {
  it("reads a year from the title", () => {
    expect(normalizeItem("Dune (2021)")).toEqual({ title: "Dune", year: 2021, match: "auto" });
  });

  it("keeps an explicit year and title as written", () => {
    expect(normalizeItem({ title: "Blade Runner (Final Cut)", year: 1982 })).toMatchObject({
      title: "Blade Runner (Final Cut)",
      year: 1982,
    });
  });

  it("attaches the category", () => {
    expect(normalizeItem("Hades", "Playing")).toMatchObject({
      title: "Hades",
      category: "Playing",
    });
  });
});

describe("parseSpecYaml", () => {
  it("parses lists and defaults to private", () => {
    const spec = parseSpecYaml(`
lists:
  - title: Games
    type: games
    categories:
      Playing: [Hades]
    items: [Celeste]
`);
    const list = spec.lists[0];
    if (!list) throw new Error("expected one list");
    expect(list.public).toBe(false);
    expect(listItems(list).map((i) => [i.title, i.category])).toEqual([
      ["Hades", "Playing"],
      ["Celeste", undefined],
    ]);
  });

  it("parses rich visual fields (description, cover, banner, emoji, color, item image/subtitle)", () => {
    const spec = parseSpecYaml(`
lists:
  - title: Cinema
    type: movies
    description: Sci-fi favorites
    emoji: "🎬"
    color: "#111827"
    cover: auto
    banner: https://cdn.example.com/banner.jpg
    items:
      - title: Custom item
        subtitle: Director's Cut
        image: https://cdn.example.com/poster.jpg
        link: https://example.com
        categories: [Sci-Fi]
`);
    const list = spec.lists[0];
    if (!list) throw new Error("expected one list");
    const visuals = normalizeListVisuals(list);
    expect(visuals).toMatchObject({
      description: "Sci-fi favorites",
      emoji: "🎬",
      color: "#111827",
      coverMode: "auto",
      bannerMode: "custom",
      bannerImage: "https://cdn.example.com/banner.jpg",
    });
    expect(listItems(list)[0]).toMatchObject({
      subtitle: "Director's Cut",
      image: "https://cdn.example.com/poster.jpg",
      categories: ["Sci-Fi"],
    });
  });

  it("rejects dangerous URL protocols like javascript: and data:", () => {
    expect(() =>
      parseSpecYaml(`
lists:
  - title: X
    type: links
    items:
      - title: Bad
        link: javascript:alert(1)
`),
    ).toThrow(SpecError);

    expect(() =>
      parseSpecYaml(`
lists:
  - title: X
    type: movies
    cover: data:image/svg+xml,<svg/>
    items: [Dune]
`),
    ).toThrow(SpecError);
  });

  it("rejects unknown list types and fields", () => {
    expect(() => parseSpecYaml("lists: [{ title: X, type: podcasts }]")).toThrow(SpecError);
    expect(() => parseSpecYaml("lists: [{ title: X, type: movies, colour: red }]")).toThrow(
      SpecError,
    );
  });

  it("parses layout, ranked, and banner: same options", () => {
    const spec = parseSpecYaml(`
lists:
  - title: Top 10
    type: movies
    layout: ranked
    cover: auto
    banner: same
    items: [Interstellar (2014)]
`);
    const list = spec.lists[0];
    if (!list) throw new Error("expected one list");
    const visuals = normalizeListVisuals(list);
    expect(visuals).toMatchObject({
      layout: "ranked",
      ranked: true,
      coverMode: "auto",
      bannerMode: "same",
    });
  });

  it("rejects ratings outside 0-5", () => {
    expect(() =>
      parseSpecYaml("lists: [{ title: X, type: movies, items: [{ title: Y, rating: 7 }] }]"),
    ).toThrow(SpecError);
  });
});
