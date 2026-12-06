import { HypelistClient } from "./api/client.ts";
import { Session } from "./auth/session.ts";
import { loadCredentials, saveCredentials } from "./auth/store.ts";

export class NotConnectedError extends Error {
  constructor() {
    super("Not connected to Hypelist. Run `hypelist-sync login` first.");
    this.name = "NotConnectedError";
  }
}

/** A client for the stored account. The refresh token is saved again if Firebase rotates it. */
export function createClient(): HypelistClient {
  const credentials = loadCredentials();
  if (!credentials) throw new NotConnectedError();
  return new HypelistClient(new Session(credentials, saveCredentials));
}
