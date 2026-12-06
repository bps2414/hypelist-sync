import * as p from "@clack/prompts";
import type { Command } from "commander";
import type { SearchHit } from "../../api/schemas.ts";
import { createClient } from "../../context.ts";
import { applyPlan, bestGuess, type DecideFn } from "../../core/apply.ts";
import { buildPlan, summarizePlan } from "../../core/plan.ts";
import { loadSpecFile } from "../../core/spec.ts";
import { dim, formatPlan, formatResults, planCounts } from "../format.ts";

const askUser: DecideFn = async ({ item, resolution }, list) => {
  const candidates = resolution.kind === "free" ? [] : resolution.candidates.slice(0, 6);
  const choice = await p.select<SearchHit | "free" | "skip">({
    message: `${list.title}: which "${item.title}"${item.year ? ` (${item.year})` : ""}?`,
    options: [
      ...candidates.map((hit) => ({
        value: hit,
        label: hit.title,
        hint: hit.subtitle ?? undefined,
      })),
      { value: "free" as const, label: "Add as free text" },
      { value: "skip" as const, label: "Skip" },
    ],
  });
  if (p.isCancel(choice)) {
    p.cancel("Cancelled. Items added so far are kept.");
    process.exit(1);
  }
  if (choice === "free") return { free: true };
  if (choice === "skip") return { skip: true };
  return { use: choice };
};

export function registerSyncCommands(program: Command): void {
  program
    .command("plan")
    .description("Show what `apply` would change, without writing anything")
    .argument("<file>", "spec file (YAML)")
    .option("--json", "print JSON")
    .action(async (file: string, options: { json?: boolean }) => {
      const spec = await loadSpecFile(file);
      const plan = await buildPlan(createClient(), spec, progress());
      clearProgress();
      if (options.json) return console.log(JSON.stringify(summarizePlan(plan), null, 2));
      console.log(formatPlan(plan));
      const counts = planCounts(plan);
      console.log(
        dim(
          `\n${counts.add} to add, ${counts.exists} already there, ${counts.needsDecision} need a decision.`,
        ),
      );
    });

  program
    .command("apply")
    .description("Create or update lists so they contain the spec's items")
    .argument("<file>", "spec file (YAML)")
    .option("-y, --yes", "don't ask: take the best match, add unknown titles as free text")
    .option("--json", "print JSON")
    .action(async (file: string, options: { yes?: boolean; json?: boolean }) => {
      const client = createClient();
      const spec = await loadSpecFile(file);
      const plan = await buildPlan(client, spec, progress());
      clearProgress();
      const counts = planCounts(plan);
      const interactive = !options.yes && process.stdin.isTTY;
      if (counts.needsDecision > 0 && !options.yes && !interactive) {
        throw new Error(
          `${counts.needsDecision} item(s) need a decision. Run in a terminal or pass --yes.`,
        );
      }
      if (!options.json) {
        console.log(formatPlan(plan));
        if (counts.add === 0) return console.log(dim("\nNothing to do."));
        if (interactive) {
          const go = await p.confirm({ message: `Apply ${counts.add} change(s)?` });
          if (p.isCancel(go) || !go) return p.cancel("Nothing changed.");
        }
      }
      const results = await applyPlan(client, plan, {
        decide: interactive ? askUser : bestGuess,
        ...(options.json ? {} : { onProgress: progressLine }),
      });
      clearProgress();
      console.log(options.json ? JSON.stringify(results, null, 2) : formatResults(results));
      if (results.some((r) => r.failed.length > 0)) process.exitCode = 1;
    });
}

function progressLine(message: string): void {
  if (!process.stderr.isTTY) return;
  process.stderr.write(`\r\x1b[2K${dim(message.slice(0, (process.stderr.columns ?? 80) - 1))}`);
}

function progress() {
  return progressLine;
}

function clearProgress(): void {
  if (process.stderr.isTTY) process.stderr.write("\r\x1b[2K");
}
