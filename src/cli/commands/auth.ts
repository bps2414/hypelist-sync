import * as p from "@clack/prompts";
import type { Command } from "commander";
import { HypelistClient } from "../../api/client.ts";
import { bookmarkletHref } from "../../auth/bookmarklet.ts";
import { decodeConnectionCode } from "../../auth/connection-code.ts";
import { Session } from "../../auth/session.ts";
import { deleteCredentials, saveCredentials } from "../../auth/store.ts";
import { createClient } from "../../context.ts";
import { bold, dim } from "../format.ts";

export function registerAuthCommands(program: Command): void {
  program
    .command("login")
    .description("Connect your Hypelist account using a code from the bookmarklet")
    .option("--code <code>", "connection code (otherwise you are prompted for it)")
    .action(async (options: { code?: string }) => {
      let code = options.code;
      if (!code) {
        p.note(
          [
            "1. Create a bookmark whose URL is the text printed by `hypelist-sync bookmarklet`.",
            "2. Open https://hypelist.com, sign in, and click that bookmark.",
            "3. Paste the code it copies below.",
            "",
            "The code is like a password for your Hypelist account. It is stored in your OS keychain.",
          ].join("\n"),
          "Connect to Hypelist",
        );
        const answer = await p.password({ message: "Connection code" });
        if (p.isCancel(answer)) return p.cancel("Cancelled.");
        code = answer;
      }
      const credentials = decodeConnectionCode(code);
      let current = credentials;
      const client = new HypelistClient(new Session(credentials, (rotated) => (current = rotated)));
      const me = await client.me();
      saveCredentials(current);
      console.log(
        `Connected as ${bold(me.username ? `@${me.username}` : (me.display_name ?? me.uid))}.`,
      );
    });

  program
    .command("bookmarklet")
    .description("Print the bookmarklet that copies a connection code from hypelist.com")
    .action(() => {
      console.log(bookmarkletHref());
    });

  program
    .command("logout")
    .description("Forget the stored connection")
    .action(() => {
      console.log(deleteCredentials() ? "Disconnected." : dim("Nothing was stored."));
    });

  program
    .command("whoami")
    .description("Show the connected account")
    .action(async () => {
      const me = await createClient().me();
      console.log(me.username ? `@${me.username}` : (me.display_name ?? me.uid));
    });
}
