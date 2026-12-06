import { HypelistClient, type PacingProfile } from "../api/client.ts";
import {
  CATALOG_LIST_TYPES,
  CUSTOM_LIST_TYPES,
  fromApiListType,
  isSafeHttpUrl,
  LIST_LAYOUTS,
  type ListLayout,
  type ListType,
} from "../api/endpoints.ts";
import {
  type Category,
  extractListVisuals,
  type ListSummary,
  type SearchHit,
  sanitizeSchemaSnapshot,
} from "../api/schemas.ts";
import { type ApplyResult, applyPlan, bestGuess, type Decision } from "../core/apply.ts";
import { exportAllLists, exportList, specToYaml } from "../core/export.ts";
import { type DeleteListsResult, deleteLists } from "../core/manage.ts";
import {
  buildPlan,
  type Plan,
  type PlannedItem,
  type PlannedList,
  planStats,
} from "../core/plan.ts";
import { searchTypeFor } from "../core/resolve.ts";
import {
  type ItemSpec,
  listItems,
  MAX_SPEC_BYTES,
  parseSpec,
  parseSpecYaml,
  type Spec,
} from "../core/spec.ts";
import { pageAuth, pageUser, sessionCooldownStore } from "./auth.ts";
import { h } from "./dom.ts";
import {
  detectLocale,
  getTemplateYaml,
  type Locale,
  MESSAGES,
  type Messages,
  SUPPORTED_LOCALES,
  TEMPLATE_KEYS,
  type TemplateKey,
} from "./i18n.ts";
import { type IconName, icon } from "./icons.ts";
import { STYLES } from "./styles.ts";

const DRAFT_KEY = "hs_draft_v4";

export type ThemePref = "auto" | "dark" | "light";
type BannerMode = "auto" | "same" | "custom" | "none";

interface Draft {
  locale?: Locale;
  theme: ThemePref;
  profile: PacingProfile;
  mode: "simple" | "yaml";
  listId: string;
  newTitle: string;
  newType: ListType;
  newLayout: ListLayout;
  category: string;
  description: string;
  coverMode: "auto" | "custom" | "none";
  coverUrl: string;
  bannerMode: BannerMode;
  bannerUrl: string;
  color: string;
  cloneCoverListId: string;
  isPublic: boolean;
  updateExisting: boolean;
  lines: string;
  yaml: string;
}

const EMPTY_DRAFT: Draft = {
  theme: "auto",
  profile: "safe",
  mode: "simple",
  listId: "",
  newTitle: "",
  newType: "movies",
  newLayout: "list",
  category: "",
  description: "",
  coverMode: "auto",
  coverUrl: "",
  bannerMode: "same",
  bannerUrl: "",
  color: "#111827",
  cloneCoverListId: "",
  isPublic: false,
  updateExisting: false,
  lines: "",
  yaml: "",
};

function loadDraft(): Draft {
  try {
    const raw = JSON.parse(
      localStorage.getItem(DRAFT_KEY) ?? localStorage.getItem("hs_draft_v3") ?? "{}",
    ) as Partial<Draft>;
    const merged: Draft = { ...EMPTY_DRAFT, ...raw };
    if (!merged.yaml.trim()) {
      merged.yaml = getTemplateYaml("movies", merged.locale ?? detectLocale());
    }
    return merged;
  } catch {
    const loc = detectLocale();
    return { ...EMPTY_DRAFT, locale: loc, yaml: getTemplateYaml("movies", loc) };
  }
}

/**
 * Parses lines from Simple mode (ignores ## section headers and # comments):
 * "1. Dune (2021)" -> "Dune (2021)"
 */
export function parseLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));
}

function parseRichLine(line: string): ItemSpec {
  if (!line.includes("|")) return line;
  const parts = line.split("|").map((p) => p.trim());
  const title = parts[0] ?? "";
  if (!title) return line;
  const item: Exclude<ItemSpec, string> = { title };
  for (const part of parts.slice(1)) {
    if (!part) continue;
    if (/^[0-5](?:[.,][05])?$/.test(part) && item.rating === undefined) {
      const val = Number(part.replace(",", "."));
      if (val >= 0 && val <= 5) {
        item.rating = val;
        continue;
      }
    }
    if (isSafeHttpUrl(part) && !item.link) {
      item.link = part;
      continue;
    }
    item.note = item.note ? `${item.note} — ${part}` : part;
  }
  return item;
}

export function parseRichLines(text: string): ItemSpec[] {
  return parseLines(text).map(parseRichLine);
}

/**
 * Parses Simple mode text supporting optional `## Section Name` headers to build
 * multi-category lists (e.g. Tiers S/A/B/C/D or vibe sections) without writing YAML.
 */
export function parseSectionedLines(
  text: string,
  defaultCategory?: string,
): { categories: Record<string, ItemSpec[]>; items: ItemSpec[]; total: number } {
  const categories: Record<string, ItemSpec[]> = {};
  const items: ItemSpec[] = [];
  let currentSection = defaultCategory?.trim() || "";
  let total = 0;

  for (const rawLine of text.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    if (/^##+\s+/.test(trimmed)) {
      const heading = trimmed.replace(/^##+\s+/, "").trim();
      if (heading) currentSection = heading;
      continue;
    }
    if (trimmed.startsWith("#")) continue;

    const cleaned = trimmed.replace(/^(?:[-*•]|\d+[.)])\s+/, "").trim();
    if (!cleaned) continue;
    const spec = parseRichLine(cleaned);
    total += 1;

    if (currentSection) {
      const bucket = categories[currentSection] ?? [];
      bucket.push(spec);
      categories[currentSection] = bucket;
    } else {
      items.push(spec);
    }
  }

  return { categories, items, total };
}

function parseRgbLuminance(color: string): number | undefined {
  const match = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(
    color.trim(),
  );
  if (!match) return undefined;
  const alpha = match[4] !== undefined ? Number(match[4]) : 1;
  if (Number.isNaN(alpha) || alpha < 0.1) return undefined;
  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function detectPageTheme(): "dark" | "light" {
  const root = document.documentElement;
  const cls = `${root.className} ${document.body?.className ?? ""}`.toLowerCase();
  if (cls.includes("dark") || root.dataset.theme === "dark") return "dark";

  try {
    // Check visible rendered containers first (SPAs like hypelist.com paint dark bg inside #root/#__next/main).
    const probePoints =
      typeof document.elementsFromPoint === "function" &&
      typeof window !== "undefined" &&
      window.innerWidth > 0 &&
      window.innerHeight > 0
        ? document.elementsFromPoint(
            Math.floor(window.innerWidth / 2),
            Math.floor(window.innerHeight / 2),
          )
        : [];
    const containers = [
      ...probePoints,
      document.querySelector("main"),
      document.getElementById("__next"),
      document.getElementById("root"),
      document.body,
      root,
    ].filter((el): el is Element => Boolean(el));

    for (const el of containers) {
      const bg = getComputedStyle(el).backgroundColor;
      const lum = parseRgbLuminance(bg);
      if (lum !== undefined) return lum < 128 ? "dark" : "light";
    }
  } catch {
    // Ignore computed style errors in non-DOM contexts.
  }

  if (globalThis.location?.hostname?.includes("hypelist.com")) return "dark";
  if (cls.includes("light") || root.dataset.theme === "light") return "light";
  if (globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches) return "dark";
  return "light";
}

function typeIconName(type: ListType): IconName {
  return `type-${type}`;
}

function layoutIconName(layout: ListLayout): IconName {
  return `layout-${layout}`;
}

export function mountPanel(): void {
  const host = document.createElement("div");
  const shadow = host.attachShadow({ mode: "closed" });
  document.documentElement.append(host);

  const draft = loadDraft();
  let locale: Locale = draft.locale ?? detectLocale();
  const t = (): Messages => MESSAGES[locale];

  const client = new HypelistClient(pageAuth, {
    profile: draft.profile,
    cooldownStore: sessionCooldownStore,
  });

  let view: "compose" | "review" | "done" = "compose";
  let activeTab: "simple" | "yaml" | "manage" = draft.mode;
  let lists: ListSummary[] | undefined;
  const categories = new Map<string, Category[]>();
  const selectedListIds = new Set<string>();
  let confirmDelete = false;
  let plan: Plan | undefined;
  const decisions = new Map<PlannedItem, Decision>();
  const expandedRows = new Set<PlannedItem>();
  let results: ApplyResult[] = [];
  let deleteResult: DeleteListsResult | undefined;
  let doneMode: "apply" | "delete" = "apply";
  let progress: { label: string; done: number; total: number } | undefined;
  let activeAbort: AbortController | undefined;

  const rootWrap = h("div", { class: "root" });
  const userLabel = h("span", { class: "user" });
  const titleHeading = h("strong", {}, t().title);

  const themeBtn = h("button", {
    class: "head-pill",
    onclick: () => {
      const order: ThemePref[] = ["auto", "dark", "light"];
      const idx = order.indexOf(draft.theme);
      draft.theme = order[(idx + 1) % order.length] ?? "auto";
      save();
      applyTheme();
      syncStaticLabels();
    },
  });

  const langBtn = h(
    "button",
    {
      class: "head-pill",
      title: "Language",
      onclick: () => {
        const idx = SUPPORTED_LOCALES.indexOf(locale);
        locale = SUPPORTED_LOCALES[(idx + 1) % SUPPORTED_LOCALES.length] ?? "en";
        draft.locale = locale;
        save();
        syncStaticLabels();
        render();
      },
    },
    locale.toUpperCase(),
  );

  const closeBtn = h(
    "button",
    { class: "icon", title: t().close, onclick: () => toggle(false) },
    icon("close", 16),
  );

  const errorBox = h("div", { class: "alert error", role: "alert" });
  const body = h("div", { class: "body" });
  const footer = h("footer");

  const panel = h(
    "aside",
    { class: "panel", hidden: true, "aria-label": "Bulk add to Hypelist" },
    h(
      "header",
      {},
      h("div", { class: "brand" }, titleHeading, userLabel),
      h("div", { class: "head-actions" }, themeBtn, langBtn, closeBtn),
    ),
    errorBox,
    body,
    footer,
  );
  const launcher = h("button", { class: "launcher", onclick: () => toggle(true) });
  rootWrap.append(launcher, panel);
  shadow.append(h("style", {}, STYLES), rootWrap);

  applyTheme();
  syncStaticLabels();

  shadow.addEventListener("keydown", (event) => {
    if ((event as KeyboardEvent).key === "Escape" && !progress) toggle(false);
    event.stopPropagation();
  });

  function applyTheme(): void {
    const resolved = draft.theme === "auto" ? detectPageTheme() : draft.theme;
    rootWrap.setAttribute("data-theme", resolved);
  }

  function syncStaticLabels(): void {
    const m = t();
    titleHeading.textContent = m.title;
    launcher.replaceChildren(icon("plus", 15), document.createTextNode(m.launcher));
    closeBtn.setAttribute("title", m.close);
    langBtn.textContent = locale.toUpperCase();

    const themeIcon: IconName =
      draft.theme === "dark" ? "moon" : draft.theme === "light" ? "sun" : "monitor";
    const themeTitle =
      draft.theme === "dark" ? m.themeDark : draft.theme === "light" ? m.themeLight : m.themeAuto;
    themeBtn.setAttribute("title", themeTitle);
    themeBtn.setAttribute("aria-label", themeTitle);
    themeBtn.replaceChildren(icon(themeIcon, 14));
  }

  function save(): void {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Ignore quota errors.
    }
  }

  function setError(text = ""): void {
    errorBox.textContent = text;
  }

  function toggle(open: boolean): void {
    panel.hidden = !open;
    launcher.hidden = open;
    if (!open) return;
    applyTheme();

    const user = pageUser();
    userLabel.textContent = user?.username ? `@${user.username}` : user ? "" : t().notSignedIn;
    if (!user) setError(t().signInRequired);
    confirmDelete = false;
    if (view === "compose" && activeTab === "manage") activeTab = draft.mode;
    render();
    if (user && !lists) void loadLists();
  }

  async function loadLists(): Promise<void> {
    try {
      lists = await client.myLists();
      if (view === "compose") render();
      if (draft.listId) void loadCategories(draft.listId);
    } catch (error) {
      setError(errorText(error));
    }
  }

  async function loadCategories(listId: string): Promise<void> {
    if (categories.has(listId)) return;
    try {
      categories.set(listId, await client.categories(listId));
      if (view === "compose" && draft.mode === "simple") render();
    } catch {
      // Suggestions only.
    }
  }

  // ---------- rendering ----------

  function render(): void {
    if (view === "compose") renderCompose();
    else if (view === "review" && plan) renderReview(plan);
    else renderDone();
    renderFooter();
  }

  function renderFooter(): void {
    const m = t();
    if (progress) {
      const pct = progress.total
        ? Math.min(100, Math.round((progress.done / progress.total) * 100))
        : 0;
      footer.replaceChildren(
        h(
          "div",
          { class: "progress" },
          h("div", { class: "bar" }, h("span", { style: `width:${pct}%` })),
          h("span", { class: "label" }, progress.label),
        ),
        h(
          "button",
          {
            class: "danger",
            disabled: activeAbort?.signal.aborted ?? false,
            onclick: () => {
              activeAbort?.abort();
              if (progress) progress.label = m.cancelling;
              renderFooter();
            },
          },
          m.cancelBtn,
        ),
      );
      return;
    }

    const cooldownSec = Math.ceil(client.cooldownRemainingMs() / 1000);
    if (view === "compose" && activeTab === "manage") {
      const selected = selectedLists();
      if (confirmDelete && selected.length > 0) {
        footer.replaceChildren(
          h(
            "div",
            { class: "confirm-box" },
            h("span", { class: "confirm-note" }, m.confirmDeletePrompt(selected.length)),
            h(
              "div",
              { class: "confirm-actions" },
              h(
                "button",
                {
                  class: "ghost",
                  onclick: () => {
                    confirmDelete = false;
                    renderFooter();
                  },
                },
                m.cancelBtn,
              ),
              h(
                "button",
                {
                  class: "danger solid",
                  disabled: cooldownSec > 0,
                  onclick: () => void runDeleteSelected(),
                },
                m.confirmDeleteBtn,
              ),
            ),
          ),
        );
      } else {
        const etaSec = selected.length > 0 ? client.estimateDurationSeconds(0, selected.length) : 0;
        footer.replaceChildren(
          h(
            "button",
            {
              class: "danger full",
              disabled: selected.length === 0 || cooldownSec > 0,
              onclick: () => {
                confirmDelete = true;
                renderFooter();
              },
            },
            cooldownSec > 0
              ? m.cooldownActive(cooldownSec)
              : selected.length === 0
                ? m.deleteSelectedBtn(0)
                : `${m.deleteSelectedBtn(selected.length)} · ${m.etaEstimate(etaSec)}`,
          ),
        );
      }
    } else if (view === "compose") {
      footer.replaceChildren(
        h(
          "button",
          {
            class: "primary",
            disabled: !canReview() || cooldownSec > 0,
            onclick: () => void review(),
          },
          cooldownSec > 0 ? m.cooldownActive(cooldownSec) : m.reviewBtn,
        ),
      );
    } else if (view === "review" && plan) {
      const counts = activeCounts(plan);
      const totalChanges = counts.adds + counts.updates + counts.visualUpdates;
      const etaSec = client.estimateDurationSeconds(0, counts.writeOps);
      footer.replaceChildren(
        h("button", { class: "ghost", onclick: () => go("compose") }, m.backBtn),
        h(
          "button",
          {
            class: "primary",
            disabled: totalChanges === 0 || cooldownSec > 0,
            onclick: () => void apply(),
          },
          totalChanges === 0
            ? m.nothingToApply
            : `${m.applyBtn(counts.adds, counts.updates, counts.visualUpdates)} · ${m.etaEstimate(etaSec)}`,
        ),
      );
    } else if (doneMode === "delete") {
      footer.replaceChildren(
        h(
          "button",
          {
            class: "primary",
            onclick: () => {
              activeTab = "manage";
              go("compose");
            },
          },
          m.backToManageBtn,
        ),
      );
    } else {
      footer.replaceChildren(
        h("button", { class: "primary", onclick: () => startOver() }, m.addMoreBtn),
      );
    }
  }

  function go(next: typeof view): void {
    view = next;
    setError();
    render();
  }

  function pacingControl(): HTMLElement {
    const m = t();
    return h(
      "div",
      { class: "pacing-bar" },
      h(
        "div",
        {},
        h(
          "div",
          { class: "pacing-head" },
          icon(draft.profile === "safe" ? "shield" : "bolt", 14),
          h("span", {}, m.pacingLabel),
        ),
        h(
          "p",
          { class: "hint" },
          draft.profile === "safe" ? m.pacingSafeHint : m.pacingModerateHint,
        ),
      ),
      h(
        "select",
        {
          "aria-label": m.pacingLabel,
          onchange: (event) => {
            draft.profile = (event.target as HTMLSelectElement).value as PacingProfile;
            client.setProfile(draft.profile);
            save();
            render();
          },
        },
        h("option", { value: "safe", selected: draft.profile === "safe" }, m.pacingSafe),
        h(
          "option",
          { value: "moderate", selected: draft.profile === "moderate" },
          m.pacingModerate,
        ),
      ),
    );
  }

  function renderCompose(): void {
    const m = t();
    const cooldownSec = Math.ceil(client.cooldownRemainingMs() / 1000);
    const tabItems: readonly { id: "simple" | "yaml" | "manage"; label: string }[] = [
      { id: "simple", label: m.tabSimple },
      { id: "yaml", label: m.tabYaml },
      { id: "manage", label: m.tabManage },
    ];
    const tabs = h(
      "div",
      { class: "tabs", role: "tablist" },
      ...tabItems.map((tab) =>
        h(
          "button",
          {
            role: "tab",
            class: activeTab === tab.id ? "active" : "",
            "aria-selected": String(activeTab === tab.id),
            onclick: () => {
              activeTab = tab.id;
              confirmDelete = false;
              if (tab.id === "simple" || tab.id === "yaml") {
                draft.mode = tab.id;
                save();
              }
              render();
            },
          },
          tab.label,
        ),
      ),
    );
    const tabContent =
      activeTab === "simple" ? simpleForm() : activeTab === "yaml" ? yamlForm() : manageForm();
    const nodes: (Node | false)[] = [
      cooldownSec > 0 &&
        h(
          "div",
          { class: "alert warn" },
          icon("shield", 15),
          h("span", {}, m.cooldownActive(cooldownSec)),
        ),
      tabs,
      ...tabContent,
      activeTab !== "manage" &&
        h(
          "label",
          { class: "check" },
          h("input", {
            type: "checkbox",
            checked: draft.updateExisting,
            onchange: (event) => {
              draft.updateExisting = (event.target as HTMLInputElement).checked;
              save();
            },
          }),
          m.updateExistingLabel,
        ),
      pacingControl(),
    ];
    body.replaceChildren(...nodes.filter((n): n is Node => Boolean(n)));
  }

  function selectedLists(): ListSummary[] {
    if (!lists) return [];
    return lists.filter((l) => selectedListIds.has(l.uid));
  }

  function manageForm(): Node[] {
    const m = t();
    if (!lists) {
      return [h("p", { class: "hint" }, m.loadingLists)];
    }

    const validIds = new Set(lists.map((l) => l.uid));
    for (const id of [...selectedListIds]) {
      if (!validIds.has(id)) selectedListIds.delete(id);
    }

    const refreshBtn = h(
      "button",
      {
        class: "chip",
        onclick: () => {
          confirmDelete = false;
          lists = undefined;
          render();
          void loadLists();
        },
      },
      m.refreshBtn,
    );

    const inspectBtn = h(
      "button",
      {
        class: "chip",
        title: m.inspectApiHint,
        onclick: async () => {
          if (!lists || lists.length === 0) return;
          setError();
          try {
            const sample = selectedLists()[0] ?? lists[0];
            const detail = sample ? await client.listDetail(sample.uid) : null;
            const snapshot = sanitizeSchemaSnapshot(
              lists as unknown as Record<string, unknown>[],
              detail,
            );
            await navigator.clipboard?.writeText(JSON.stringify(snapshot, null, 2));
            inspectBtn.replaceChildren(
              icon("check", 13),
              document.createTextNode(m.inspectApiCopied),
            );
            setTimeout(() => {
              inspectBtn.replaceChildren(
                icon("code", 13),
                document.createTextNode(m.inspectApiBtn),
              );
            }, 2200);
          } catch (err) {
            setError(errorText(err));
          }
        },
      },
      icon("code", 13),
      m.inspectApiBtn,
    );

    if (lists.length === 0) {
      return [
        h("div", { class: "row start" }, refreshBtn),
        h("div", { class: "alert info" }, m.noListsFound),
      ];
    }

    const selected = selectedLists();
    const allSelected = selected.length === lists.length;

    const toolbar = h(
      "div",
      { class: "row start" },
      h(
        "button",
        {
          class: "chip",
          onclick: () => {
            confirmDelete = false;
            if (allSelected) {
              selectedListIds.clear();
            } else {
              for (const list of lists ?? []) selectedListIds.add(list.uid);
            }
            render();
          },
        },
        allSelected ? m.clearSelectionBtn : m.selectAllBtn,
      ),
      h(
        "button",
        {
          class: "chip accent",
          onclick: () => void runBackupSelected(),
        },
        selected.length > 0 ? m.backupSelectedBtn(selected.length) : m.backupAllShortBtn,
      ),
      inspectBtn,
      refreshBtn,
    );

    const rows = h(
      "div",
      { class: "manage-list" },
      ...lists.map((list) => {
        const isSelected = selectedListIds.has(list.uid);
        const metaParts = [m.typeLabels[fromApiListType(list.type)]];
        if (typeof list.itemsCount === "number") metaParts.push(m.itemsCount(list.itemsCount));
        metaParts.push(list.isPublic ? m.publicWord : m.privateWord);

        return h(
          "label",
          { class: `manage-row${isSelected ? " selected" : ""}` },
          h("input", {
            type: "checkbox",
            checked: isSelected,
            onchange: (event) => {
              confirmDelete = false;
              if ((event.target as HTMLInputElement).checked) selectedListIds.add(list.uid);
              else selectedListIds.delete(list.uid);
              render();
            },
          }),
          h(
            "div",
            { class: "manage-info" },
            h("span", { class: "manage-title" }, list.title),
            h("span", { class: "manage-meta" }, metaParts.join(" · ")),
          ),
        );
      }),
    );

    return [
      toolbar,
      h(
        "div",
        { class: "row" },
        h("span", { class: "hint" }, m.manageHint),
        h("span", { class: "count" }, m.selectedCount(selected.length, lists.length)),
      ),
      rows,
      h("p", { class: "hint" }, m.inspectApiHint),
    ];
  }

  function insertSectionTemplate(snippet: string): void {
    const trimmed = draft.lines.trim();
    draft.lines = trimmed ? `${trimmed}\n\n${snippet}` : snippet;
    save();
    render();
  }

  function simpleForm(): Node[] {
    const m = t();
    const listSelect = h(
      "select",
      {
        id: "hs-list",
        onchange: (event) => {
          draft.listId = (event.target as HTMLSelectElement).value;
          draft.category = "";
          save();
          if (draft.listId) void loadCategories(draft.listId);
          render();
        },
      },
      h("option", { value: "", selected: draft.listId === "" }, m.newListOption),
      ...(lists ?? []).map((list) =>
        h(
          "option",
          { value: list.uid, selected: draft.listId === list.uid },
          `${list.title} · ${m.typeLabels[fromApiListType(list.type)]}`,
        ),
      ),
    );
    const isNew = draft.listId === "";
    const known = categories.get(draft.listId) ?? [];
    const parsedLines = parseSectionedLines(draft.lines, draft.category);
    const count = h(
      "span",
      { class: "count" },
      parsedLines.total ? m.titleCount(parsedLines.total) : "",
    );

    const listsWithCover = (lists ?? []).filter((l) => {
      const v = extractListVisuals(l);
      return Boolean(v.coverImage || v.color || v.rawCover);
    });

    const typePicker = h(
      "div",
      { class: "field" },
      h("label", {}, m.typeLabel),
      h(
        "div",
        { class: "picker-section" },
        h(
          "div",
          { class: "type-group" },
          h("span", { class: "type-group-label" }, m.groupCatalog),
          h(
            "div",
            { class: "type-grid" },
            ...CATALOG_LIST_TYPES.map((type) =>
              h(
                "button",
                {
                  type: "button",
                  class: `type-pill${draft.newType === type ? " active" : ""}`,
                  onclick: () => {
                    draft.newType = type;
                    save();
                    render();
                  },
                },
                icon(typeIconName(type), 14),
                h("span", {}, m.typeLabels[type]),
                type === "mixed" ? h("span", { class: "ultra-tag" }, "Ultra") : null,
              ),
            ),
          ),
        ),
        h(
          "div",
          { class: "type-group" },
          h("span", { class: "type-group-label" }, m.groupCustom),
          h(
            "div",
            { class: "type-grid" },
            ...CUSTOM_LIST_TYPES.map((type) =>
              h(
                "button",
                {
                  type: "button",
                  class: `type-pill${draft.newType === type ? " active" : ""}`,
                  onclick: () => {
                    draft.newType = type;
                    save();
                    render();
                  },
                },
                icon(typeIconName(type), 14),
                h("span", {}, m.typeLabels[type]),
              ),
            ),
          ),
        ),
        h("p", { class: "hint" }, m.typeHints[draft.newType]),
      ),
    );

    const layoutPicker = h(
      "div",
      { class: "field" },
      h("label", {}, m.layoutLabel),
      h(
        "div",
        { class: "layout-grid" },
        ...LIST_LAYOUTS.map((layout) =>
          h(
            "button",
            {
              type: "button",
              class: `layout-pill${draft.newLayout === layout ? " active" : ""}`,
              title: m.layoutHints[layout],
              onclick: () => {
                draft.newLayout = layout;
                save();
                render();
              },
            },
            icon(layoutIconName(layout), 16),
            h("span", {}, m.layoutLabels[layout].split(" ")[0] ?? m.layoutLabels[layout]),
          ),
        ),
      ),
      h(
        "p",
        { class: "hint" },
        `${m.layoutLabels[draft.newLayout]}: ${m.layoutHints[draft.newLayout]}`,
      ),
    );

    const visualsBox = h(
      "details",
      {
        class: "box",
        open: isNew || Boolean(draft.description || draft.coverUrl || draft.bannerUrl),
      },
      h("summary", {}, m.visualsSummary),
      h(
        "div",
        { class: "box-body" },
        field(
          m.descriptionLabel,
          "hs-desc",
          input(
            "hs-desc",
            draft.description,
            m.descriptionPlaceholder,
            (v) => (draft.description = v),
          ),
        ),
        h(
          "div",
          { class: "grid2" },
          field(
            m.coverLabel,
            "hs-cover-mode",
            h(
              "select",
              {
                id: "hs-cover-mode",
                onchange: (event) => {
                  draft.coverMode = (event.target as HTMLSelectElement).value as Draft["coverMode"];
                  save();
                  render();
                },
              },
              h("option", { value: "auto", selected: draft.coverMode === "auto" }, m.coverAuto),
              h(
                "option",
                { value: "custom", selected: draft.coverMode === "custom" },
                m.coverCustom,
              ),
              h("option", { value: "none", selected: draft.coverMode === "none" }, m.coverNone),
            ),
          ),
          field(
            m.colorLabel,
            "hs-color",
            h("input", {
              id: "hs-color",
              type: "color",
              value: draft.color || "#111827",
              oninput: (event) => {
                draft.color = (event.target as HTMLInputElement).value;
                save();
              },
            }),
          ),
        ),
        draft.coverMode === "custom" &&
          field(
            m.coverCustom,
            "hs-cover-url",
            input(
              "hs-cover-url",
              draft.coverUrl,
              m.coverUrlPlaceholder,
              (v) => (draft.coverUrl = v),
            ),
          ),
        listsWithCover.length > 0 &&
          field(
            m.cloneCoverLabel,
            "hs-clone",
            h(
              "select",
              {
                id: "hs-clone",
                onchange: (event) => {
                  draft.cloneCoverListId = (event.target as HTMLSelectElement).value;
                  save();
                },
              },
              h("option", { value: "", selected: draft.cloneCoverListId === "" }, m.cloneCoverNone),
              ...listsWithCover.map((l) =>
                h("option", { value: l.uid, selected: draft.cloneCoverListId === l.uid }, l.title),
              ),
            ),
          ),
        isNew &&
          h(
            "label",
            { class: "check" },
            h("input", {
              type: "checkbox",
              checked: draft.isPublic,
              onchange: (event) => {
                draft.isPublic = (event.target as HTMLInputElement).checked;
                save();
              },
            }),
            m.publicLabel,
          ),
      ),
    );

    const presets = h(
      "div",
      { class: "preset-row" },
      h(
        "button",
        {
          type: "button",
          class: "preset-chip",
          onclick: () => {
            draft.newLayout = "tier";
            insertSectionTemplate("## S\n\n## A\n\n## B\n\n## C\n");
          },
        },
        m.presetTiersBtn,
      ),
      h(
        "button",
        {
          type: "button",
          class: "preset-chip",
          onclick: () =>
            insertSectionTemplate(
              locale === "pt"
                ? "## Para ver\n\n## Favoritos\n"
                : locale === "es"
                  ? "## Por ver\n\n## Favoritos\n"
                  : "## Up next\n\n## Favorites\n",
            ),
        },
        m.presetStatusBtn,
      ),
      h(
        "button",
        {
          type: "button",
          class: "preset-chip",
          onclick: () =>
            insertSectionTemplate(
              locale === "pt"
                ? "## Vibe 1\n\n## Vibe 2\n\n## Vibe 3\n"
                : "## Mood 1\n\n## Mood 2\n\n## Mood 3\n",
            ),
        },
        m.presetVibesBtn,
      ),
    );

    return [
      field(
        m.listLabel,
        "hs-list",
        listSelect,
        !lists ? h("span", { class: "hint" }, m.loadingLists) : null,
      ),
      isNew &&
        field(
          m.nameLabel,
          "hs-name",
          input("hs-name", draft.newTitle, m.namePlaceholder, (v) => (draft.newTitle = v)),
        ),
      isNew && typePicker,
      isNew && layoutPicker,
      field(
        m.categoryLabel,
        "hs-cat",
        input(
          "hs-cat",
          draft.category,
          known.length ? m.categoryPlaceholderKnown : m.categoryPlaceholder,
          (v) => (draft.category = v),
          "hs-cats",
        ),
        h("datalist", { id: "hs-cats" }, ...known.map((c) => h("option", { value: c.title }))),
      ),
      visualsBox,
      field(
        m.titlesLabel,
        "hs-lines",
        presets,
        h("textarea", {
          id: "hs-lines",
          rows: 7,
          spellcheck: "false",
          placeholder: m.titlesPlaceholder,
          value: draft.lines,
          oninput: (event) => {
            draft.lines = (event.target as HTMLTextAreaElement).value;
            save();
            const n = parseSectionedLines(draft.lines, draft.category).total;
            count.textContent = n ? m.titleCount(n) : "";
            renderFooter();
          },
        }),
        h("div", { class: "hint row" }, h("span", {}, m.titlesHint), count),
        h("p", { class: "hint" }, m.multiSectionHint),
      ),
    ].filter((node): node is HTMLElement => Boolean(node));
  }

  function yamlForm(): Node[] {
    const m = t();
    const fileInput = h("input", {
      type: "file",
      accept: ".yaml,.yml,.json,.txt",
      hidden: true,
      onchange: async (event) => {
        const file = (event.target as HTMLInputElement).files?.[0];
        if (!file) return;
        if (file.size > MAX_SPEC_BYTES) {
          setError(m.errFileTooLarge);
          return;
        }
        setYaml(await file.text());
      },
    });

    const templateSelect = h(
      "select",
      {
        "aria-label": m.templates,
        onchange: (event) => {
          const key = (event.target as HTMLSelectElement).value as TemplateKey | "";
          if (!key) return;
          setYaml(getTemplateYaml(key, locale));
        },
      },
      h("option", { value: "" }, m.templates),
      ...TEMPLATE_KEYS.map((key) => h("option", { value: key }, m.templateNames[key])),
    );

    const loadSelect = h(
      "select",
      {
        "aria-label": m.oneOfMyLists,
        onchange: async (event) => {
          const id = (event.target as HTMLSelectElement).value;
          const list = lists?.find((l) => l.uid === id);
          if (!list) return;
          try {
            setYaml(specToYaml([await exportList(client, list)]));
          } catch (error) {
            setError(errorText(error));
          }
        },
      },
      h("option", { value: "" }, m.oneOfMyLists),
      ...(lists ?? []).map((list) => h("option", { value: list.uid }, list.title)),
    );

    const copyPromptBtn = h(
      "button",
      {
        class: "chip accent",
        onclick: async () => {
          await navigator.clipboard?.writeText(m.aiPrompt);
          copyPromptBtn.textContent = m.copiedAiPrompt;
          setTimeout(() => {
            copyPromptBtn.textContent = m.copyAiPrompt;
          }, 1800);
        },
      },
      m.copyAiPrompt,
    );

    const copyYamlBtn = h(
      "button",
      {
        class: "chip",
        onclick: async () => {
          await navigator.clipboard?.writeText(draft.yaml);
          copyYamlBtn.textContent = m.copiedYaml;
          setTimeout(() => {
            copyYamlBtn.textContent = m.copyYaml;
          }, 1500);
        },
      },
      m.copyYaml,
    );

    return [
      h("div", { class: "row start" }, templateSelect, loadSelect),
      h(
        "div",
        { class: "row start" },
        copyPromptBtn,
        h("button", { class: "chip", onclick: () => fileInput.click() }, m.fileBtn),
        copyYamlBtn,
        h(
          "button",
          {
            class: "chip",
            onclick: () => downloadText("hypelist-sync.yaml", draft.yaml),
          },
          m.downloadYaml,
        ),
        lists && lists.length > 0
          ? h(
              "button",
              {
                class: "chip",
                onclick: () => void runBackupAll(),
              },
              m.backupAll,
            )
          : null,
        fileInput,
      ),
      h("textarea", {
        class: "code",
        rows: 15,
        spellcheck: "false",
        value: draft.yaml,
        oninput: (event) => {
          draft.yaml = (event.target as HTMLTextAreaElement).value;
          save();
          renderFooter();
        },
      }),
      h("p", { class: "hint" }, m.yamlHint),
    ];
  }

  function setYaml(text: string): void {
    draft.yaml = text;
    save();
    render();
  }

  function field(
    label: string,
    id: string,
    control: HTMLElement,
    ...extra: (Node | null)[]
  ): HTMLElement {
    return h("div", { class: "field" }, h("label", { for: id }, label), control, ...extra);
  }

  function input(
    id: string,
    value: string,
    placeholder: string,
    set: (value: string) => void,
    list?: string,
  ) {
    return h("input", {
      id,
      type: "text",
      value,
      placeholder,
      autocomplete: "off",
      list,
      oninput: (event) => {
        set((event.target as HTMLInputElement).value);
        save();
        renderFooter();
      },
    });
  }

  // ---------- review ----------

  function activeCounts(current: Plan) {
    const base = planStats(current);
    let adds = 0;
    let updates = 0;
    let exists = 0;
    let checks = 0;
    let writeOps = 0;

    for (const list of current.lists) {
      if (list.action === "create") writeOps += 1;
      else if (list.updateVisuals) writeOps += 1;
      const missingCats = [...list.categories].filter(([, id]) => !id).length;
      if (missingCats > 0) writeOps += 1;

      for (const item of list.items) {
        if (item.action === "exists") {
          exists += 1;
          continue;
        }
        if (item.action === "update") {
          updates += 1;
          writeOps += 1;
          continue;
        }
        const dec = decisions.get(item);
        if (dec && "skip" in dec) {
          exists += 1;
          continue;
        }
        adds += 1;
        writeOps += 1;
        if (
          item.resolution.kind === "not_found" ||
          (item.resolution.kind === "matched" && !item.resolution.confident)
        ) {
          checks += 1;
        }
      }
    }

    return {
      ...base,
      adds,
      updates,
      exists,
      checks,
      writeOps,
    };
  }

  function renderReview(current: Plan): void {
    const m = t();
    const c = activeCounts(current);
    const nodes: (HTMLElement | false)[] = [
      h(
        "div",
        { class: "stats" },
        stat(c.adds, m.statToAdd, "good"),
        stat(c.updates, m.statToUpdate, c.updates ? "info" : ""),
        stat(c.checks, m.statToCheck, c.checks ? "warn" : ""),
        stat(c.exists, m.statExisting, ""),
      ),
      c.isLargeBatch &&
        h(
          "div",
          { class: "alert warn" },
          icon("alert", 15),
          h("span", {}, m.largeBatchWarn(c.adds + c.updates, current.lists.length)),
        ),
      c.publicCreates > 0 &&
        h(
          "div",
          { class: "alert warn" },
          icon("alert", 15),
          h("span", {}, m.publicListWarn(c.publicCreates)),
        ),
      current.skippedSearches > 0 &&
        h("p", { class: "hint" }, m.skippedSearchesNote(current.skippedSearches)),
      c.checks > 0 && h("p", { class: "hint" }, m.yellowHint),
      c.adds + c.updates + c.visualUpdates === 0 &&
        h("div", { class: "alert info" }, m.allAlreadyThere),
      pacingControl(),
    ];
    body.replaceChildren(
      ...nodes.filter((node): node is HTMLElement => node !== false),
      ...current.lists.map((list) => listCard(list)),
    );
  }

  function stat(n: number, label: string, tone: string): HTMLElement {
    return h("div", { class: `stat ${tone}` }, h("b", {}, n), h("span", {}, label));
  }

  function listCard(list: PlannedList): HTMLElement {
    const m = t();
    const toProcess = list.items.filter((i) => i.action === "add" || i.action === "update");
    const present = list.items.filter((i) => i.action === "exists");
    toProcess.sort((a, b) => {
      const aWarn = a.action === "add" && needsReview(a);
      const bWarn = b.action === "add" && needsReview(b);
      return Number(bWarn) - Number(aWarn);
    });

    const newCategories = [...list.categories].filter(([, id]) => !id).map(([title]) => title);
    const activeImage = list.visuals.coverImage ?? list.visuals.bannerImage;
    const bgColor = list.visuals.color || "#181a20";
    const heroStyle = activeImage
      ? `background-color:${bgColor};background-image:url("${activeImage.replace(/"/g, "")}")`
      : `background:linear-gradient(135deg, ${bgColor} 0%, #0f172a 100%)`;

    const coverEl =
      activeImage && isSafeHttpUrl(activeImage)
        ? h("img", {
            class: "hero-cover",
            src: activeImage,
            alt: "",
            referrerpolicy: "no-referrer",
          })
        : h("div", { class: "hero-cover" }, list.title.charAt(0).toUpperCase() || "L");

    const layoutBadge =
      list.visuals.layout && list.visuals.layout !== "list"
        ? h("span", { class: "badge" }, m.layoutLabels[list.visuals.layout])
        : null;

    const hero = h(
      "div",
      { class: "card-hero", style: heroStyle },
      coverEl,
      h(
        "div",
        { class: "hero-text" },
        h(
          "div",
          { class: "hero-top" },
          h("span", { class: "hero-title" }, list.title),
          h("span", { class: "badge" }, list.action === "create" ? m.badgeNew : m.badgeExisting),
          layoutBadge,
        ),
        list.visuals.description
          ? h("div", { class: "hero-desc" }, list.visuals.description)
          : null,
        h(
          "div",
          { class: "hero-meta" },
          `${m.typeLabels[list.type]}${list.action === "create" ? ` · ${list.isPublic ? m.publicWord : m.privateWord}` : ""}`,
        ),
      ),
    );

    const setListImage = (url?: string) => {
      if (url) {
        list.visuals.coverImage = url;
        list.visuals.bannerImage = url;
      } else {
        delete list.visuals.coverImage;
        delete list.visuals.bannerImage;
      }
      list.updateVisuals = true;
    };

    const coverPicker = h(
      "div",
      { class: "cover-picker" },
      h(
        "div",
        { class: "picker-bar" },
        h("span", { class: "slot-title" }, icon("banner", 13), m.pickTargetLabel),
        activeImage
          ? h(
              "button",
              {
                type: "button",
                class: "slot-clear",
                onclick: () => {
                  setListImage(undefined);
                  render();
                },
              },
              m.clearSlot,
            )
          : null,
      ),
      h(
        "div",
        { class: "cover-url-row" },
        h("input", {
          type: "url",
          value: activeImage ?? "",
          placeholder: m.coverUrlPlaceholder,
          oninput: (event) => {
            const val = (event.target as HTMLInputElement).value.trim();
            if (!val) {
              setListImage(undefined);
              hero.style.backgroundImage = "";
              renderFooter();
            } else if (isSafeHttpUrl(val)) {
              setListImage(val);
              hero.style.backgroundImage = `url("${val.replace(/"/g, "")}")`;
              renderFooter();
            }
          },
          onchange: () => render(),
        }),
      ),
      list.coverCandidates.length > 0 ? h("span", { class: "hint" }, m.pickCoverHint) : null,
      list.coverCandidates.length > 0
        ? h(
            "div",
            { class: "poster-strip" },
            ...list.coverCandidates.slice(0, 14).map((cand) => {
              const isSelected = activeImage === cand.image;
              return h(
                "button",
                {
                  type: "button",
                  class: `poster-opt${isSelected ? " active" : ""}`,
                  title: cand.title,
                  onclick: () => {
                    setListImage(cand.image);
                    render();
                  },
                },
                h("img", {
                  src: cand.image,
                  alt: cand.title,
                  loading: "lazy",
                  referrerpolicy: "no-referrer",
                }),
                isSelected ? h("span", { class: "pin" }, m.setAsCover) : null,
              );
            }),
          )
        : null,
    );

    return h(
      "section",
      { class: "card" },
      hero,
      coverPicker,
      newCategories.length > 0 &&
        h("div", { class: "meta pad" }, m.newCategories(newCategories.join(", "))),
      ...toProcess.map((planned) => itemRow(planned, list)),
      present.length > 0 &&
        h(
          "details",
          { class: "present" },
          h("summary", {}, m.alreadyOnList(present.length)),
          h("ul", {}, ...present.map((p) => h("li", {}, p.item.title))),
        ),
    );
  }

  function needsReview(planned: PlannedItem): boolean {
    return (
      planned.resolution.kind === "not_found" ||
      (planned.resolution.kind === "matched" && !planned.resolution.confident)
    );
  }

  function itemRow(planned: PlannedItem, list: PlannedList): HTMLElement {
    const m = t();
    const { item, resolution } = planned;

    if (planned.action === "update") {
      return h(
        "div",
        { class: "item upd" },
        thumb(item.image ?? planned.existingItem?.image ?? undefined, item.title),
        h(
          "div",
          { class: "info" },
          h(
            "div",
            { class: "name" },
            item.title,
            h("span", { class: "badge update" }, m.updateMetadataBadge),
            item.category ? h("span", { class: "tag" }, item.category) : null,
          ),
          itemExtras(item),
        ),
      );
    }

    const decision = decisions.get(planned);
    const chosen: SearchHit | undefined =
      decision && "use" in decision
        ? decision.use
        : resolution.kind === "matched"
          ? resolution.hit
          : undefined;
    const showText = decision ? !("use" in decision) : resolution.kind !== "matched";
    const category = item.category ? h("span", { class: "tag" }, item.category) : null;
    const isExpanded = expandedRows.has(planned) || needsReview(planned);
    const canSearch = searchTypeFor(item, list.type) !== null;

    let tone = "";
    if (resolution.kind === "not_found") tone = "miss";
    else if (resolution.kind === "matched" && !resolution.confident) tone = "ask";

    let detail: Node;
    if (isExpanded) {
      const candidates = resolution.kind === "free" ? [] : resolution.candidates.slice(0, 8);
      const currentDec: Decision =
        decision ?? (resolution.kind === "matched" ? { use: resolution.hit } : { free: true });

      const select = h(
        "select",
        {
          "aria-label": `Match for ${item.title}`,
          onchange: (event) => {
            const value = (event.target as HTMLSelectElement).value;
            const hit = candidates[Number(value)];
            decisions.set(
              planned,
              value === "free"
                ? { free: true }
                : value === "skip"
                  ? { skip: true }
                  : { use: hit as SearchHit },
            );
            render();
          },
        },
        ...candidates.map((hit, index) =>
          h(
            "option",
            { value: String(index), selected: "use" in currentDec && currentDec.use === hit },
            describe(hit),
          ),
        ),
        h("option", { value: "free", selected: "free" in currentDec }, m.addAsText),
        h("option", { value: "skip", selected: "skip" in currentDec }, m.dontAdd),
      );

      let researchBar: HTMLElement | null = null;
      if (canSearch) {
        const searchInput = h("input", {
          type: "text",
          value: item.title,
          placeholder: m.researchPlaceholder,
        }) as HTMLInputElement;
        const searchBtn = h(
          "button",
          {
            onclick: async () => {
              const q = searchInput.value.trim();
              if (!q) return;
              searchBtn.disabled = true;
              searchBtn.textContent = m.searching;
              try {
                const stype = searchTypeFor(item, list.type);
                const hits = await client.search(q, {
                  ...(stype ? { type: stype } : {}),
                  limit: 8,
                  bypassCache: true,
                });
                if (hits.length > 0) {
                  planned.resolution = {
                    kind: "matched",
                    hit: hits[0] as SearchHit,
                    confident: false,
                    candidates: hits,
                  };
                  decisions.set(planned, { use: hits[0] as SearchHit });
                  for (const hit of hits) {
                    if (
                      hit.image &&
                      isSafeHttpUrl(hit.image) &&
                      !list.coverCandidates.some((c) => c.image === hit.image)
                    ) {
                      list.coverCandidates.push({ title: hit.title, image: hit.image.trim() });
                    }
                  }
                } else {
                  planned.resolution = { kind: "not_found", candidates: [] };
                  decisions.set(planned, { free: true });
                }
                render();
              } catch (err) {
                setError(errorText(err));
              } finally {
                searchBtn.disabled = false;
                searchBtn.textContent = m.researchBtn;
              }
            },
          },
          m.researchBtn,
        ) as HTMLButtonElement;
        researchBar = h("div", { class: "research" }, searchInput, searchBtn);
      }

      detail = h(
        "div",
        { class: "pick" },
        resolution.kind === "not_found" && h("span", { class: "why" }, m.notFoundInCatalog),
        select,
        researchBar,
      );
    } else {
      detail = h(
        "span",
        { class: "sub" },
        chosen ? (chosen.subtitle ?? "") : (item.subtitle ?? m.textItem),
      );
    }

    const previewImg = item.image ?? (showText ? undefined : (chosen?.image ?? undefined));

    return h(
      "div",
      { class: `item ${tone}${decision && "skip" in decision ? " skipped" : ""}` },
      thumb(previewImg, item.title),
      h(
        "div",
        { class: "info" },
        h(
          "div",
          { class: "name-row" },
          h("div", { class: "name" }, showText || !chosen ? item.title : chosen.title, category),
          !isExpanded
            ? h(
                "button",
                {
                  class: "edit-btn",
                  onclick: () => {
                    expandedRows.add(planned);
                    render();
                  },
                },
                m.changeMatch,
              )
            : null,
        ),
        detail,
        itemExtras(item),
      ),
    );
  }

  function itemExtras(item: PlannedItem["item"]): HTMLElement | null {
    const m = t();
    const parts: Node[] = [];
    if (item.rating !== undefined) {
      parts.push(h("span", { class: "star" }, icon("star", 12), String(item.rating)));
    }
    if (item.note) {
      const clipped = item.note.length > 60 ? `${item.note.slice(0, 60)}…` : item.note;
      parts.push(h("span", {}, `“${clipped}”`));
    }
    if (item.link) {
      parts.push(h("span", { class: "extra-pill" }, icon("link", 12), m.linkBadge));
    }
    if (item.image) {
      parts.push(h("span", { class: "extra-pill" }, icon("image", 12), m.coverBadge));
    }
    return parts.length > 0 ? h("div", { class: "extras" }, ...parts) : null;
  }

  function thumb(imageUrl: string | undefined, title: string): HTMLElement {
    const image = imageUrl?.trim();
    if (!image || !isSafeHttpUrl(image)) {
      return h("div", { class: "thumb letter" }, title.trim().charAt(0).toUpperCase() || "•");
    }
    const img = h("img", {
      class: "thumb",
      src: image,
      alt: "",
      loading: "lazy",
      referrerpolicy: "no-referrer",
    });
    img.addEventListener("error", () =>
      img.replaceWith(h("div", { class: "thumb letter" }, title.charAt(0).toUpperCase() || "•")),
    );
    return img;
  }

  function renderDone(): void {
    if (doneMode === "delete" && deleteResult) {
      renderDeleteDone(deleteResult);
      return;
    }
    const m = t();
    const stopped = results.find((r) => r.stopped)?.stopped;
    const failed = results.some((r) => r.failed.length > 0);
    const hasWarnings = results.some((r) => r.warnings.length > 0);
    const tone = stopped ? "bad" : failed || hasWarnings ? "warn" : "";

    body.replaceChildren(
      h(
        "div",
        { class: `done ${tone}` },
        h("div", { class: "big" }, icon(stopped ? "shield" : failed ? "alert" : "check", 24)),
        h("strong", {}, stopped ? m.doneStopped : failed || hasWarnings ? m.doneWarn : m.doneOk),
      ),
      ...(stopped
        ? [h("div", { class: "alert warn" }, icon("shield", 15), h("span", {}, stopped.message))]
        : []),
      ...results.map((r) =>
        h(
          "section",
          { class: "card" },
          h(
            "div",
            { class: "card-head" },
            h("span", { class: "title" }, r.title),
            r.url
              ? h(
                  "a",
                  { href: r.url, class: "open", rel: "noopener noreferrer" },
                  m.openLink,
                  icon("external", 13),
                )
              : null,
          ),
          h(
            "div",
            { class: "meta pad" },
            m.summaryLine({
              created: r.created,
              visualsUpdated: r.visualsUpdated,
              added: r.added.length,
              updated: r.updated.length,
              skipped: r.skipped.length,
            }),
          ),
          r.warnings.length > 0 &&
            h("ul", { class: "warns" }, ...r.warnings.map((w) => h("li", {}, w))),
          r.failed.length > 0 &&
            h(
              "ul",
              { class: "fails" },
              ...r.failed.map((f) => h("li", {}, `${f.title}: ${f.error}`)),
            ),
        ),
      ),
    );
  }

  function renderDeleteDone(res: DeleteListsResult): void {
    const m = t();
    const failed = res.failed.length > 0;
    const tone = res.stopped ? "bad" : failed ? "warn" : "";

    body.replaceChildren(
      h(
        "div",
        { class: `done ${tone}` },
        h("div", { class: "big" }, icon(res.stopped ? "shield" : failed ? "alert" : "check", 24)),
        h(
          "strong",
          {},
          res.stopped ? m.doneStopped : failed ? m.doneWarn : m.deleteDoneTitle(res.deleted.length),
        ),
      ),
      ...(res.stopped
        ? [
            h(
              "div",
              { class: "alert warn" },
              icon("shield", 15),
              h("span", {}, res.stopped.message),
            ),
          ]
        : []),
      h(
        "section",
        { class: "card" },
        h("div", { class: "meta pad" }, m.deleteDoneSummary(res.deleted.length, res.failed.length)),
        res.deleted.length > 0 &&
          h(
            "details",
            { class: "present", open: res.deleted.length <= 8 },
            h("summary", {}, m.deleteDoneTitle(res.deleted.length)),
            h("ul", {}, ...res.deleted.map((l) => h("li", {}, l.title))),
          ),
        res.failed.length > 0 &&
          h(
            "ul",
            { class: "fails" },
            ...res.failed.map((f) => h("li", {}, `${f.list.title}: ${f.error}`)),
          ),
      ),
    );
  }

  // ---------- actions ----------

  function buildSpec(): Spec {
    const m = t();
    if (draft.mode === "yaml") return parseSpecYaml(draft.yaml);
    const parsed = parseSectionedLines(draft.lines, draft.category);
    if (parsed.total === 0) throw new Error(m.errAddOneTitle);
    let title: string;
    let type: ListType;
    if (draft.listId) {
      const list = lists?.find((l) => l.uid === draft.listId);
      if (!list) throw new Error(m.errListMissing);
      title = list.title;
      type = fromApiListType(list.type);
    } else {
      title = draft.newTitle.trim();
      if (!title) throw new Error(m.errNeedListName);
      type = draft.newType;
    }

    const coverImg =
      draft.coverMode === "auto"
        ? "auto"
        : draft.coverMode === "custom" && draft.coverUrl.trim()
          ? draft.coverUrl.trim()
          : draft.coverMode === "none"
            ? "none"
            : undefined;

    const listObj: Record<string, unknown> = {
      title,
      type,
      ...(!draft.listId && draft.newLayout !== "list" ? { layout: draft.newLayout } : {}),
      ...(!draft.listId && draft.newLayout === "ranked" ? { ranked: true } : {}),
      public: draft.isPublic,
      ...(draft.description.trim() ? { description: draft.description.trim() } : {}),
      ...(coverImg ? { cover: coverImg } : {}),
      ...(draft.color.trim() ? { color: draft.color.trim() } : {}),
      ...(Object.keys(parsed.categories).length > 0 ? { categories: parsed.categories } : {}),
      ...(parsed.items.length > 0 ? { items: parsed.items } : {}),
    };
    return parseSpec({ lists: [listObj] });
  }

  function canReview(): boolean {
    if (draft.mode === "yaml") return draft.yaml.trim().length > 0;
    return (
      parseSectionedLines(draft.lines, draft.category).total > 0 &&
      (draft.listId !== "" || draft.newTitle.trim().length > 0)
    );
  }

  async function runBackupAll(): Promise<void> {
    if (!lists || lists.length === 0) return;
    setError();
    activeAbort = new AbortController();
    progress = { label: t().loadingAccount, done: 0, total: lists.length };
    renderFooter();
    try {
      const exported = await exportAllLists(client, lists, {
        signal: activeAbort.signal,
        onProgress: (label) => {
          if (!progress) return;
          progress.done += 1;
          progress.label = label;
          renderFooter();
        },
      });
      progress = undefined;
      activeAbort = undefined;
      setYaml(specToYaml(exported));
    } catch (error) {
      progress = undefined;
      activeAbort = undefined;
      setError(errorText(error));
      renderFooter();
    }
  }

  async function runBackupSelected(): Promise<void> {
    if (!lists || lists.length === 0) return;
    const selected = selectedLists();
    const target = selected.length > 0 ? selected : lists;
    setError();
    activeAbort = new AbortController();
    progress = { label: t().loadingAccount, done: 0, total: target.length };
    renderFooter();
    try {
      const exported = await exportAllLists(client, target, {
        signal: activeAbort.signal,
        onProgress: (label) => {
          if (!progress) return;
          progress.done += 1;
          progress.label = label;
          renderFooter();
        },
      });
      progress = undefined;
      activeAbort = undefined;
      const stamp = new Date().toISOString().slice(0, 10);
      downloadText(`hypelist-backup-${stamp}.yaml`, specToYaml(exported));
      renderFooter();
    } catch (error) {
      progress = undefined;
      activeAbort = undefined;
      setError(errorText(error));
      renderFooter();
    }
  }

  async function runDeleteSelected(): Promise<void> {
    const m = t();
    const target = selectedLists();
    if (target.length === 0) return;
    setError();
    confirmDelete = false;
    activeAbort = new AbortController();
    progress = {
      label: m.deletingProgress(0, target.length, target[0]?.title ?? ""),
      done: 0,
      total: target.length,
    };
    renderFooter();
    try {
      const res = await deleteLists(client, target, {
        signal: activeAbort.signal,
        onProgress: (step) => {
          if (!progress) return;
          progress.done += 1;
          const title = step.split(": ").slice(1).join(": ");
          progress.label = m.deletingProgress(progress.done, target.length, title);
          renderFooter();
        },
      });
      deleteResult = res;
      doneMode = "delete";
      for (const removed of res.deleted) {
        selectedListIds.delete(removed.uid);
        if (draft.listId === removed.uid) {
          draft.listId = "";
          save();
        }
      }
      progress = undefined;
      activeAbort = undefined;
      lists = undefined;
      categories.clear();
      if (client.cooldownRemainingMs() === 0) void loadLists();
      go("done");
    } catch (error) {
      progress = undefined;
      activeAbort = undefined;
      setError(errorText(error));
      renderFooter();
    }
  }

  async function review(): Promise<void> {
    const m = t();
    setError();
    let spec: Spec;
    try {
      spec = buildSpec();
    } catch (error) {
      return setError(errorText(error));
    }

    const total = spec.lists.reduce((sum, list) => sum + listItems(list).length, 0);
    activeAbort = new AbortController();
    progress = { label: m.loadingAccount, done: 0, total: Math.max(1, total) };
    renderFooter();
    try {
      plan = await buildPlan(client, spec, {
        signal: activeAbort.signal,
        updateExisting: draft.updateExisting,
        autoCover: draft.mode === "simple" ? draft.coverMode === "auto" : true,
        onProgress: (step) => {
          if (!progress) return;
          if (step.includes(": ")) {
            progress.done += 1;
            const itemName = step.split(": ").slice(1).join(": ");
            progress.label = m.lookingUp(progress.done, total, itemName);
          } else {
            progress.label = m.loadingAccount;
          }
          renderFooter();
        },
      });

      if (draft.mode === "simple" && draft.cloneCoverListId && lists) {
        const src = lists.find((l) => l.uid === draft.cloneCoverListId);
        const srcVisuals = src ? extractListVisuals(src) : undefined;
        const target = plan.lists[0];
        if (srcVisuals?.rawCover && target) {
          target.visuals.rawCover = { ...srcVisuals.rawCover };
          target.updateVisuals = true;
        }
      }

      decisions.clear();
      expandedRows.clear();
      for (const list of plan.lists) {
        for (const item of list.items) {
          if (item.action !== "add") continue;
          if (item.resolution.kind === "not_found") decisions.set(item, { free: true });
          else if (item.resolution.kind === "matched" && !item.resolution.confident) {
            decisions.set(item, { use: item.resolution.hit });
          }
        }
      }
      progress = undefined;
      activeAbort = undefined;
      go("review");
    } catch (error) {
      progress = undefined;
      activeAbort = undefined;
      setError(errorText(error));
      renderFooter();
    }
  }

  async function apply(): Promise<void> {
    if (!plan) return;
    const m = t();
    const current = plan;
    const counts = activeCounts(current);
    const total = Math.max(1, counts.adds + counts.updates);
    activeAbort = new AbortController();
    progress = { label: m.saving, done: 0, total };
    renderFooter();
    try {
      results = await applyPlan(client, current, {
        signal: activeAbort.signal,
        decide: async (planned, list) => decisions.get(planned) ?? bestGuess(planned, list),
        onProgress: (step) => {
          if (!progress) return;
          if (step.includes(": adding ")) {
            progress.done += 1;
            progress.label = m.addingProgress(progress.done, total);
          } else if (step.includes(": updating ")) {
            progress.done += 1;
            progress.label = m.updatingProgress(progress.done, total);
          } else {
            progress.label = step;
          }
          renderFooter();
        },
      });
      plan = undefined;
      doneMode = "apply";
      progress = undefined;
      activeAbort = undefined;
      lists = undefined;
      categories.clear();
      if (client.cooldownRemainingMs() === 0) void loadLists();
      go("done");
    } catch (error) {
      progress = undefined;
      activeAbort = undefined;
      plan = undefined;
      setError(errorText(error));
      go("compose");
    }
  }

  function startOver(): void {
    if (draft.mode === "simple") draft.lines = "";
    save();
    go("compose");
  }
}

function downloadText(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/yaml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function describe(hit: SearchHit): string {
  return hit.subtitle ? `${hit.title} — ${hit.subtitle}` : hit.title;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
