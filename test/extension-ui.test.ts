import { describe, expect, it } from "vitest";
import { sanitizeSchemaSnapshot } from "../src/api/schemas.ts";
import { parseSpecYaml } from "../src/core/spec.ts";
import {
  getTemplateYaml,
  MESSAGES,
  SUPPORTED_LOCALES,
  TEMPLATE_KEYS,
} from "../src/extension/i18n.ts";
import { parseSectionedLines } from "../src/extension/panel.ts";

const EMOJI_RE = /\p{Extended_Pictographic}/u;

describe("Extension UI hygiene and helpers", () => {
  it("contains zero emojis across all UI messages and templates in every locale", () => {
    for (const locale of SUPPORTED_LOCALES) {
      const m = MESSAGES[locale];
      const stringsToCheck: string[] = [];

      const collect = (val: unknown) => {
        if (typeof val === "string") stringsToCheck.push(val);
        else if (typeof val === "object" && val !== null) {
          for (const child of Object.values(val)) collect(child);
        }
      };

      collect(m);
      stringsToCheck.push(
        m.selectedCount(2, 5),
        m.itemsCount(3),
        m.backupSelectedBtn(2),
        m.deleteSelectedBtn(2),
        m.confirmDeletePrompt(2),
        m.deletingProgress(1, 3, "Test"),
        m.deleteDoneTitle(2),
        m.deleteDoneSummary(2, 1),
        m.titleCount(4),
        m.applyBtn(3, 1, 1),
        m.largeBatchWarn(40, 2),
        m.publicListWarn(1),
        m.cooldownActive(30),
        m.skippedSearchesNote(5),
        m.newCategories("A, B"),
        m.alreadyOnList(3),
        m.lookingUp(1, 5, "Dune"),
        m.addingProgress(1, 5),
        m.updatingProgress(1, 5),
        m.summaryLine({ created: true, visualsUpdated: true, added: 3, updated: 1, skipped: 0 }),
        m.etaEstimate(12),
      );

      for (const str of stringsToCheck) {
        expect(EMOJI_RE.test(str), `Found emoji in locale "${locale}": ${str}`).toBe(false);
      }

      for (const key of TEMPLATE_KEYS) {
        const yaml = getTemplateYaml(key, locale);
        expect(EMOJI_RE.test(yaml), `Found emoji in template "${key}" (${locale})`).toBe(false);
        // Every template must also be a valid spec!
        expect(() => parseSpecYaml(yaml)).not.toThrow();
      }
    }
  });

  it("parses multi-section ## headings and rich item lines in Simple mode", () => {
    const parsed = parseSectionedLines(`
## S - Masterpiece
Elden Ring (2022) | 5 | Peak
Hollow Knight | 4.5

## A - Great
- Hades
1. Celeste | https://celestegame.com | Tight platforming
# ignored comment
`);

    expect(parsed.total).toBe(4);
    expect(parsed.items).toEqual([]);
    expect(Object.keys(parsed.categories)).toEqual(["S - Masterpiece", "A - Great"]);
    expect(parsed.categories["S - Masterpiece"]).toEqual([
      { title: "Elden Ring (2022)", rating: 5, note: "Peak" },
      { title: "Hollow Knight", rating: 4.5 },
    ]);
    expect(parsed.categories["A - Great"]).toEqual([
      "Hades",
      { title: "Celeste", link: "https://celestegame.com", note: "Tight platforming" },
    ]);
  });

  it("falls back to defaultCategory or uncategorized items when no ## headings are present", () => {
    const withDefault = parseSectionedLines("Joji\nd4vd", "Alt R&B");
    expect(withDefault.total).toBe(2);
    expect(withDefault.categories).toEqual({ "Alt R&B": ["Joji", "d4vd"] });
    expect(withDefault.items).toEqual([]);

    const plain = parseSectionedLines("Joji\nd4vd");
    expect(plain.total).toBe(2);
    expect(plain.categories).toEqual({});
    expect(plain.items).toEqual(["Joji", "d4vd"]);
  });

  it("produces a privacy-safe API schema snapshot without leaking personal titles or paths", () => {
    const snapshot = sanitizeSchemaSnapshot(
      [
        {
          uid: "secret-uid-123",
          title: "My Secret Personal List",
          type: "Music",
          layout: "grid",
          isRanked: true,
          cover: { image: "https://i.pinimg.com/originals/private-path.jpg", color: "#111827" },
          bannerImage: "https://cdn.hypelist.com/user-123/banner.png",
        },
      ],
      {
        uid: "secret-uid-123",
        description: "Very personal note",
        viewType: "shelf",
      },
    );

    const text = JSON.stringify(snapshot);
    expect(text).not.toContain("My Secret Personal List");
    expect(text).not.toContain("secret-uid-123");
    expect(text).not.toContain("private-path.jpg");
    expect(text).not.toContain("Very personal note");
    expect(text).toContain("<url:i.pinimg.com>");
    expect(text).toContain("<url:cdn.hypelist.com>");
    expect(text).toContain('"type":"Music"');
    expect(text).toContain('"layout":"grid"');
    expect(text).toContain('"viewType":"shelf"');
    expect(text).toContain("#111827");
  });
});
