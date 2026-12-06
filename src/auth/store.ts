import { Entry } from "@napi-rs/keyring";
import { type Credentials, decodeConnectionCode } from "./connection-code.ts";

/** Overrides the keychain, e.g. for CI or MCP clients that run without access to it. */
export const CONNECTION_ENV = "HYPELIST_SYNC_CONNECTION";

const entry = () => new Entry("hypelist-sync", "default");

export function loadCredentials(): Credentials | undefined {
  const fromEnv = process.env[CONNECTION_ENV];
  if (fromEnv) return decodeConnectionCode(fromEnv);
  const stored = entry().getPassword();
  if (!stored) return undefined;
  const parsed = JSON.parse(stored) as Partial<Credentials>;
  if (!parsed.apiKey || !parsed.refreshToken) return undefined;
  return { apiKey: parsed.apiKey, refreshToken: parsed.refreshToken };
}

export function saveCredentials(credentials: Credentials): void {
  if (process.env[CONNECTION_ENV]) return;
  entry().setPassword(JSON.stringify(credentials));
}

export function deleteCredentials(): boolean {
  return entry().deleteCredential();
}
