import { z } from "zod";
import { mountPanel } from "./panel.ts";

// Keep Zod strictly CSP/AMO-safe (no `new Function` JIT in browser extension context).
z.config({ jitless: true });

// Runs in the page's own context (manifest "world": "MAIN") so API calls share the page's
// origin, cookies, and session without extra browser permissions. Avoids leaving global window flags.
let mounted = false;
if (!mounted && document.documentElement) {
  mounted = true;
  mountPanel();
}
