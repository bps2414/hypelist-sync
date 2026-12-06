import { describe, expect, it } from "vitest";
import { listItems, normalizeItem, parseSpecYaml, SpecError } from "../src/core/spec.ts";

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
    expect(list?.public).toBe(false);
    expect(listItems(list).map((i) => [i.title, i.category])).toEqual([
      ["Hades", "Playing"],
      ["Celeste", undefined],
    ]);
  });

  it("rejects unknown list types and fields", () => {
    expect(() => parseSpecYaml("lists: [{ title: X, type: podcasts }]")).toThrow(SpecError);
    expect(() => parseSpecYaml("lists: [{ title: X, type: movies, colour: red }]")).toThrow(
      SpecError,
    );
  });

  it("rejects ratings outside 0-5", () => {
    expect(() =>
      parseSpecYaml("lists: [{ title: X, type: movies, items: [{ title: Y, rating: 7 }] }]"),
    ).toThrow(SpecError);
  });
});
