# hypelist-sync

Create and update your [Hypelist](https://hypelist.com) lists from a YAML file, from the terminal or from Claude (or any MCP client).

> **Unofficial.** This project is not affiliated with or endorsed by Hypelist. Hypelist has no public API; this tool uses the same private endpoints as the hypelist.com web app, so it can break at any time. Hypelist's [Terms of Use](https://hypelist.com/tos) restrict automated access without their permission. Use it only on your own account, at your own risk.

## Why

Adding dozens of movies, books or games to Hypelist one by one is slow, and organizing them while you go is worse. With hypelist-sync you write (or let an AI write) what you want:

```yaml
lists:
  - title: Movies to watch
    type: movies
    categories:
      To Watch: [Interstellar, "Dune (2021)"]
      Watched:
        - { title: The Matrix, rating: 4.5 }
```

and it creates the list and categories, finds each title in Hypelist's catalog (with poster and metadata), and adds what's missing. Running it again only adds what's new.

## Install

Requires Node.js 22 or newer.

```sh
git clone <this repo> && cd hypelist-sync
pnpm install && pnpm build
npm link        # optional: puts `hypelist-sync` on your PATH
```

## Connect your account

Hypelist signs in through Google, Apple or email in the browser, so the CLI borrows your browser session once:

1. Run `hypelist-sync bookmarklet` and create a bookmark whose URL is the printed text.
2. Open [hypelist.com](https://hypelist.com), sign in, and click the bookmark. It copies a _connection code_.
3. Run `hypelist-sync login` and paste the code.

The code is stored in your OS keychain (Windows Credential Manager, macOS Keychain, libsecret). It holds your Firebase refresh token, so **treat it like a password**: anyone with it can act as you on Hypelist, and there is no self-service way to revoke it. `hypelist-sync logout` deletes the local copy. For CI or a headless MCP client you can pass the code in the `HYPELIST_SYNC_CONNECTION` environment variable instead.

## Use

```sh
hypelist-sync plan examples/watchlist.yaml    # dry run: shows matches, nothing is written
hypelist-sync apply examples/watchlist.yaml   # asks about uncertain matches, then writes
hypelist-sync apply list.yaml --yes           # no questions: best match, unknown titles as free text
hypelist-sync lists                           # your lists
hypelist-sync search -t books dune            # search the catalog
hypelist-sync export "Movies to watch" -o movies.yaml   # back up a list as a spec
```

Add `--json` to `plan`, `apply`, `lists` and `search` for machine-readable output.

## Spec format

The schema is in [`schema/hypelist-sync.schema.json`](schema/hypelist-sync.schema.json); add `# yaml-language-server: $schema=...` to a file for autocompletion in editors.

| Field                | Meaning                                                                                                                                                                                      |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lists[].title`      | List name. An existing list with the same name and type is updated instead of duplicated.                                                                                                    |
| `lists[].type`       | `movies`, `tv`, `books`, `music`, `games`, `places` (matched against the catalog), or `products`, `fitness`, `links`, `checklist`, `other` (free text), or `mixed` (searches every catalog). |
| `lists[].public`     | `false` by default. Only applies when the list is created.                                                                                                                                   |
| `lists[].categories` | Category name → items. Missing categories are created.                                                                                                                                       |
| `lists[].items`      | Items without a category.                                                                                                                                                                    |

An item is either a title (`Interstellar`, or `Dune (2021)` to give the year) or an object:

| Field    | Meaning                                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------------------ |
| `title`  | Required.                                                                                                    |
| `year`   | Helps pick between titles that share a name.                                                                 |
| `type`   | Catalog to search for this item (handy in `mixed` lists).                                                    |
| `note`   | Your note.                                                                                                   |
| `link`   | A URL.                                                                                                       |
| `rating` | 0–5.                                                                                                         |
| `match`  | `auto` (default), `none` for free text, or a catalog id from `search` / `plan --json` to pin an exact entry. |

Items already on a list (same catalog entry or same title) are skipped. Nothing is ever deleted or edited.

## Use it from Claude (MCP)

`hypelist-sync mcp` runs an MCP server over stdio. With Claude Code:

```sh
claude mcp add hypelist-sync -- node /path/to/hypelist-sync/dist/cli.mjs mcp
```

For Claude Desktop or other clients, add to the MCP config:

```json
{
  "mcpServers": {
    "hypelist-sync": { "command": "node", "args": ["/path/to/hypelist-sync/dist/cli.mjs", "mcp"] }
  }
}
```

Tools: `whoami`, `list_my_lists`, `get_list`, `search_catalog`, and `sync_lists` (takes the same lists as the spec; `dry_run` defaults to `true`). Then just paste a messy pile of titles and ask Claude to organize them into lists; it shows you the plan before writing.

## How it works

- **Auth:** the connection code holds the web app's public Firebase API key and your refresh token. Each run exchanges it for a Firebase ID token, then for a Hypelist access token via `POST /auth/login`, exactly like the web app.
- **API:** `endpoints.hypelist.com/api` — lists (`/hypelists`), items (`/v2/hypelist-items/{list}`), categories (`/hypelists/category`) and the unified catalog search (`/hypelist-items/source/search`). Responses are validated with Zod so an API change fails with a clear error instead of writing bad data.
- **Politeness:** requests are spaced out (250 ms) and retried with backoff on 429/5xx.

## Development

```sh
pnpm install
pnpm dev -- plan examples/watchlist.yaml   # run from source
pnpm check                                 # typecheck + lint + tests
pnpm build                                 # bundle to dist/
pnpm schema                                # regenerate the JSON Schema after changing src/core/spec.ts
```

Code map: `src/api` (HTTP client, endpoints, response schemas), `src/auth` (session, keychain, bookmarklet), `src/core` (spec parsing, catalog matching, plan and apply), `src/cli`, `src/mcp`.

## License

[MIT](LICENSE)
