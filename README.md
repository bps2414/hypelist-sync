# hypelist-sync

A browser extension that creates and updates your [Hypelist](https://hypelist.com) lists from a YAML spec (or Simple mode), with **covers, banners, descriptions, anti-ban pacing, dark mode, and PT-BR / EN / ES support**.

> **Unofficial.** This project is not affiliated with or endorsed by Hypelist. Hypelist has no public API; the extension uses the same private endpoints as the hypelist.com web app, from your own signed-in tab, so it can break at any time. Hypelist's [Terms of Use](https://hypelist.com/tos) restrict automated access without their permission. Use it only on your own account, at your own risk.

## What it does

Describe rich lists — with descriptions, covers, banners, emojis, colors, item artwork, notes, ratings, and categories:

```yaml
lists:
  - title: Movies to watch
    type: movies
    description: Curated sci-fi and modern classics
    emoji: "🎬"
    color: "#111827"
    cover: auto # "auto", "none", an https:// URL, or { image, color, emoji }
    banner: auto # "auto", "none", or an https:// URL
    categories:
      To Watch: [Interstellar (2014), "Dune (2021)"]
      Watched:
        - { title: The Matrix, year: 1999, rating: 4.5, note: All-time classic }
```

### Key features

- **Rich lists, not dry lists**: Set list **description**, **cover** (auto-picked from item posters, custom `https://` URL, color + emoji, or cloned from an existing list), **banner**, and custom **item cover images** (`image`) & `subtitle` for free-text/product/link items.
- **Anti-ban protection**:
  - **Safe (human) pacing by default**: randomized jitter for reads and slower writes, plus automatic natural pauses every 12 writes and live ETA preview.
  - **Circuit breaker**: honors `Retry-After`, detects `403`/Cloudflare/WAF blocks and repeated `429` responses, immediately aborts the remaining batch, and activates a protective cooldown instead of hammering the API.
  - **Smart request savings**: session search cache, pre-skipping catalog lookups for items already on the list, sequential request queue + cross-tab lock (`navigator.locks`), and cancelable runs (`AbortController`).
- **Hardened extension**: Closed Shadow DOM (`mode: "closed"`), zero global `window` flags, strict `http(s)` URL validation (blocks `javascript:`, `data:`, `file:`), 512 KB upload/YAML cap & YAML alias-bomb limit, and 2-step confirmation for bulk list deletion.
- **Manage tab**: Select lists to export a full `.yaml` backup or delete them sequentially with 2-step confirmation, cancel support, and anti-ban write pacing.
- **Visual Review Studio**: Preview each list's banner/cover header, click any item's poster to set it as cover (or Shift+Click for banner), change or inline re-search **any** item match, and optionally update notes/ratings/covers of existing items.
- **Multi-language & Dark Mode**: Built-in **PT-BR, EN, and ES** UI with 1-click toggle, automatic dark mode, ready-made templates, 1-click **AI Prompt** copy, and full account YAML backup.

## Install

- **Firefox** (142+): open the latest [release](https://github.com/bps2414/hypelist-sync/releases/latest) and click the `.xpi` file, then confirm _Add_. It's signed by Mozilla (unlisted) and updates itself automatically via `updates.json`.
- **Chrome / Edge**: build it (below), open `chrome://extensions`, enable _Developer mode_, click _Load unpacked_ and pick `dist/extension`.

Then open hypelist.com, sign in, and click **＋ Bulk add** in the bottom-right corner.

## Spec format

YAML or JSON. The schema is in [`schema/hypelist-sync.schema.json`](schema/hypelist-sync.schema.json). See [`examples/watchlist.yaml`](examples/watchlist.yaml).

| List Field                | Meaning                                                                                                             |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `lists[].title`           | List name (1–120 chars). Existing list with the same name and type is updated instead of duplicated.                |
| `lists[].type`            | `movies`, `tv`, `books`, `music`, `games`, `places`, `products`, `fitness`, `links`, `checklist`, `mixed`, `other`. |
| `lists[].description`     | Optional description (up to 500 chars).                                                                             |
| `lists[].public`          | `false` by default. Shows a warning in Review when `true`.                                                          |
| `lists[].cover`           | `"auto"` (picks from resolved posters), `"none"`, an `https://` URL, or `{ image, color, emoji, style }`.           |
| `lists[].banner`          | `"auto"`, `"none"`, or an `https://` banner URL.                                                                    |
| `lists[].color` / `emoji` | Optional accent/background color (`#hex`) and emoji icon.                                                           |
| `lists[].categories`      | Category name → items. Missing categories are created.                                                              |
| `lists[].items`           | Items without a category.                                                                                           |

| Item Field   | Meaning                                                                            |
| ------------ | ---------------------------------------------------------------------------------- |
| `title`      | Required (1–200 chars). Plain string shorthand `"Dune (2021)"` sets the year.      |
| `subtitle`   | Optional subtitle (handy for free-text items).                                     |
| `year`       | Release year to break catalog ties.                                                |
| `type`       | Catalog to search for this item (handy in `mixed` lists).                          |
| `image`      | Optional custom `https://` cover image URL.                                        |
| `note`       | Your note/review (up to 2000 chars).                                               |
| `link`       | Optional `http(s)` URL.                                                            |
| `rating`     | `0`–`5` (half steps allowed).                                                      |
| `categories` | Optional extra category names.                                                     |
| `match`      | `"auto"` (default), `"none"` for free text, or a catalog id to pin an exact entry. |

In **Simple** mode, each line also supports quick metadata shorthand: `Dune (2021) | 4.5 | Masterpiece`.

## Offline CLI

```sh
node dist/cli.mjs validate my-lists.yaml   # Validate schema & summarize visuals/items
node dist/cli.mjs lint my-lists.yaml       # Warn about large batches, missing covers/descriptions, duplicates
node dist/cli.mjs init movies --lang pt    # Print a rich starter template
```

## Development

```sh
pnpm install
pnpm check      # typecheck + lint + tests
pnpm build      # dist/extension (browser) and dist/cli.mjs (CLI)
pnpm schema     # regenerate schema/hypelist-sync.schema.json
pnpm lint:ext   # web-ext lint on the built extension
```

## License

[MIT](LICENSE)
