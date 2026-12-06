export const STYLES = `
:host { all: initial; }
* { box-sizing: border-box; }
.root { font: 14px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; color: #f2f2f2; }
button, select, textarea, input { font: inherit; color: inherit; }
button { cursor: pointer; border: 1px solid #3a3a3a; background: #232323; border-radius: 8px; padding: 6px 12px; }
button:hover:not(:disabled) { background: #2e2e2e; }
button:disabled { opacity: .45; cursor: default; }
button.primary { background: #f2f2f2; color: #111; border-color: #f2f2f2; font-weight: 600; }
button.primary:hover:not(:disabled) { background: #fff; }
select { background: #232323; border: 1px solid #3a3a3a; border-radius: 6px; padding: 3px 6px; max-width: 100%; }

.launcher {
  position: fixed; right: 20px; bottom: 20px; z-index: 2147483646;
  border-radius: 999px; padding: 10px 16px; background: #f2f2f2; color: #111; border: 0;
  font-weight: 600; box-shadow: 0 6px 24px rgba(0,0,0,.35);
}
.launcher:hover:not(:disabled) { background: #fff; }

.panel {
  position: fixed; top: 0; right: 0; bottom: 0; z-index: 2147483647; width: min(480px, 100vw);
  display: flex; flex-direction: column; background: #161616; border-left: 1px solid #2c2c2c;
  box-shadow: -12px 0 40px rgba(0,0,0,.45);
}
.panel[hidden] { display: none; }
header { display: flex; align-items: center; gap: 8px; padding: 14px 16px; border-bottom: 1px solid #2c2c2c; }
header h1 { font-size: 15px; margin: 0; font-weight: 650; }
header .user { color: #9a9a9a; font-size: 13px; flex: 1; }
header .close { border: 0; background: none; font-size: 20px; line-height: 1; padding: 2px 6px; }

.body { flex: 1; overflow: auto; padding: 14px 16px; display: flex; flex-direction: column; gap: 12px; }
.hint { color: #9a9a9a; font-size: 12.5px; margin: 0; }
textarea {
  width: 100%; min-height: 220px; resize: vertical; background: #0f0f0f; border: 1px solid #2c2c2c;
  border-radius: 8px; padding: 10px; font: 12.5px/1.5 ui-monospace, "Cascadia Code", Consolas, monospace; tab-size: 2;
}
.row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.message { border-radius: 8px; padding: 8px 10px; font-size: 13px; white-space: pre-wrap; }
.message:empty { display: none; }
.message.error { background: #3a1414; color: #ffb4b4; }
.message.info { background: #1f2a1f; color: #bde5bd; }

.list { border: 1px solid #2c2c2c; border-radius: 10px; overflow: hidden; }
.list-head { padding: 8px 10px; background: #1e1e1e; display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; }
.list-head .title { font-weight: 650; }
.badge { font-size: 11px; text-transform: uppercase; letter-spacing: .04em; border-radius: 4px; padding: 1px 6px; }
.badge.create { background: #1d3b22; color: #9be3a6; }
.badge.update { background: #3b341d; color: #e8d38c; }
.meta { color: #9a9a9a; font-size: 12.5px; }
.item { display: grid; grid-template-columns: 18px 1fr; gap: 2px 8px; padding: 7px 10px; border-top: 1px solid #242424; }
.item .mark { font-weight: 700; }
.item .mark.add { color: #7bd88f; }
.item .mark.ask { color: #f0c75e; }
.item .mark.miss { color: #ff8a8a; }
.item .mark.same { color: #6b6b6b; }
.item .name { overflow-wrap: anywhere; }
.item .cat { color: #8a8a8a; font-size: 12px; margin-left: 6px; }
.item .target { grid-column: 2; color: #b5b5b5; font-size: 12.5px; overflow-wrap: anywhere; }
.item .target select { width: 100%; }
.item.exists { opacity: .55; }

footer { border-top: 1px solid #2c2c2c; padding: 12px 16px; display: flex; gap: 8px; align-items: center; }
footer .summary { flex: 1; color: #9a9a9a; font-size: 12.5px; }
a { color: #9cc4ff; }
.result { border: 1px solid #2c2c2c; border-radius: 10px; padding: 8px 10px; }
.result ul { margin: 6px 0 0; padding-left: 18px; color: #ffb4b4; font-size: 12.5px; }
`;
