import { HypelistClient } from "../api/client.ts";
import { fromApiListType, LIST_TYPES, type ListType } from "../api/endpoints.ts";
import type { Category, ListSummary, SearchHit } from "../api/schemas.ts";
import { type ApplyResult, applyPlan, bestGuess, type Decision } from "../core/apply.ts";
import { exportList, specToYaml } from "../core/export.ts";
import { buildPlan, type Plan, type PlannedItem, type PlannedList } from "../core/plan.ts";
import { listItems, parseSpec, parseSpecYaml, type Spec } from "../core/spec.ts";
import { pageAuth, pageUser } from "./auth.ts";
import { h } from "./dom.ts";
import { STYLES } from "./styles.ts";

const DRAFT_KEY = "hypelist-sync:draft:v2";

const TYPE_LABELS: Record<ListType, string> = {
  movies: "Movies",
  tv: "TV shows",
  books: "Books",
  music: "Music",
  games: "Games",
  places: "Places",
  mixed: "Mixed (search everything)",
  checklist: "Checklist",
  products: "Products",
  links: "Links",
  fitness: "Fitness",
  other: "Other (text only)",
};

const EXAMPLE_YAML = `lists:
  - title: Movies to watch
    type: movies
    categories:
      To Watch:
        - Interstellar
        - Dune (2021)          # a year picks the right one
      Watched:
        - { title: The Matrix, rating: 4.5, note: Rewatch soon }
  - title: Weekend trip
    type: checklist
    items: [Book the hotel, Pack the camera]
`;

interface Draft {
  mode: "simple" | "yaml";
  listId: string;
  newTitle: string;
  newType: ListType;
  category: string;
  lines: string;
  yaml: string;
}

const EMPTY_DRAFT: Draft = {
  mode: "simple",
  listId: "",
  newTitle: "",
  newType: "movies",
  category: "",
  lines: "",
  yaml: EXAMPLE_YAML,
};

function loadDraft(): Draft {
  try {
    return { ...EMPTY_DRAFT, ...JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "{}") };
  } catch {
    return { ...EMPTY_DRAFT };
  }
}

/** "1. Dune (2021)" / "- Dune" / "• Dune" -> "Dune (2021)"; blank lines and # comments are dropped. */
export function parseLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));
}

export function mountPanel(): void {
  const host = h("div", { id: "hypelist-sync" });
  const shadow = host.attachShadow({ mode: "open" });
  document.documentElement.append(host);

  const client = new HypelistClient(pageAuth);
  const draft = loadDraft();
  let view: "compose" | "review" | "done" = "compose";
  let lists: ListSummary[] | undefined;
  const categories = new Map<string, Category[]>();
  let plan: Plan | undefined;
  const decisions = new Map<PlannedItem, Decision>();
  let results: ApplyResult[] = [];
  let progress: { label: string; done: number; total: number } | undefined;

  const userLabel = h("span", { class: "user" });
  const errorBox = h("div", { class: "alert error", role: "alert" });
  const body = h("div", { class: "body" });
  const footer = h("footer");
  const panel = h(
    "aside",
    { class: "panel", hidden: true, "aria-label": "Bulk add to Hypelist" },
    h(
      "header",
      {},
      h("div", { class: "brand" }, h("strong", {}, "Bulk add"), userLabel),
      h("button", { class: "icon", title: "Close (Esc)", onclick: () => toggle(false) }, "✕"),
    ),
    errorBox,
    body,
    footer,
  );
  const launcher = h("button", { class: "launcher", onclick: () => toggle(true) }, "＋ Bulk add");
  shadow.append(h("style", {}, STYLES), h("div", { class: "root" }, launcher, panel));

  shadow.addEventListener("keydown", (event) => {
    if ((event as KeyboardEvent).key === "Escape") toggle(false);
    event.stopPropagation(); // keep the site's keyboard shortcuts out of our inputs
  });

  function save(): void {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }

  function setError(text = ""): void {
    errorBox.textContent = text;
  }

  function toggle(open: boolean): void {
    panel.hidden = !open;
    launcher.hidden = open;
    if (!open) return;
    const user = pageUser();
    userLabel.textContent = user?.username ? `@${user.username}` : user ? "" : "not signed in";
    if (!user) setError("Sign in to Hypelist to use Bulk add.");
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
    if (progress) {
      const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;
      footer.replaceChildren(
        h(
          "div",
          { class: "progress" },
          h("div", { class: "bar" }, h("span", { style: `width:${pct}%` })),
          h("span", { class: "label" }, progress.label),
        ),
      );
      return;
    }
    if (view === "compose") {
      footer.replaceChildren(
        h(
          "button",
          { class: "primary", disabled: !canReview(), onclick: () => void review() },
          "Review changes",
        ),
      );
    } else if (view === "review" && plan) {
      const adds = countAdds(plan);
      footer.replaceChildren(
        h("button", { class: "ghost", onclick: () => go("compose") }, "Back"),
        h(
          "button",
          { class: "primary", disabled: adds === 0, onclick: () => void apply() },
          adds === 0 ? "Nothing to add" : `Add ${adds} item${adds === 1 ? "" : "s"}`,
        ),
      );
    } else {
      footer.replaceChildren(
        h("button", { class: "primary", onclick: () => startOver() }, "Add more"),
      );
    }
  }

  function go(next: typeof view): void {
    view = next;
    setError();
    render();
  }

  function renderCompose(): void {
    const tabs = h(
      "div",
      { class: "tabs", role: "tablist" },
      ...(["simple", "yaml"] as const).map((mode) =>
        h(
          "button",
          {
            role: "tab",
            class: draft.mode === mode ? "active" : "",
            "aria-selected": String(draft.mode === mode),
            onclick: () => {
              draft.mode = mode;
              save();
              render();
            },
          },
          mode === "simple" ? "Simple" : "YAML (advanced)",
        ),
      ),
    );
    body.replaceChildren(tabs, ...(draft.mode === "simple" ? simpleForm() : yamlForm()));
  }

  function simpleForm(): Node[] {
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
      h("option", { value: "", selected: draft.listId === "" }, "＋ New list"),
      ...(lists ?? []).map((list) =>
        h(
          "option",
          { value: list.uid, selected: draft.listId === list.uid },
          `${list.title} · ${TYPE_LABELS[fromApiListType(list.type)]}`,
        ),
      ),
    );
    const isNew = draft.listId === "";
    const known = categories.get(draft.listId) ?? [];
    const lines = parseLines(draft.lines);
    const count = h(
      "span",
      { class: "count" },
      lines.length ? `${lines.length} title${lines.length === 1 ? "" : "s"}` : "",
    );

    return [
      field(
        "List",
        "hs-list",
        listSelect,
        !lists ? h("span", { class: "hint" }, "Loading your lists…") : null,
      ),
      isNew &&
        h(
          "div",
          { class: "grid2" },
          field(
            "Name",
            "hs-name",
            input(
              "hs-name",
              draft.newTitle,
              "e.g. Movies to watch",
              (value) => (draft.newTitle = value),
            ),
          ),
          field(
            "Type",
            "hs-type",
            h(
              "select",
              {
                id: "hs-type",
                onchange: (event) => {
                  draft.newType = (event.target as HTMLSelectElement).value as ListType;
                  save();
                },
              },
              ...(Object.keys(LIST_TYPES) as ListType[]).map((type) =>
                h("option", { value: type, selected: draft.newType === type }, TYPE_LABELS[type]),
              ),
            ),
          ),
        ),
      field(
        "Category",
        "hs-cat",
        input(
          "hs-cat",
          draft.category,
          known.length ? "Optional, pick or type" : "Optional",
          (value) => (draft.category = value),
          "hs-cats",
        ),
        h("datalist", { id: "hs-cats" }, ...known.map((c) => h("option", { value: c.title }))),
      ),
      field(
        "Titles",
        "hs-lines",
        h("textarea", {
          id: "hs-lines",
          rows: 9,
          spellcheck: "false",
          placeholder: "One per line, e.g.\nInterstellar\nDune (2021)\nThe Matrix",
          value: draft.lines,
          oninput: (event) => {
            draft.lines = (event.target as HTMLTextAreaElement).value;
            save();
            const n = parseLines(draft.lines).length;
            count.textContent = n ? `${n} title${n === 1 ? "" : "s"}` : "";
            renderFooter();
          },
        }),
        h(
          "div",
          { class: "hint row" },
          h(
            "span",
            {},
            "Add the year in parentheses to pick the right one. Titles already on the list are skipped.",
          ),
          count,
        ),
      ),
    ].filter((node): node is HTMLElement => !!node);
  }

  function yamlForm(): Node[] {
    const fileInput = h("input", {
      type: "file",
      accept: ".yaml,.yml,.json,.txt",
      hidden: true,
      onchange: async (event) => {
        const file = (event.target as HTMLInputElement).files?.[0];
        if (file) setYaml(await file.text());
      },
    });
    const loadSelect = h(
      "select",
      {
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
      h("option", { value: "" }, "One of my lists…"),
      ...(lists ?? []).map((list) => h("option", { value: list.uid }, list.title)),
    );
    return [
      h(
        "div",
        { class: "row start" },
        h("span", { class: "hint" }, "Start from"),
        h("button", { class: "chip", onclick: () => setYaml(EXAMPLE_YAML) }, "Example"),
        h("button", { class: "chip", onclick: () => fileInput.click() }, "File…"),
        loadSelect,
        fileInput,
      ),
      h("textarea", {
        class: "code",
        rows: 16,
        spellcheck: "false",
        value: draft.yaml,
        oninput: (event) => {
          draft.yaml = (event.target as HTMLTextAreaElement).value;
          save();
          renderFooter();
        },
      }),
      h(
        "p",
        { class: "hint" },
        "Several lists at once, with categories, notes and ratings. Handy when an AI organizes your titles: ask it for this format.",
      ),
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

  function renderReview(current: Plan): void {
    const items = current.lists.flatMap((list) => list.items);
    const adds = items.filter((i) => i.action === "add").length;
    const exists = items.length - adds;
    const asks = decisions.size;
    const nodes: (HTMLElement | false)[] = [
      h(
        "div",
        { class: "stats" },
        stat(adds, "to add", "good"),
        stat(asks, "to check", asks ? "warn" : ""),
        stat(exists, "already there", ""),
      ),
      asks > 0 &&
        h(
          "p",
          { class: "hint" },
          "Yellow rows had more than one possible match. Pick the right one or leave the suggestion.",
        ),
      adds === 0 && h("div", { class: "alert info" }, "Everything is already on your lists."),
    ];
    body.replaceChildren(
      ...nodes.filter((node) => node !== false),
      ...current.lists.map((list) => listCard(list)),
    );
  }

  function stat(n: number, label: string, tone: string): HTMLElement {
    return h("div", { class: `stat ${tone}` }, h("b", {}, n), h("span", {}, label));
  }

  function listCard(list: PlannedList): HTMLElement {
    const toAdd = list.items.filter((i) => i.action === "add");
    const present = list.items.filter((i) => i.action === "exists");
    toAdd.sort((a, b) => Number(decisions.has(b)) - Number(decisions.has(a)));
    const newCategories = [...list.categories].filter(([, id]) => !id).map(([title]) => title);
    return h(
      "section",
      { class: "card" },
      h(
        "div",
        { class: "card-head" },
        h("span", { class: "title" }, list.title),
        h(
          "span",
          { class: `badge ${list.action}` },
          list.action === "create" ? "New list" : "Existing",
        ),
        h(
          "span",
          { class: "meta" },
          `${TYPE_LABELS[list.type]}${list.action === "create" ? ` · ${list.isPublic ? "public" : "private"}` : ""}`,
        ),
      ),
      newCategories.length > 0 &&
        h("div", { class: "meta pad" }, `New categories: ${newCategories.join(", ")}`),
      ...toAdd.map((planned) => itemRow(planned)),
      present.length > 0 &&
        h(
          "details",
          { class: "present" },
          h("summary", {}, `${present.length} already on the list`),
          h("ul", {}, ...present.map((p) => h("li", {}, p.item.title))),
        ),
    );
  }

  function itemRow(planned: PlannedItem): HTMLElement {
    const { item, resolution } = planned;
    const decision = decisions.get(planned);
    const chosen: SearchHit | undefined =
      decision && "use" in decision
        ? decision.use
        : resolution.kind === "matched"
          ? resolution.hit
          : undefined;
    const showText = decision ? !("use" in decision) : resolution.kind !== "matched";
    const category = item.category ? h("span", { class: "tag" }, item.category) : null;

    let tone = "";
    let detail: Node;
    if (decision) {
      tone = resolution.kind === "not_found" ? "miss" : "ask";
      const candidates = resolution.kind === "free" ? [] : resolution.candidates.slice(0, 8);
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
            row.replaceWith(itemRow(planned));
          },
        },
        ...candidates.map((hit, index) =>
          h(
            "option",
            { value: String(index), selected: "use" in decision && decision.use === hit },
            describe(hit),
          ),
        ),
        h(
          "option",
          { value: "free", selected: "free" in decision },
          "Add as text (no catalog match)",
        ),
        h("option", { value: "skip", selected: "skip" in decision }, "Don't add"),
      );
      detail = h(
        "div",
        { class: "pick" },
        resolution.kind === "not_found" && h("span", { class: "why" }, "Not found in the catalog."),
        select,
      );
    } else {
      detail = h("span", { class: "sub" }, chosen ? (chosen.subtitle ?? "") : "Text item");
    }

    const row = h(
      "div",
      { class: `item ${tone}${decision && "skip" in decision ? " skipped" : ""}` },
      thumb(showText ? undefined : chosen, item.title),
      h(
        "div",
        { class: "info" },
        h("div", { class: "name" }, showText || !chosen ? item.title : chosen.title, category),
        detail,
      ),
    );
    return row;
  }

  function thumb(hit: SearchHit | undefined, title: string): HTMLElement {
    const image = hit?.image?.trim();
    if (!image)
      return h("div", { class: "thumb letter" }, title.trim().charAt(0).toUpperCase() || "•");
    const img = h("img", {
      class: "thumb",
      src: image,
      alt: "",
      loading: "lazy",
      referrerpolicy: "no-referrer",
    });
    img.addEventListener("error", () =>
      img.replaceWith(h("div", { class: "thumb letter" }, title.charAt(0).toUpperCase())),
    );
    return img;
  }

  function renderDone(): void {
    const failed = results.some((r) => r.failed.length > 0);
    body.replaceChildren(
      h(
        "div",
        { class: `done ${failed ? "warn" : ""}` },
        h("div", { class: "big" }, failed ? "!" : "✓"),
        h("strong", {}, failed ? "Done, with some errors" : "All set"),
      ),
      ...results.map((r) =>
        h(
          "section",
          { class: "card" },
          h(
            "div",
            { class: "card-head" },
            h("span", { class: "title" }, r.title),
            h("a", { href: r.url, class: "open" }, "Open ↗"),
          ),
          h(
            "div",
            { class: "meta pad" },
            `${r.created ? "Created · " : ""}${r.added.length} added${r.skipped.length ? ` · ${r.skipped.length} skipped` : ""}`,
          ),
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

  // ---------- actions ----------

  function buildSpec(): Spec {
    if (draft.mode === "yaml") return parseSpecYaml(draft.yaml);
    const titles = parseLines(draft.lines);
    if (titles.length === 0) throw new Error("Add at least one title.");
    let title: string;
    let type: ListType;
    if (draft.listId) {
      const list = lists?.find((l) => l.uid === draft.listId);
      if (!list) throw new Error("That list is no longer on your account. Pick another one.");
      title = list.title;
      type = fromApiListType(list.type);
    } else {
      title = draft.newTitle.trim();
      if (!title) throw new Error("Give the new list a name.");
      type = draft.newType;
    }
    const category = draft.category.trim();
    return parseSpec({
      lists: [
        { title, type, ...(category ? { categories: { [category]: titles } } : { items: titles }) },
      ],
    });
  }

  function canReview(): boolean {
    if (draft.mode === "yaml") return draft.yaml.trim().length > 0;
    return (
      parseLines(draft.lines).length > 0 &&
      (draft.listId !== "" || draft.newTitle.trim().length > 0)
    );
  }

  async function review(): Promise<void> {
    setError();
    let spec: Spec;
    try {
      spec = buildSpec();
    } catch (error) {
      return setError(errorText(error));
    }
    const total = spec.lists.reduce((sum, list) => sum + listItems(list).length, 0);
    progress = { label: "Looking up titles…", done: 0, total };
    renderFooter();
    try {
      plan = await buildPlan(client, spec, (step) => {
        if (!progress) return;
        progress.done += 1;
        progress.label = `Looking up ${progress.done} of ${total}: ${step.split(": ").slice(1).join(": ")}`;
        renderFooter();
      });
      decisions.clear();
      for (const list of plan.lists) {
        for (const item of list.items) {
          if (item.action !== "add") continue;
          if (item.resolution.kind === "not_found") decisions.set(item, { free: true });
          else if (item.resolution.kind === "matched" && !item.resolution.confident)
            decisions.set(item, { use: item.resolution.hit });
        }
      }
      progress = undefined;
      go("review");
    } catch (error) {
      progress = undefined;
      setError(errorText(error));
      renderFooter();
    }
  }

  async function apply(): Promise<void> {
    if (!plan) return;
    const current = plan;
    const total = countAdds(current);
    progress = { label: "Saving…", done: 0, total };
    renderFooter();
    try {
      results = await applyPlan(client, current, {
        decide: async (planned, list) => decisions.get(planned) ?? bestGuess(planned, list),
        onProgress: (step) => {
          if (!progress) return;
          if (step.includes(": adding ")) progress.done += 1;
          progress.label = step.includes(": adding ")
            ? `Adding ${progress.done} of ${total}…`
            : step;
          renderFooter();
        },
      });
      plan = undefined;
      progress = undefined;
      lists = undefined;
      categories.clear();
      void loadLists();
      go("done");
    } catch (error) {
      progress = undefined;
      plan = undefined;
      setError(
        `${errorText(error)} Items saved before the error were kept; review again to finish.`,
      );
      go("compose");
    }
  }

  function startOver(): void {
    if (draft.mode === "simple") draft.lines = "";
    save();
    go("compose");
  }
}

function describe(hit: SearchHit): string {
  return hit.subtitle ? `${hit.title} — ${hit.subtitle}` : hit.title;
}

function countAdds(plan: Plan): number {
  return plan.lists.reduce(
    (sum, list) => sum + list.items.filter((i) => i.action === "add").length,
    0,
  );
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
