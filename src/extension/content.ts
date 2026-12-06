import { mountPanel } from "./panel.ts";

// Runs in the page's own context (manifest "world": "MAIN") so API calls are the same
// requests the hypelist.com web app makes, with the session it already has.
const flag = "__hypelistSyncMounted";
const scope = window as unknown as Record<string, unknown>;
if (!scope[flag]) {
  scope[flag] = true;
  mountPanel();
}
