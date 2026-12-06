/** Panel styles, scoped by the shadow root. Light theme that follows hypelist.com: black pills, soft gray cards. */
export const STYLES = `
:host { all: initial; }
.root {
  --ink: #111; --muted: #6b6b6b; --line: #e6e6e6; --soft: #f3f3f3; --bg: #fff;
  --good: #1f8a4c; --warn: #b7791f; --warn-bg: #fff8e6; --bad: #c53030; --bad-bg: #fff1f1;
  font: 14px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: var(--ink);
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
button, select, input, textarea { font: inherit; color: inherit; }
button { cursor: pointer; border: 0; background: none; }
button:disabled { cursor: not-allowed; opacity: .4; }
:focus-visible { outline: 2px solid #4c7dff; outline-offset: 2px; }

.launcher {
  position: fixed; right: 20px; bottom: 20px; z-index: 2147483646;
  padding: 11px 18px; border-radius: 999px; background: var(--ink); color: #fff;
  font-weight: 600; box-shadow: 0 6px 20px rgba(0,0,0,.25);
}
.launcher:hover { transform: translateY(-1px); }

.panel {
  position: fixed; top: 12px; right: 12px; bottom: 12px; z-index: 2147483647;
  width: min(440px, calc(100vw - 24px)); display: flex; flex-direction: column;
  background: var(--bg); border-radius: 20px; overflow: hidden;
  box-shadow: 0 20px 60px rgba(0,0,0,.22), 0 0 0 1px rgba(0,0,0,.06);
}
header { display: flex; align-items: center; justify-content: space-between; padding: 16px 18px 10px; }
.brand { display: flex; align-items: baseline; gap: 8px; }
.brand strong { font-size: 18px; }
.user { color: var(--muted); font-size: 13px; }
.icon { width: 32px; height: 32px; border-radius: 50%; color: var(--muted); }
.icon:hover { background: var(--soft); color: var(--ink); }

.body { flex: 1; overflow-y: auto; padding: 4px 18px 18px; display: flex; flex-direction: column; gap: 14px; }
footer { display: flex; gap: 8px; padding: 12px 18px 16px; border-top: 1px solid var(--line); }
footer button { flex: 1; }

.primary { padding: 12px 16px; border-radius: 999px; background: var(--ink); color: #fff; font-weight: 600; }
.primary:not(:disabled):hover { background: #333; }
.ghost { padding: 12px 16px; border-radius: 999px; background: var(--soft); font-weight: 600; flex: 0 0 auto !important; }
.ghost:hover { background: var(--line); }
.chip { padding: 6px 12px; border-radius: 999px; background: var(--soft); font-size: 13px; }
.chip:hover { background: var(--line); }

.tabs { display: flex; padding: 3px; background: var(--soft); border-radius: 999px; }
.tabs button { flex: 1; padding: 7px; border-radius: 999px; color: var(--muted); font-weight: 600; font-size: 13px; }
.tabs button.active { background: var(--bg); color: var(--ink); box-shadow: 0 1px 3px rgba(0,0,0,.12); }

.field { display: flex; flex-direction: column; gap: 6px; }
.field > label { font-weight: 600; font-size: 13px; }
.grid2 { display: grid; grid-template-columns: 1.4fr 1fr; gap: 10px; }
input, select, textarea {
  width: 100%; padding: 10px 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--bg);
}
input:focus, select:focus, textarea:focus { border-color: #999; outline: none; }
textarea { resize: vertical; min-height: 120px; }
textarea.code { font: 12.5px/1.5 ui-monospace, "Cascadia Code", Consolas, monospace; }
.hint { color: var(--muted); font-size: 12.5px; margin: 0; }
.row { display: flex; align-items: center; gap: 8px; justify-content: space-between; }
.row.start { justify-content: flex-start; flex-wrap: wrap; }
.row.start select { width: auto; flex: 1; min-width: 140px; padding: 6px 10px; border-radius: 999px; font-size: 13px; }
.count { white-space: nowrap; font-weight: 600; color: var(--ink); }

.alert { padding: 10px 12px; border-radius: 12px; font-size: 13px; }
.alert:empty { display: none; }
.alert.error { margin: 0 18px 6px; background: var(--bad-bg); color: var(--bad); }
.alert.info { background: var(--soft); }

.stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.stat { padding: 10px; border-radius: 14px; background: var(--soft); text-align: center; }
.stat b { display: block; font-size: 22px; line-height: 1.1; }
.stat span { font-size: 12px; color: var(--muted); }
.stat.good b { color: var(--good); }
.stat.warn { background: var(--warn-bg); }
.stat.warn b { color: var(--warn); }

.card { border: 1px solid var(--line); border-radius: 16px; overflow: hidden; }
.card-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 12px 14px; background: var(--soft); }
.card-head .title { font-weight: 700; font-size: 15px; }
.meta { color: var(--muted); font-size: 12.5px; }
.meta.pad { padding: 8px 14px 0; }
.badge { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: var(--ink); color: #fff; }
.badge.update { background: var(--line); color: var(--ink); }
.open { margin-left: auto; font-weight: 600; color: var(--ink); text-decoration: none; }
.open:hover { text-decoration: underline; }

.item { display: flex; gap: 12px; align-items: center; padding: 10px 14px; border-top: 1px solid var(--line); }
.card-head + .item { border-top: 0; }
.item.ask { background: var(--warn-bg); box-shadow: inset 3px 0 var(--warn); }
.item.miss { background: var(--bad-bg); box-shadow: inset 3px 0 var(--bad); }
.item.skipped .info .name { text-decoration: line-through; color: var(--muted); }
.thumb { flex: 0 0 auto; width: 40px; height: 58px; border-radius: 8px; object-fit: cover; background: var(--line); }
.thumb.letter { display: grid; place-items: center; font-weight: 700; color: var(--muted); }
.info { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 3px; }
.name { font-weight: 600; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.sub { color: var(--muted); font-size: 12.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tag { font-size: 11px; font-weight: 600; padding: 1px 7px; border-radius: 999px; background: var(--soft); color: var(--muted); }
.pick { display: flex; flex-direction: column; gap: 4px; }
.pick select { padding: 6px 8px; border-radius: 10px; font-size: 12.5px; }
.why { font-size: 12px; color: var(--bad); }

.present { border-top: 1px solid var(--line); padding: 10px 14px; font-size: 13px; color: var(--muted); }
.present summary { cursor: pointer; }
.present ul, .fails { margin: 6px 0 0; padding-left: 18px; }
.fails { padding: 0 14px 10px 32px; color: var(--bad); font-size: 13px; }
.card > .meta.pad:last-child { padding-bottom: 12px; }

.done { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 18px 0 6px; font-size: 16px; }
.done .big { width: 52px; height: 52px; border-radius: 50%; display: grid; place-items: center; font-size: 26px; background: #e7f6ed; color: var(--good); }
.done.warn .big { background: var(--warn-bg); color: var(--warn); }

.progress { flex: 1; display: flex; flex-direction: column; gap: 8px; }
.bar { height: 6px; border-radius: 999px; background: var(--soft); overflow: hidden; }
.bar span { display: block; height: 100%; background: var(--ink); transition: width .2s; }
.progress .label { font-size: 13px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
`;
