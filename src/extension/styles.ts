/** Panel styles, scoped by the closed shadow root. Supports light and dark themes automatically. */
export const STYLES = `
:host { all: initial; }
.root {
  --ink: #111; --muted: #6b6b6b; --line: #e6e6e6; --soft: #f3f3f3; --bg: #fff;
  --accent: #111; --accent-ink: #fff;
  --good: #1f8a4c; --good-bg: #e7f6ed;
  --warn: #b7791f; --warn-bg: #fff8e6;
  --bad: #c53030; --bad-bg: #fff1f1;
  --info-bg: #eef4ff; --info: #2555c7;
  font: 14px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: var(--ink);
}
@media (prefers-color-scheme: dark) {
  .root:not([data-theme="light"]) {
    --ink: #f3f4f6; --muted: #9ca3af; --line: #2a2d35; --soft: #1d2027; --bg: #13151a;
    --accent: #f3f4f6; --accent-ink: #111;
    --good: #4ade80; --good-bg: #12291c;
    --warn: #fbbf24; --warn-bg: #2a2110;
    --bad: #f87171; --bad-bg: #2c1518;
    --info-bg: #16223a; --info: #93c5fd;
  }
}
.root[data-theme="dark"] {
  --ink: #f3f4f6; --muted: #9ca3af; --line: #2a2d35; --soft: #1d2027; --bg: #13151a;
  --accent: #f3f4f6; --accent-ink: #111;
  --good: #4ade80; --good-bg: #12291c;
  --warn: #fbbf24; --warn-bg: #2a2110;
  --bad: #f87171; --bad-bg: #2c1518;
  --info-bg: #16223a; --info: #93c5fd;
}

* { box-sizing: border-box; }
[hidden] { display: none !important; }
button, select, input, textarea { font: inherit; color: inherit; }
button { cursor: pointer; border: 0; background: none; }
button:disabled { cursor: not-allowed; opacity: .45; }
:focus-visible { outline: 2px solid #4c7dff; outline-offset: 2px; }

.launcher {
  position: fixed; right: 20px; bottom: 20px; z-index: 2147483646;
  padding: 11px 18px; border-radius: 999px; background: var(--accent); color: var(--accent-ink);
  font-weight: 600; box-shadow: 0 6px 20px rgba(0,0,0,.28); transition: transform .15s;
}
.launcher:hover { transform: translateY(-1px); }

.panel {
  position: fixed; top: 12px; right: 12px; bottom: 12px; z-index: 2147483647;
  width: min(470px, calc(100vw - 24px)); display: flex; flex-direction: column;
  background: var(--bg); border-radius: 20px; overflow: hidden;
  box-shadow: 0 20px 60px rgba(0,0,0,.28), 0 0 0 1px var(--line);
}
header { display: flex; align-items: center; justify-content: space-between; padding: 14px 18px 10px; gap: 8px; }
.brand { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
.brand strong { font-size: 18px; white-space: nowrap; }
.user { color: var(--muted); font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.head-actions { display: flex; align-items: center; gap: 6px; flex: 0 0 auto; }
.lang-btn {
  padding: 4px 9px; border-radius: 999px; background: var(--soft); color: var(--muted);
  font-size: 11.5px; font-weight: 700; letter-spacing: .04em;
}
.lang-btn:hover { background: var(--line); color: var(--ink); }
.icon { width: 32px; height: 32px; border-radius: 50%; color: var(--muted); display: grid; place-items: center; }
.icon:hover { background: var(--soft); color: var(--ink); }

.body { flex: 1; overflow-y: auto; padding: 4px 18px 18px; display: flex; flex-direction: column; gap: 14px; }
footer { display: flex; gap: 8px; align-items: center; padding: 12px 18px 16px; border-top: 1px solid var(--line); }
footer button { flex: 1; }

.primary { padding: 11px 16px; border-radius: 999px; background: var(--accent); color: var(--accent-ink); font-weight: 600; }
.primary:not(:disabled):hover { opacity: .88; }
.ghost { padding: 11px 14px; border-radius: 999px; background: var(--soft); font-weight: 600; flex: 0 0 auto !important; }
.ghost:hover { background: var(--line); }
.danger { padding: 9px 14px; border-radius: 999px; background: var(--bad-bg); color: var(--bad); font-weight: 600; flex: 0 0 auto !important; }
.danger:hover { opacity: .85; }
.danger.full { flex: 1 !important; padding: 11px 16px; }
.danger.solid { background: var(--bad); color: #fff; padding: 11px 16px; flex: 1 !important; }
.chip { padding: 6px 11px; border-radius: 999px; background: var(--soft); font-size: 12.5px; font-weight: 500; white-space: nowrap; }
.chip:hover { background: var(--line); }
.chip.accent { background: var(--info-bg); color: var(--info); font-weight: 600; }

.tabs { display: flex; padding: 3px; background: var(--soft); border-radius: 999px; }
.tabs button { flex: 1; padding: 7px; border-radius: 999px; color: var(--muted); font-weight: 600; font-size: 13px; }
.tabs button.active { background: var(--bg); color: var(--ink); box-shadow: 0 1px 3px rgba(0,0,0,.15); }

.field { display: flex; flex-direction: column; gap: 5px; }
.field > label { font-weight: 600; font-size: 12.5px; }
.grid2 { display: grid; grid-template-columns: 1.35fr 1fr; gap: 10px; }
.grid2-eq { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
input[type="text"], input[type="url"], select, textarea {
  width: 100%; padding: 9px 11px; border: 1px solid var(--line); border-radius: 12px; background: var(--bg);
}
input[type="color"] {
  width: 100%; height: 38px; padding: 2px 4px; border: 1px solid var(--line); border-radius: 10px; background: var(--bg); cursor: pointer;
}
input:focus, select:focus, textarea:focus { border-color: var(--muted); outline: none; }
textarea { resize: vertical; min-height: 110px; }
textarea.code { font: 12px/1.5 ui-monospace, "Cascadia Code", Consolas, monospace; min-height: 220px; }
.hint { color: var(--muted); font-size: 12px; margin: 0; }
.row { display: flex; align-items: center; gap: 8px; justify-content: space-between; }
.row.start { justify-content: flex-start; flex-wrap: wrap; }
.row.start select { width: auto; flex: 1; min-width: 120px; padding: 6px 10px; border-radius: 999px; font-size: 12.5px; }
.count { white-space: nowrap; font-weight: 600; color: var(--ink); font-size: 12px; }

.check { display: flex; align-items: center; gap: 8px; font-size: 13px; cursor: pointer; user-select: none; }
.check input { width: 16px; height: 16px; accent-color: var(--accent); cursor: pointer; }

details.box {
  border: 1px solid var(--line); border-radius: 14px; padding: 10px 12px; background: var(--soft);
}
details.box summary { cursor: pointer; font-weight: 600; font-size: 13px; list-style: none; display: flex; align-items: center; justify-content: space-between; }
details.box summary::after { content: "▾"; color: var(--muted); font-size: 12px; }
details.box[open] summary::after { content: "▴"; }
details.box .box-body { display: flex; flex-direction: column; gap: 10px; margin-top: 10px; }

.pacing-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 8px 11px; border-radius: 12px; background: var(--soft); font-size: 12.5px;
}
.pacing-bar select { width: auto; padding: 4px 8px; border-radius: 999px; font-size: 12px; font-weight: 600; }
.eta { font-weight: 700; color: var(--muted); font-size: 12px; white-space: nowrap; }

.alert { padding: 10px 12px; border-radius: 12px; font-size: 12.5px; line-height: 1.4; }
.alert:empty { display: none; }
.alert.error { margin: 0 18px 6px; background: var(--bad-bg); color: var(--bad); }
.alert.warn { background: var(--warn-bg); color: var(--warn); }
.alert.info { background: var(--info-bg); color: var(--info); }

.stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.stat { padding: 9px 6px; border-radius: 14px; background: var(--soft); text-align: center; }
.stat b { display: block; font-size: 20px; line-height: 1.1; }
.stat span { font-size: 11px; color: var(--muted); }
.stat.good b { color: var(--good); }
.stat.info b { color: var(--info); }
.stat.warn { background: var(--warn-bg); }
.stat.warn b { color: var(--warn); }

.card { border: 1px solid var(--line); border-radius: 16px; overflow: hidden; background: var(--bg); }
.card-hero {
  position: relative; min-height: 92px; padding: 14px; display: flex; gap: 12px; align-items: flex-end;
  background-color: #1f2937; background-size: cover; background-position: center; color: #fff;
}
.card-hero::before {
  content: ""; position: absolute; inset: 0;
  background: linear-gradient(180deg, rgba(0,0,0,.22) 0%, rgba(0,0,0,.76) 100%);
}
.card-hero > * { position: relative; z-index: 1; }
.hero-cover {
  width: 56px; height: 56px; border-radius: 12px; object-fit: cover; flex: 0 0 auto;
  background: rgba(255,255,255,.15); border: 2px solid rgba(255,255,255,.35);
  display: grid; place-items: center; font-size: 24px;
}
.hero-text { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 3px; }
.hero-top { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.hero-title { font-weight: 700; font-size: 15px; text-shadow: 0 1px 2px rgba(0,0,0,.5); }
.hero-desc { font-size: 12px; opacity: .9; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.hero-meta { font-size: 11.5px; opacity: .82; }
.badge { font-size: 10.5px; font-weight: 700; padding: 2px 7px; border-radius: 999px; background: rgba(255,255,255,.22); color: #fff; backdrop-filter: blur(4px); }
.badge.dark { background: var(--accent); color: var(--accent-ink); }
.badge.update { background: var(--info-bg); color: var(--info); }

.cover-picker {
  padding: 10px 12px; border-bottom: 1px solid var(--line); background: var(--soft);
  display: flex; flex-direction: column; gap: 8px;
}
.poster-strip { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; }
.poster-opt {
  position: relative; flex: 0 0 auto; width: 44px; height: 60px; border-radius: 8px; overflow: hidden;
  border: 2px solid transparent; padding: 0; background: var(--line);
}
.poster-opt img { width: 100%; height: 100%; object-fit: cover; display: block; }
.poster-opt.active { border-color: var(--good); }
.poster-opt.banner-active { border-color: var(--info); }
.poster-opt .pin {
  position: absolute; bottom: 0; left: 0; right: 0; font-size: 9px; font-weight: 700;
  background: rgba(0,0,0,.72); color: #fff; text-align: center; padding: 1px 2px;
}
.mini-inputs { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.mini-inputs input { padding: 6px 8px; border-radius: 9px; font-size: 11.5px; }

.card-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 12px 14px; background: var(--soft); }
.card-head .title { font-weight: 700; font-size: 15px; }
.meta { color: var(--muted); font-size: 12px; }
.meta.pad { padding: 8px 14px 4px; }
.open { margin-left: auto; font-weight: 600; color: var(--ink); text-decoration: none; font-size: 13px; }
.open:hover { text-decoration: underline; }

.item { display: flex; gap: 10px; align-items: flex-start; padding: 10px 14px; border-top: 1px solid var(--line); }
.item.ask { background: var(--warn-bg); box-shadow: inset 3px 0 var(--warn); }
.item.miss { background: var(--bad-bg); box-shadow: inset 3px 0 var(--bad); }
.item.upd { background: var(--info-bg); box-shadow: inset 3px 0 var(--info); }
.item.skipped { opacity: .6; }
.item.skipped .info .name { text-decoration: line-through; color: var(--muted); }
.thumb { flex: 0 0 auto; width: 40px; height: 56px; border-radius: 8px; object-fit: cover; background: var(--line); }
.thumb.letter { display: grid; place-items: center; font-weight: 700; color: var(--muted); }
.info { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 3px; }
.name-row { display: flex; align-items: center; gap: 6px; justify-content: space-between; }
.name { font-weight: 600; display: flex; align-items: center; gap: 5px; flex-wrap: wrap; min-width: 0; }
.sub { color: var(--muted); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.extras { display: flex; gap: 6px; flex-wrap: wrap; font-size: 11.5px; color: var(--muted); }
.star { color: #d97706; font-weight: 700; }
.tag { font-size: 10.5px; font-weight: 600; padding: 1px 7px; border-radius: 999px; background: var(--soft); color: var(--muted); }
.edit-btn { font-size: 11.5px; color: var(--muted); padding: 2px 7px; border-radius: 999px; background: var(--soft); flex: 0 0 auto; }
.edit-btn:hover { background: var(--line); color: var(--ink); }
.pick { display: flex; flex-direction: column; gap: 5px; margin-top: 3px; }
.pick select { padding: 6px 8px; border-radius: 10px; font-size: 12px; }
.research { display: flex; gap: 5px; }
.research input { padding: 5px 8px; border-radius: 9px; font-size: 12px; flex: 1; }
.research button { padding: 5px 10px; border-radius: 9px; background: var(--soft); font-size: 12px; font-weight: 600; }
.research button:hover { background: var(--line); }
.why { font-size: 11.5px; color: var(--bad); }

.present { border-top: 1px solid var(--line); padding: 10px 14px; font-size: 12.5px; color: var(--muted); }
.present summary { cursor: pointer; }
.present ul, .fails, .warns { margin: 6px 0 0; padding-left: 18px; }
.fails { padding: 0 14px 10px 32px; color: var(--bad); font-size: 12.5px; }
.warns { padding: 0 14px 10px 32px; color: var(--warn); font-size: 12.5px; }
.card > .meta.pad:last-child { padding-bottom: 12px; }

.done { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 16px 0 6px; font-size: 16px; text-align: center; }
.done .big { width: 52px; height: 52px; border-radius: 50%; display: grid; place-items: center; font-size: 26px; background: var(--good-bg); color: var(--good); }
.done.warn .big { background: var(--warn-bg); color: var(--warn); }
.done.bad .big { background: var(--bad-bg); color: var(--bad); }

.progress { flex: 1; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.bar { height: 6px; border-radius: 999px; background: var(--soft); overflow: hidden; }
.bar span { display: block; height: 100%; background: var(--accent); transition: width .2s; }
.progress .label { font-size: 12.5px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.manage-list { display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: 14px; overflow: hidden; }
.manage-row {
  display: flex; align-items: center; gap: 10px; padding: 10px 12px; cursor: pointer;
  border-top: 1px solid var(--line); background: var(--bg); user-select: none;
}
.manage-row:first-child { border-top: 0; }
.manage-row:hover { background: var(--soft); }
.manage-row.selected { background: var(--bad-bg); }
.manage-row input[type="checkbox"] { width: 16px; height: 16px; flex: 0 0 auto; accent-color: var(--bad); cursor: pointer; }
.manage-info { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
.manage-title { font-weight: 600; font-size: 13.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.manage-meta { font-size: 12px; color: var(--muted); }
.confirm-box { flex: 1; display: flex; flex-direction: column; gap: 8px; }
.confirm-note { font-size: 12.5px; font-weight: 600; color: var(--bad); }
.confirm-actions { display: flex; gap: 8px; }
`;
