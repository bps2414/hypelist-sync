import { HypelistClient } from "../api/client.ts";
import type { SearchHit } from "../api/schemas.ts";
import { type ApplyResult, applyPlan, bestGuess, type Decision } from "../core/apply.ts";
import { exportList, specToYaml } from "../core/export.ts";
import { buildPlan, type Plan, type PlannedItem } from "../core/plan.ts";
import { parseSpecYaml } from "../core/spec.ts";
import { pageAuth, pageUser } from "./auth.ts";
import { STYLES } from "./styles.ts";

const DRAFT_KEY = "hypelist-sync:draft";

const EXAMPLE = `# Paste or write your lists here (YAML or JSON).
lists:
  - title: Movies to watch
    type: movies          # movies, tv, books, music, games, places, mixed, checklist, other...
    categories:
      To Watch:
        - Interstellar
        - Dune (2021)     # a year helps pick the right one
      Watched:
        - { title: The Matrix, rating: 4.5, note: Rewatch soon }
  - title: Weekend trip
    type: checklist
    items: [Book the hotel, Pack the camera]
`;

type Child = Node | string | null | undefined | false;

function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<Record<string, string | boolean | ((event: Event) => void)>> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (typeof value === "function") el.addEventListener(key.replace(/^on/, ""), value);
    else if (value === true) el.setAttribute(key, "");
    else if (typeof value === "string") el.setAttribute(key, value);
  }
  for (const child of children) if (child) el.append(child);
  return el;
}

/** Choices for uncertain or missing matches, shown as selects in the plan. */
function defaultDecision(planned: PlannedItem): Decision | undefined {
  const { resolution } = planned;
  if (planned.action !== "add") return undefined;
  if (resolution.kind === "not_found") return { free: true };
  if (resolution.kind === "matched" && !resolution.confident) return { use: resolution.hit };
  return undefined;
}

export function mountPanel(): void {
  const host = h("div", { id: "hypelist-sync" });
  const shadow = host.attachShadow({ mode: "open" });
  document.documentElement.append(host);

  const client = new HypelistClient(pageAuth);
  let plan: Plan | undefined;
  const decisions = new Map<PlannedItem, Decision>();
  let busy = false;

  const textarea = h("textarea", { spellcheck: "false", placeholder: "lists:\n  - title: ..." });
  textarea.value = localStorage.getItem(DRAFT_KEY) ?? EXAMPLE;
  const message = h("div", { class: "message" });
  const planBox = h("div");
  const summary = h("span", { class: "summary" });
  const previewButton = h("button", { onclick: () => void preview() }, "Preview");
  const applyButton = h(
    "button",
    { class: "primary", disabled: true, onclick: () => void apply() },
    "Apply",
  );
  const listSelect = h(
    "select",
    { onchange: () => void loadList(), title: "Load one of your lists into the editor" },
    h("option", { value: "" }, "Load a list…"),
  );
  const fileInput = h("input", {
    type: "file",
    accept: ".yaml,.yml,.json,.txt",
    hidden: true,
    onchange: () => void openFile(),
  });
  const userLabel = h("span", { class: "user" });

  const panel = h(
    "aside",
    { class: "panel", hidden: true },
    h(
      "header",
      {},
      h("h1", {}, "hypelist-sync"),
      userLabel,
      h("button", { class: "close", title: "Close", onclick: () => toggle(false) }, "×"),
    ),
    h(
      "div",
      { class: "body" },
      h(
        "p",
        { class: "hint" },
        "Describe the lists you want. Existing lists with the same name are updated; nothing is deleted.",
      ),
      textarea,
      h(
        "div",
        { class: "row" },
        h("button", { onclick: () => fileInput.click() }, "Open file"),
        listSelect,
        h("button", { onclick: () => setDraft(EXAMPLE) }, "Example"),
        fileInput,
      ),
      message,
      planBox,
    ),
    h("footer", {}, summary, previewButton, applyButton),
  );
  const launcher = h("button", { class: "launcher", onclick: () => toggle() }, "Sync lists");

  shadow.append(h("style", {}, STYLES), h("div", { class: "root" }, launcher, panel));

  textarea.addEventListener("input", () => {
    localStorage.setItem(DRAFT_KEY, textarea.value);
    resetPlan();
  });
  shadow.addEventListener("keydown", (event) => {
    const key = (event as KeyboardEvent).key;
    if (key === "Escape") toggle(false);
    event.stopPropagation(); // keep the site's keyboard shortcuts out of the editor
  });

  function toggle(open = panel.hidden): void {
    panel.hidden = !open;
    launcher.hidden = open;
    if (!open) return;
    const user = pageUser();
    userLabel.textContent = user?.username ? `@${user.username}` : user ? "" : "not signed in";
    if (listSelect.options.length === 1 && user) void refreshLists();
  }

  function setDraft(text: string): void {
    textarea.value = text;
    localStorage.setItem(DRAFT_KEY, text);
    resetPlan();
  }

  function show(text: string, kind: "error" | "info" = "info"): void {
    message.className = `message ${kind}`;
    message.textContent = text;
  }

  function setBusy(state: boolean, status?: string): void {
    busy = state;
    previewButton.disabled = state;
    applyButton.disabled = state || !plan || countAdds(plan) === 0;
    listSelect.disabled = state;
    if (status !== undefined) summary.textContent = status;
  }

  function resetPlan(): void {
    plan = undefined;
    decisions.clear();
    planBox.replaceChildren();
    summary.textContent = "";
    show("");
    setBusy(busy);
  }

  async function refreshLists(): Promise<void> {
    try {
      const lists = await client.myLists();
      listSelect.replaceChildren(
        h("option", { value: "" }, "Load a list…"),
        ...lists.map((list) => h("option", { value: list.uid }, list.title)),
      );
    } catch {
      // Optional feature; errors surface when the user previews.
    }
  }

  async function loadList(): Promise<void> {
    const id = listSelect.value;
    listSelect.value = "";
    if (!id) return;
    setBusy(true, "Loading list…");
    try {
      const summaryList = (await client.myLists()).find((list) => list.uid === id);
      if (summaryList) setDraft(specToYaml([await exportList(client, summaryList)]));
      summary.textContent = "";
    } catch (error) {
      show(errorText(error), "error");
    } finally {
      setBusy(false);
    }
  }

  async function openFile(): Promise<void> {
    const file = fileInput.files?.[0];
    fileInput.value = "";
    if (file) setDraft(await file.text());
  }

  async function preview(): Promise<void> {
    resetPlan();
    setBusy(true, "Reading…");
    try {
      const spec = parseSpecYaml(textarea.value);
      plan = await buildPlan(client, spec, (step) => (summary.textContent = `Searching: ${step}`));
      for (const list of plan.lists) {
        for (const item of list.items) {
          const decision = defaultDecision(item);
          if (decision) decisions.set(item, decision);
        }
      }
      renderPlan(plan);
      const adds = countAdds(plan);
      const asks = decisions.size;
      summary.textContent = `${adds} to add${asks ? `, ${asks} to check` : ""}`;
      if (adds === 0) show("Everything is already on your lists.");
    } catch (error) {
      plan = undefined;
      show(errorText(error), "error");
      summary.textContent = "";
    } finally {
      setBusy(false);
    }
  }

  async function apply(): Promise<void> {
    if (!plan) return;
    const current = plan;
    setBusy(true, "Applying…");
    try {
      const results = await applyPlan(client, current, {
        decide: async (planned, list) => decisions.get(planned) ?? bestGuess(planned, list),
        onProgress: (step) => (summary.textContent = step),
      });
      plan = undefined;
      decisions.clear();
      renderResults(results);
      summary.textContent = "Done.";
      void refreshLists();
    } catch (error) {
      show(
        `${errorText(error)}\nItems added before the error were kept. Preview again to continue.`,
        "error",
      );
      plan = undefined;
    } finally {
      setBusy(false);
    }
  }

  function renderPlan(current: Plan): void {
    planBox.replaceChildren(
      ...current.lists.map((list) => {
        const newCategories = [...list.categories].filter(([, id]) => !id).map(([title]) => title);
        return h(
          "div",
          { class: "list" },
          h(
            "div",
            { class: "list-head" },
            h(
              "span",
              { class: `badge ${list.action}` },
              list.action === "create" ? "new" : "update",
            ),
            h("span", { class: "title" }, list.title),
            h("span", { class: "meta" }, `${list.type} · ${list.isPublic ? "public" : "private"}`),
            newCategories.length > 0 &&
              h("span", { class: "meta" }, `+ ${newCategories.join(", ")}`),
          ),
          ...list.items.map((planned) => renderItem(planned)),
        );
      }),
    );
  }

  function renderItem(planned: PlannedItem): HTMLElement {
    const { item, resolution, action } = planned;
    const name = h(
      "span",
      { class: "name" },
      item.title,
      item.category && h("span", { class: "cat" }, item.category),
    );
    if (action === "exists") {
      return h(
        "div",
        { class: "item exists" },
        h("span", { class: "mark same" }, "="),
        name,
        h("span", { class: "target" }, "already on the list"),
      );
    }
    if (resolution.kind === "free") {
      return h(
        "div",
        { class: "item" },
        h("span", { class: "mark add" }, "+"),
        name,
        h("span", { class: "target" }, "free text"),
      );
    }
    if (resolution.kind === "matched" && resolution.confident) {
      return h(
        "div",
        { class: "item" },
        h("span", { class: "mark add" }, "+"),
        name,
        h("span", { class: "target" }, describe(resolution.hit)),
      );
    }
    const candidates = resolution.candidates.slice(0, 8);
    const current = decisions.get(planned);
    const select = h(
      "select",
      {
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
        },
      },
      ...candidates.map((hit, index) => {
        const option = h("option", { value: String(index) }, describe(hit));
        option.selected = !!current && "use" in current && current.use === hit;
        return option;
      }),
      Object.assign(h("option", { value: "free" }, "Add as free text"), {
        selected: !!current && "free" in current,
      }),
      h("option", { value: "skip" }, "Skip"),
    );
    const missing = resolution.kind === "not_found";
    return h(
      "div",
      { class: "item" },
      h(
        "span",
        {
          class: `mark ${missing ? "miss" : "ask"}`,
          title: missing ? "Not found in the catalog" : "Check this match",
        },
        missing ? "!" : "?",
      ),
      name,
      h("span", { class: "target" }, select),
    );
  }

  function renderResults(results: ApplyResult[]): void {
    planBox.replaceChildren(
      ...results.map((r) =>
        h(
          "div",
          { class: "result" },
          h("a", { href: r.url, target: "_blank", rel: "noopener" }, r.title),
          h(
            "span",
            { class: "meta" },
            ` · ${r.created ? "created" : "updated"} · ${r.added.length} added, ${r.skipped.length} skipped`,
          ),
          r.failed.length > 0 &&
            h("ul", {}, ...r.failed.map((f) => h("li", {}, `${f.title}: ${f.error}`))),
        ),
      ),
    );
  }
}

function describe(hit: SearchHit): string {
  return hit.subtitle ? `${hit.title} · ${hit.subtitle}` : hit.title;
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
