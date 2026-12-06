#!/usr/bin/env node
import { Command } from "commander";
import pkg from "../../package.json" with { type: "json" };
import { serveMcp } from "../mcp/server.ts";
import { registerAuthCommands } from "./commands/auth.ts";
import { registerListCommands } from "./commands/lists.ts";
import { registerSyncCommands } from "./commands/sync.ts";
import { red } from "./format.ts";

const program = new Command()
  .name("hypelist-sync")
  .description("Unofficial tool to create and sync Hypelist lists from a YAML file.")
  .version(pkg.version);

registerAuthCommands(program);
registerListCommands(program);
registerSyncCommands(program);

program
  .command("mcp")
  .description("Run the MCP server over stdio (for Claude and other MCP clients)")
  .action(() => serveMcp());

program.parseAsync().catch((error: unknown) => {
  console.error(red(error instanceof Error ? error.message : String(error)));
  process.exit(1);
});
