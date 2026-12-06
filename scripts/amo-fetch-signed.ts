// Fetches an already-approved signed .xpi from Mozilla AMO API v5 using AMO_JWT_ISSUER & AMO_JWT_SECRET.
// Usage: node scripts/amo-fetch-signed.ts <version> [output-path]
import { createHmac, randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const [version, outPath] = process.argv.slice(2);
if (!version) throw new Error("Usage: node scripts/amo-fetch-signed.ts <version> [output-path]");

const rawIssuer = process.env.AMO_JWT_ISSUER ?? process.env.WEB_EXT_API_KEY;
const rawSecret = process.env.AMO_JWT_SECRET ?? process.env.WEB_EXT_API_SECRET;
if (!rawIssuer || !rawSecret) {
  throw new Error("Missing AMO_JWT_ISSUER / AMO_JWT_SECRET environment variables.");
}
const issuer: string = rawIssuer;
const secret: string = rawSecret;

const manifest = JSON.parse(await readFile("extension/manifest.json", "utf8")) as {
  browser_specific_settings: { gecko: { id: string } };
};
const addonId = manifest.browser_specific_settings.gecko.id;

function makeJwt(): string {
  const now = Math.floor(Date.now() / 1000);
  const b64 = (obj: unknown) => Buffer.from(JSON.stringify(obj)).toString("base64url");
  const header = b64({ alg: "HS256", typ: "JWT" });
  const payload = b64({
    iss: issuer,
    jti: randomBytes(16).toString("hex"),
    iat: now,
    exp: now + 180,
  });
  const sig = createHmac("sha256", secret).update(`${header}.${payload}`).digest("base64url");
  return `${header}.${payload}.${sig}`;
}

const apiUrl = `https://addons.mozilla.org/api/v5/addons/addon/${encodeURIComponent(addonId)}/versions/${encodeURIComponent(version)}/`;
const metaRes = await fetch(apiUrl, { headers: { Authorization: `JWT ${makeJwt()}` } });
if (!metaRes.ok) {
  throw new Error(`AMO version lookup failed (${metaRes.status}): ${await metaRes.text()}`);
}

const meta = (await metaRes.json()) as {
  file?: { status?: string; url?: string };
};
const status = meta.file?.status ?? "unknown";
const downloadUrl = meta.file?.url;
if (status !== "public" && status !== "unlisted" && status !== "approved") {
  // AMO marks signed unlisted files as status "public" with a downloadable .xpi url.
  if (!downloadUrl) {
    throw new Error(`Version ${version} is not signed yet on AMO (status: ${status}).`);
  }
}
if (!downloadUrl) {
  throw new Error(`Version ${version} has no downloadable XPI yet (status: ${status}).`);
}

const xpiRes = await fetch(downloadUrl, { headers: { Authorization: `JWT ${makeJwt()}` } });
if (!xpiRes.ok) {
  throw new Error(`Failed downloading signed XPI (${xpiRes.status}): ${await xpiRes.text()}`);
}

const target = outPath ?? `hypelist-sync-${version}.xpi`;
await writeFile(target, Buffer.from(await xpiRes.arrayBuffer()));
console.log(`Downloaded signed XPI (${status}) -> ${target}`);
