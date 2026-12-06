// Writes updates.json, the file Firefox polls (manifest update_url) to auto-update the signed add-on.
// Usage: node scripts/updates-json.ts <version> <xpi-url>
import { readFile, writeFile } from "node:fs/promises";

const [version, link] = process.argv.slice(2);
if (!version || !link) throw new Error("Usage: node scripts/updates-json.ts <version> <xpi-url>");

const manifest = JSON.parse(await readFile("extension/manifest.json", "utf8"));
const gecko = manifest.browser_specific_settings.gecko as {
  id: string;
  strict_min_version: string;
};

const updates = {
  addons: {
    [gecko.id]: {
      updates: [
        {
          version,
          update_link: link,
          applications: { gecko: { strict_min_version: gecko.strict_min_version } },
        },
      ],
    },
  },
};
await writeFile("updates.json", `${JSON.stringify(updates, null, 2)}\n`);
