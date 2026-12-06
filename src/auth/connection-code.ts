/**
 * A connection code carries what is needed to mint Hypelist access tokens outside the browser:
 * the web app's public Firebase API key and the signed-in user's Firebase refresh token.
 * It is a secret: anyone holding it can act as the account until the user signs out everywhere.
 */
export interface Credentials {
  apiKey: string;
  refreshToken: string;
}

const PREFIX = "hls1.";

export function encodeConnectionCode(credentials: Credentials): string {
  const json = JSON.stringify({ k: credentials.apiKey, r: credentials.refreshToken });
  return PREFIX + Buffer.from(json, "utf8").toString("base64url");
}

export function decodeConnectionCode(code: string): Credentials {
  const trimmed = code.trim();
  if (!trimmed.startsWith(PREFIX)) {
    throw new Error("Not a hypelist-sync connection code (it should start with 'hls1.').");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(trimmed.slice(PREFIX.length), "base64url").toString("utf8"));
  } catch {
    throw new Error("The connection code is damaged. Copy it again from the bookmarklet.");
  }
  const { k, r } = (parsed ?? {}) as { k?: unknown; r?: unknown };
  if (typeof k !== "string" || typeof r !== "string" || !k || !r) {
    throw new Error("The connection code is incomplete. Copy it again from the bookmarklet.");
  }
  return { apiKey: k, refreshToken: r };
}
