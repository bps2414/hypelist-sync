/** Panel styles, scoped by the closed shadow root. Native dark/light themes + Hypelist-aligned aesthetic. */
export const STYLES = `
:host { all: initial; }
.root {
  --ink: #111317; --muted: #656b76; --line: #e4e6eb; --soft: #f3f4f6; --soft-2: #e9ecf0; --bg: #ffffff;
  --accent: #111317; --accent-ink: #ffffff;
  --good: #15803d; --good-bg: #e7f6ed;
  --warn: #b45309; --warn-bg: #fef6e4;
  --bad: #c53030; --bad-bg: #feecec;
  --info-bg: #ebf3ff; --info: #1d4ed8;
  color-scheme: light;
  font: 13.5px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: var(--ink);
}
@media (prefers-color-scheme: dark) {
  .root:not([data-theme="light"]) {
    --ink: #f3f4f6; --muted: #9ca3af; --line: #272a32; --soft: #181a20; --soft-2: #22252e; --bg: #101216;
    --accent: #f3f4f6; --accent-ink: #101216;
    --good: #4ade80; --good-bg: #11281b;
    --warn: #fbbf24; --warn-bg: #29200f;
    --bad: #f87171; --bad-bg: #2b1518;
    --info-bg: #152238; --info: #93c5fd;
    color-scheme: dark;
  }
}
.root[data-theme="dark"] {
  --ink: #f3f4f6; --muted: #9ca3af; --line: #272a32; --soft: #181a20; --soft-2: #22252e; --bg: #101216;
  --accent: #f3f4f6; --accent-ink: #101216;
  --good: #4ade80; --good-bg: #11281b;
  --warn: #fbbf24; --warn-bg: #29200f;
  --bad: #f87171; --bad-bg: #2b1518;
  --info-bg: #152238; --info: #93c5fd;
  color-scheme: dark;
}

* { box-sizing: border-box; }
[hidden] { display: none !important; }
button, select, input, textarea { font: inherit; color: inherit; }
button { cursor: pointer; border: 0; background: none; }
button:disabled { cursor: not-allowed; opacity: .45; }
:focus-visible { outline: 2px solid #60a5fa; outline-offset: 2px; }
.svg-ico { flex: 0 0 auto; display: inline-block; vertical-align: middle; }

.launcher {
  position: fixed; right: 20px; bottom: 20px; z-index: 2147483646;
  display: inline-flex; align-items: center; gap: 7px;
  padding: 10px 16px; border-radius: 999px; background: var(--accent); color: var(--accent-ink);
  font-weight: 600; font-size: 13.5px;
  box-shadow: 0 8px 24px rgba(0,0,0,.35), 0 0 0 1px rgba(255,255,255,.08);
  transition: transform .15s, opacity .15s;
}
.launcher:hover { transform: translateY(-1px); opacity: .94; }

.panel {
  position: fixed; top: 12px; right: 12px; bottom: 12px; z-index: 2147483647;
  width: min(490px, calc(100vw - 24px)); display: flex; flex-direction: column;
  background: var(--bg); border-radius: 20px; overflow: hidden;
  box-shadow: 0 24px 64px rgba(0,0,0,.45), 0 0 0 1px var(--line);
}
header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px 18px 10px; gap: 8px; border-bottom: 1px solid transparent;
}
.brand { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
.brand strong { font-size: 17px; letter-spacing: -.01em; white-space: nowrap; }
.user { color: var(--muted); font-size: 12.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.head-actions { display: flex; align-items: center; gap: 6px; flex: 0 0 auto; }
.head-pill {
  height: 30px; padding: 0 9px; border-radius: 999px; background: var(--soft); color: var(--muted);
  font-size: 11.5px; font-weight: 700; letter-spacing: .04em;
  display: inline-flex; align-items: center; gap: 5px; border: 1px solid var(--line);
}
.head-pill:hover { background: var(--soft-2); color: var(--ink); }
.icon {
  width: 30px; height: 30px; border-radius: 50%; color: var(--muted);
  display: grid; place-items: center;
}
.icon:hover { background: var(--soft); color: var(--ink); }

.body {
  flex: 1; overflow-y: auto; padding: 6px 18px 18px;
  display: flex; flex-direction: column; gap: 13px;
  scrollbar-width: thin; scrollbar-color: var(--line) transparent;
}
footer { display: flex; gap: 8px; align-items: center; padding: 12px 18px 15px; border-top: 1px solid var(--line); }
footer button { flex: 1; }

.primary { padding: 10px 16px; border-radius: 999px; background: var(--accent); color: var(--accent-ink); font-weight: 600; }
.primary:not(:disabled):hover { opacity: .88; }
.ghost { padding: 10px 14px; border-radius: 999px; background: var(--soft); font-weight: 600; flex: 0 0 auto !important; border: 1px solid var(--line); }
.ghost:hover { background: var(--soft-2); }
.danger { padding: 9px 14px; border-radius: 999px; background: var(--bad-bg); color: var(--bad); font-weight: 600; flex: 0 0 auto !important; }
.danger:hover { opacity: .88; }
.danger.full { flex: 1 !important; padding: 10px 16px; }
.danger.solid { background: var(--bad); color: #fff; padding: 10px 16px; flex: 1 !important; }
.chip {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 6px 11px; border-radius: 999px; background: var(--soft); border: 1px solid var(--line);
  font-size: 12px; font-weight: 500; white-space: nowrap;
}
.chip:hover { background: var(--soft-2); }
.chip.accent { background: var(--info-bg); color: var(--info); border-color: transparent; font-weight: 600; }

.tabs { display: flex; padding: 3px; background: var(--soft); border-radius: 999px; border: 1px solid var(--line); }
.tabs button { flex: 1; padding: 7px; border-radius: 999px; color: var(--muted); font-weight: 600; font-size: 13px; }
.tabs button.active { background: var(--bg); color: var(--ink); box-shadow: 0 1px 4px rgba(0,0,0,.22); }

.field { display: flex; flex-direction: column; gap: 5px; }
.field > label { font-weight: 600; font-size: 12px; color: var(--ink); }
.grid2 { display: grid; grid-template-columns: 1.35fr 1fr; gap: 10px; }
.grid2-eq { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
input[type="text"], input[type="url"], select, textarea {
  width: 100%; padding: 8px 11px; border: 1px solid var(--line); border-radius: 11px; background: var(--bg);
}
select option { background: var(--bg); color: var(--ink); }
input[type="color"] {
  width: 100%; height: 36px; padding: 2px 4px; border: 1px solid var(--line); border-radius: 10px; background: var(--bg); cursor: pointer;
}
input:focus, select:focus, textarea:focus { border-color: var(--muted); outline: none; }
textarea { resize: vertical; min-height: 112px; }
textarea.code { font: 12px/1.5 ui-monospace, "Cascadia Code", Consolas, monospace; min-height: 220px; }
.hint { color: var(--muted); font-size: 11.5px; margin: 0; line-height: 1.4; }
.row { display: flex; align-items: center; gap: 8px; justify-content: space-between; }
.row.start { justify-content: flex-start; flex-wrap: wrap; }
.row.start select { width: auto; flex: 1; min-width: 120px; padding: 6px 10px; border-radius: 999px; font-size: 12px; }
.count { white-space: nowrap; font-weight: 600; color: var(--ink); font-size: 11.5px; }

.check { display: flex; align-items: center; gap: 8px; font-size: 12.5px; cursor: pointer; user-select: none; }
.check input { width: 15px; height: 15px; accent-color: var(--accent); cursor: pointer; }

/* Expanded List Type & Layout Pickers */
.picker-section { display: flex; flex-direction: column; gap: 8px; }
.type-group { display: flex; flex-direction: column; gap: 5px; }
.type-group-label { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); }
.type-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }
.type-pill {
  display: flex; align-items: center; gap: 6px; padding: 7px 8px; border-radius: 10px;
  border: 1px solid var(--line); background: var(--soft); color: var(--ink);
  font-size: 12px; font-weight: 500; text-align: left; transition: border-color .12s, background .12s;
  min-width: 0;
}
.type-pill span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.type-pill:hover { background: var(--soft-2); }
.type-pill.active {
  background: var(--accent); color: var(--accent-ink); border-color: var(--accent); font-weight: 600;
}
.ultra-tag {
  margin-left: auto; font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: .03em;
  padding: 1px 5px; border-radius: 999px; background: var(--info-bg); color: var(--info);
  flex: 0 0 auto;
}
.type-pill.active .ultra-tag { background: rgba(59,130,246,.22); color: inherit; }

.layout-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 5px; }
.layout-pill {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
  padding: 8px 4px; border-radius: 10px; border: 1px solid var(--line); background: var(--soft);
  color: var(--muted); font-size: 10.5px; font-weight: 600; text-align: center;
  transition: border-color .12s, background .12s, color .12s;
}
.layout-pill:hover { background: var(--soft-2); color: var(--ink); }
.layout-pill.active {
  background: var(--accent); color: var(--accent-ink); border-color: var(--accent);
}
.preset-row { display: flex; gap: 5px; flex-wrap: wrap; }
.preset-chip {
  padding: 4px 9px; border-radius: 999px; background: var(--soft); border: 1px solid var(--line);
  font-size: 11px; font-weight: 600; color: var(--muted);
}
.preset-chip:hover { background: var(--soft-2); color: var(--ink); }

details.box {
  border: 1px solid var(--line); border-radius: 14px; padding: 10px 12px; background: var(--soft);
}
details.box summary { cursor: pointer; font-weight: 600; font-size: 12.5px; list-style: none; display: flex; align-items: center; justify-content: space-between; }
details.box summary::after { content: "▾"; color: var(--muted); font-size: 12px; }
details.box[open] summary::after { content: "▴"; }
details.box .box-body { display: flex; flex-direction: column; gap: 10px; margin-top: 10px; }

.pacing-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 9px 11px; border-radius: 12px; background: var(--soft); border: 1px solid var(--line);
  font-size: 12px;
}
.pacing-head { display: flex; align-items: center; gap: 6px; font-weight: 600; }
.pacing-bar select { width: auto; padding: 5px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
.eta { font-weight: 700; color: var(--muted); font-size: 12px; white-space: nowrap; }

.alert {
  display: flex; align-items: flex-start; gap: 8px;
  padding: 10px 12px; border-radius: 12px; font-size: 12px; line-height: 1.4;
}
.alert:empty { display: none; }
.alert.error { margin: 0 18px 6px; background: var(--bad-bg); color: var(--bad); }
.alert.warn { background: var(--warn-bg); color: var(--warn); }
.alert.info { background: var(--info-bg); color: var(--info); }

.stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.stat { padding: 9px 6px; border-radius: 13px; background: var(--soft); border: 1px solid var(--line); text-align: center; }
.stat b { display: block; font-size: 19px; line-height: 1.1; }
.stat span { font-size: 10.5px; color: var(--muted); }
.stat.good b { color: var(--good); }
.stat.info b { color: var(--info); }
.stat.warn { background: var(--warn-bg); border-color: transparent; }
.stat.warn b { color: var(--warn); }

.card { border: 1px solid var(--line); border-radius: 16px; overflow: hidden; background: var(--bg); }
.card-hero {
  position: relative; min-height: 98px; padding: 14px; display: flex; gap: 12px; align-items: flex-end;
  background-color: #181a20; background-size: cover; background-position: center; color: #fff;
}
.card-hero::before {
  content: ""; position: absolute; inset: 0;
  background: linear-gradient(180deg, rgba(0,0,0,.22) 0%, rgba(0,0,0,.82) 100%);
}
.card-hero > * { position: relative; z-index: 1; }
.hero-cover {
  width: 56px; height: 56px; border-radius: 12px; object-fit: cover; flex: 0 0 auto;
  background: rgba(255,255,255,.14); border: 1.5px solid rgba(255,255,255,.32);
  display: grid; place-items: center; font-size: 20px; font-weight: 700;
}
.hero-text { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 3px; }
.hero-top { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.hero-title { font-weight: 700; font-size: 15px; text-shadow: 0 1px 2px rgba(0,0,0,.55); }
.hero-desc { font-size: 12px; opacity: .9; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.hero-meta { font-size: 11px; opacity: .82; }
.badge { font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 999px; background: rgba(255,255,255,.22); color: #fff; backdrop-filter: blur(4px); }
.badge.dark { background: var(--accent); color: var(--accent-ink); }
.badge.update { background: var(--info-bg); color: var(--info); }

/* No-Shift Cover & Banner Studio */
.cover-picker {
  padding: 11px 12px; border-bottom: 1px solid var(--line); background: var(--soft);
  display: flex; flex-direction: column; gap: 9px;
}
.picker-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.target-switch {
  display: inline-flex; padding: 2px; border-radius: 999px;
  background: var(--bg); border: 1px solid var(--line);
}
.target-switch button {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 4px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 600; color: var(--muted);
}
.target-switch button.active { background: var(--accent); color: var(--accent-ink); }

.visual-slots { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.slot-card {
  display: flex; flex-direction: column; gap: 6px; padding: 7px; border-radius: 11px;
  background: var(--bg); border: 1px solid var(--line);
}
.slot-card.active-target { border-color: var(--info); }
.slot-head { display: flex; align-items: center; justify-content: space-between; gap: 4px; font-size: 11px; font-weight: 700; }
.slot-title { display: inline-flex; align-items: center; gap: 4px; }
.slot-clear { font-size: 10.5px; font-weight: 600; color: var(--muted); padding: 1px 6px; border-radius: 999px; }
.slot-clear:hover { background: var(--soft); color: var(--bad); }
.slot-preview {
  height: 44px; border-radius: 7px; background: var(--soft); overflow: hidden;
  display: grid; place-items: center; color: var(--muted); font-size: 11px;
}
.slot-preview img { width: 100%; height: 100%; object-fit: cover; display: block; }
.slot-card input { padding: 5px 7px; border-radius: 8px; font-size: 11px; }

.cover-url-row { display: flex; gap: 6px; align-items: center; }
.cover-url-row input { flex: 1; padding: 6px 9px; border-radius: 9px; font-size: 11.5px; }
.poster-strip { display: flex; gap: 7px; overflow-x: auto; padding-bottom: 4px; scrollbar-width: thin; }
.poster-opt {
  position: relative; flex: 0 0 auto; width: 56px; height: 76px; border-radius: 9px; overflow: hidden;
  border: 2px solid transparent; padding: 0; background: var(--line); cursor: pointer;
  transition: transform .1s, border-color .12s;
}
.poster-opt:hover { transform: translateY(-1px); border-color: var(--muted); }
.poster-opt img { width: 100%; height: 100%; object-fit: cover; display: block; }
.poster-opt.active { border-color: var(--good); }
.poster-opt .pin {
  position: absolute; bottom: 0; left: 0; right: 0; font-size: 8.5px; font-weight: 700;
  background: rgba(0,0,0,.78); color: #fff; text-align: center; padding: 2px;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}

.card-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 12px 14px; background: var(--soft); }
.card-head .title { font-weight: 700; font-size: 14.5px; }
.meta { color: var(--muted); font-size: 12px; }
.meta.pad { padding: 8px 14px 4px; }
.open {
  margin-left: auto; display: inline-flex; align-items: center; gap: 4px;
  font-weight: 600; color: var(--ink); text-decoration: none; font-size: 12.5px;
}
.open:hover { text-decoration: underline; }

.item { display: flex; gap: 10px; align-items: flex-start; padding: 10px 14px; border-top: 1px solid var(--line); }
.item.ask { background: var(--warn-bg); box-shadow: inset 3px 0 var(--warn); }
.item.miss { background: var(--bad-bg); box-shadow: inset 3px 0 var(--bad); }
.item.upd { background: var(--info-bg); box-shadow: inset 3px 0 var(--info); }
.item.skipped { opacity: .58; }
.item.skipped .info .name { text-decoration: line-through; color: var(--muted); }
.thumb { flex: 0 0 auto; width: 40px; height: 54px; border-radius: 8px; object-fit: cover; background: var(--line); }
.thumb.letter { display: grid; place-items: center; font-weight: 700; color: var(--muted); }
.info { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 3px; }
.name-row { display: flex; align-items: center; gap: 6px; justify-content: space-between; }
.name { font-weight: 600; display: flex; align-items: center; gap: 5px; flex-wrap: wrap; min-width: 0; }
.sub { color: var(--muted); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.extras { display: flex; gap: 8px; flex-wrap: wrap; font-size: 11.5px; color: var(--muted); align-items: center; }
.extra-pill { display: inline-flex; align-items: center; gap: 3px; }
.star { color: #eab308; font-weight: 700; display: inline-flex; align-items: center; gap: 3px; }
.tag { font-size: 10.5px; font-weight: 600; padding: 1px 7px; border-radius: 999px; background: var(--soft); color: var(--muted); border: 1px solid var(--line); }
.edit-btn { font-size: 11px; color: var(--muted); padding: 2px 8px; border-radius: 999px; background: var(--soft); border: 1px solid var(--line); flex: 0 0 auto; }
.edit-btn:hover { background: var(--soft-2); color: var(--ink); }
.pick { display: flex; flex-direction: column; gap: 5px; margin-top: 3px; }
.pick select { padding: 6px 8px; border-radius: 10px; font-size: 12px; }
.research { display: flex; gap: 5px; }
.research input { padding: 5px 8px; border-radius: 9px; font-size: 12px; flex: 1; }
.research button { padding: 5px 10px; border-radius: 9px; background: var(--soft); border: 1px solid var(--line); font-size: 12px; font-weight: 600; }
.research button:hover { background: var(--soft-2); }
.why { font-size: 11.5px; color: var(--bad); }

.present { border-top: 1px solid var(--line); padding: 10px 14px; font-size: 12px; color: var(--muted); }
.present summary { cursor: pointer; }
.present ul, .fails, .warns { margin: 6px 0 0; padding-left: 18px; }
.fails { padding: 0 14px 10px 32px; color: var(--bad); font-size: 12px; }
.warns { padding: 0 14px 10px 32px; color: var(--warn); font-size: 12px; }
.card > .meta.pad:last-child { padding-bottom: 12px; }

.done { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 16px 0 6px; font-size: 16px; text-align: center; }
.done .big { width: 52px; height: 52px; border-radius: 50%; display: grid; place-items: center; background: var(--good-bg); color: var(--good); }
.done.warn .big { background: var(--warn-bg); color: var(--warn); }
.done.bad .big { background: var(--bad-bg); color: var(--bad); }

.progress { flex: 1; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.bar { height: 6px; border-radius: 999px; background: var(--soft); overflow: hidden; }
.bar span { display: block; height: 100%; background: var(--accent); transition: width .2s; }
.progress .label { font-size: 12px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.manage-list { display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: 14px; overflow: hidden; }
.manage-row {
  display: flex; align-items: center; gap: 10px; padding: 10px 12px; cursor: pointer;
  border-top: 1px solid var(--line); background: var(--bg); user-select: none;
}
.manage-row:first-child { border-top: 0; }
.manage-row:hover { background: var(--soft); }
.manage-row.selected { background: var(--bad-bg); }
.manage-row input[type="checkbox"] { width: 15px; height: 15px; flex: 0 0 auto; accent-color: var(--bad); cursor: pointer; }
.manage-info { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
.manage-title { font-weight: 600; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.manage-meta { font-size: 11.5px; color: var(--muted); }
.confirm-box { flex: 1; display: flex; flex-direction: column; gap: 8px; }
.confirm-note { font-size: 12px; font-weight: 600; color: var(--bad); }
.confirm-actions { display: flex; gap: 8px; }
`;
