import { styleText } from "node:util";
import type { ApplyResult } from "../core/apply.ts";
import type { Plan } from "../core/plan.ts";

const color = (style: Parameters<typeof styleText>[0], text: string) =>
  process.stdout.isTTY ? styleText(style, text) : text;

export const dim = (text: string) => color("dim", text);
export const bold = (text: string) => color("bold", text);
export const green = (text: string) => color("green", text);
export const yellow = (text: string) => color("yellow", text);
export const red = (text: string) => color("red", text);

export function formatPlan(plan: Plan): string {
  const lines: string[] = [];
  for (const list of plan.lists) {
    const header = list.action === "create" ? green("create") : yellow("update");
    lines.push(
      `${header} ${bold(list.title)} ${dim(`(${list.type}, ${list.isPublic ? "public" : "private"})`)}`,
    );
    const newCategories = [...list.categories].filter(([, id]) => !id).map(([title]) => title);
    if (newCategories.length > 0)
      lines.push(`  ${dim("new categories:")} ${newCategories.join(", ")}`);
    for (const { item, resolution, action } of list.items) {
      const where = item.category ? dim(` [${item.category}]`) : "";
      if (action === "exists") {
        lines.push(`  ${dim("=")} ${item.title}${where} ${dim("already on the list")}`);
        continue;
      }
      if (resolution.kind === "free") {
        lines.push(`  ${green("+")} ${item.title}${where} ${dim("(free text)")}`);
      } else if (resolution.kind === "not_found") {
        lines.push(
          `  ${red("!")} ${item.title}${where} ${red("not found")} ${dim("-> free text unless you pick")}`,
        );
      } else {
        const target = `${resolution.hit.title}${resolution.hit.subtitle ? ` · ${resolution.hit.subtitle}` : ""}`;
        const mark = resolution.confident ? green("+") : yellow("?");
        const note = resolution.confident ? "" : yellow(" uncertain");
        lines.push(`  ${mark} ${item.title}${where} ${dim("->")} ${target}${note}`);
      }
    }
  }
  return lines.join("\n");
}

export function planCounts(plan: Plan) {
  const items = plan.lists.flatMap((list) => list.items);
  return {
    add: items.filter((i) => i.action === "add").length,
    exists: items.filter((i) => i.action === "exists").length,
    needsDecision: items.filter(
      (i) =>
        i.action === "add" &&
        (i.resolution.kind === "not_found" ||
          (i.resolution.kind === "matched" && !i.resolution.confident)),
    ).length,
  };
}

export function formatResults(results: ApplyResult[]): string {
  return results
    .map((r) => {
      const head = `${r.created ? green("created") : yellow("updated")} ${bold(r.title)} ${dim(r.url)}`;
      const body = [`  added ${r.added.length}, skipped ${r.skipped.length}`];
      for (const failure of r.failed)
        body.push(`  ${red("failed")} ${failure.title}: ${failure.error}`);
      return [head, ...body].join("\n");
    })
    .join("\n");
}
