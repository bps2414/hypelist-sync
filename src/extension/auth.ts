import type { AccessToken, AuthProvider } from "../api/client.ts";

// Keys the hypelist.com web app uses for its own session. The site refreshes the token itself.
const TOKEN_KEY = "hypelist_auth_token";
const EXPIRY_KEY = "hypelist_auth_expiry";
const USER_KEY = "hypelist_user";

export class NotSignedInError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotSignedInError";
  }
}

export interface PageUser {
  uid: string;
  username?: string;
}

export function pageUser(): PageUser | undefined {
  try {
    const user = JSON.parse(localStorage.getItem(USER_KEY) ?? "null") as Partial<PageUser> | null;
    return user?.uid
      ? { uid: user.uid, ...(user.username ? { username: user.username } : {}) }
      : undefined;
  } catch {
    return undefined;
  }
}

/** Reuses the session of the signed-in hypelist.com tab. Nothing is stored by the extension. */
export const pageAuth: AuthProvider = {
  async get(): Promise<AccessToken> {
    const token = localStorage.getItem(TOKEN_KEY);
    const user = pageUser();
    if (!token || !user) throw new NotSignedInError("Sign in to Hypelist first.");
    const expiry = localStorage.getItem(EXPIRY_KEY);
    if (expiry && Date.parse(expiry) < Date.now()) {
      throw new NotSignedInError("Your Hypelist session expired. Reload the page and try again.");
    }
    return { token, uid: user.uid };
  },
};
