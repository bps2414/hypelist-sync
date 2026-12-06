# hypelist-sync

A browser extension that creates and updates your [Hypelist](https://hypelist.com) lists from a YAML spec, so you can write (or let an AI write) dozens of items at once instead of adding them one by one.

> **Unofficial.** This project is not affiliated with or endorsed by Hypelist. Hypelist has no public API; the extension uses the same private endpoints as the hypelist.com web app, from your own signed-in tab, so it can break at any time. Hypelist's [Terms of Use](https://hypelist.com/tos) restrict automated access without their permission. Use it only on your own account, at your own risk.

## What it does

You describe the lists you want:

```yaml
lists:
  - title: Movies to watch
    type: movies
    categories:
      To Watch: [Interstellar, "Dune (2021)"]
      Watched:
        - { title: The Matrix, rating: 4.5 }
```

The extension adds a **Bulk add** button to hypelist.com. In **Simple** mode you pick a list (or name a new one), optionally a category, and paste one title per line. **YAML** mode takes the full spec above, for several lists at once.

**Review changes** shows what will happen before anything is saved: which lists and categories get created, the catalog entry (with poster) picked for each title, rows to double-check in yellow, and titles already on the list. **Add N items** saves only what's missing. Nothing is ever edited or deleted.

In YAML mode, **Start from → One of my lists** turns an existing list back into a spec, so you can extend it or keep a backup.

## Install

- **Firefox** (142+): open the latest [release](https://github.com/bps2414/hypelist-sync/releases/latest) and click the `.xpi` file, then confirm _Add_. It's signed by Mozilla (unlisted, so it isn't on the add-ons site) and updates itself when a new version is released.
- **Chrome / Edge**: build it (below), open `chrome://extensions`, enable _Developer mode_, click _Load unpacked_ and pick `dist/extension`.

Then open hypelist.com, sign in, and click **Bulk add** in the bottom-right corner.

## Spec format

YAML or JSON. The schema is in [`schema/hypelist-sync.schema.json`](schema/hypelist-sync.schema.json); add `# yaml-language-server: $schema=...` at the top of a file for autocompletion in editors. See [`examples/watchlist.yaml`](examples/watchlist.yaml).

| Field                | Meaning                                                                                                                                                                                   |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lists[].title`      | List name. An existing list with the same name and type is updated instead of duplicated.                                                                                                 |
| `lists[].type`       | `movies`, `tv`, `books`, `music`, `games`, `places` (matched against the catalog); `products`, `fitness`, `links`, `checklist`, `other` (free text); or `mixed` (searches every catalog). |
| `lists[].public`     | `false` by default. Only applies when the list is created.                                                                                                                                |
| `lists[].categories` | Category name → items. Missing categories are created.                                                                                                                                    |
| `lists[].items`      | Items without a category.                                                                                                                                                                 |

An item is either a title (`Interstellar`, or `Dune (2021)` to give the year) or an object:

| Field    | Meaning                                                                        |
| -------- | ------------------------------------------------------------------------------ |
| `title`  | Required.                                                                      |
| `year`   | Helps pick between titles that share a name.                                   |
| `type`   | Catalog to search for this item (handy in `mixed` lists).                      |
| `note`   | Your note.                                                                     |
| `link`   | A URL.                                                                         |
| `rating` | 0–5.                                                                           |
| `match`  | `auto` (default), `none` for free text, or a catalog id to pin an exact entry. |

Items already on a list (same catalog entry or same title) are skipped.

### Let an AI write the spec

The extension doesn't need an AI, but this is the easiest way to turn a messy pile of titles into lists. Paste your notes into Claude (or any assistant) with something like:

> Organize these into Hypelist lists using this YAML format: (paste the tables above). Group them into lists and categories that make sense. Put the year in parentheses when a title is ambiguous.

Then paste the result into YAML mode and review it.

## Check a spec offline

```sh
node dist/cli.mjs validate my-lists.yaml
```

## How it works

- The content script runs in the hypelist.com page itself (`"world": "MAIN"`), so its requests are the same ones the web app makes, with the session the tab already has. The extension stores no credentials and asks for no extra permissions.
- It calls `endpoints.hypelist.com/api`: lists (`/hypelists`), items (`/v2/hypelist-items/{list}`), categories (`/hypelists/category`) and the unified catalog search (`/hypelist-items/source/search`). Responses are validated with Zod, so an API change fails with a clear error instead of writing bad data.
- Requests are spaced out (250 ms) and retried with backoff on 429/5xx.
- Hypelist blocks API calls that don't come from a browser, which is why this is an extension and not a CLI.

## Development

```sh
pnpm install
pnpm check      # typecheck + lint + tests
pnpm build      # dist/extension (browser) and dist/cli.mjs (validator)
pnpm schema     # regenerate the JSON Schema after changing src/core/spec.ts
pnpm lint:ext   # web-ext lint on the built extension
```

To try a local build in Firefox, open `about:debugging#/runtime/this-firefox`, click _Load Temporary Add-on…_ and pick `dist/extension/manifest.json` (remove the installed copy first; they share an id).

### Releasing

`pnpm version minor && git push --follow-tags`. The [release workflow](.github/workflows/release.yml) signs the build on addons.mozilla.org as an unlisted add-on, attaches the `.xpi` to a GitHub Release and updates [`updates.json`](updates.json), which installed copies poll through the manifest's `update_url`. It needs two repository secrets with an [AMO API key](https://addons.mozilla.org/developers/addon/api/key/): `AMO_JWT_ISSUER` and `AMO_JWT_SECRET`.

Code map: `src/api` (HTTP client, endpoints, response schemas), `src/core` (spec parsing, catalog matching, plan and apply; no browser or Node APIs), `src/extension` (page session, panel UI, content script), `src/cli` (validator), `extension/manifest.json`.

## License

[MIT](LICENSE)
