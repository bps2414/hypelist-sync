import type { AccessToken, AuthProvider, CooldownStore } from "../api/client.ts";

// Keys the hypelist.com web app uses for its own session. The site refreshes the token itself.
const TOKEN_KEY = "hypelist_auth_token";
const EXPIRY_KEY = "hypelist_auth_expiry";
const USER_KEY = "hypelist_user";
const COOLDOWN_KEY = "hs_cd_until";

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

/**
 * Reuses the session of the signed-in hypelist.com tab. Nothing is stored by the extension.
 * On forceRefresh (after a 401), briefly waits in case the web app rotated the token in storage.
 */
export const pageAuth: AuthProvider = {
  async get(forceRefresh = false): Promise<AccessToken> {
    if (forceRefresh) {
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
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

/** Stores circuit-breaker cooldown in sessionStorage so accidental page reloads keep protecting the account. */
export const sessionCooldownStore: CooldownStore = {
  getUntil(): number {
    try {
      const raw = sessionStorage.getItem(COOLDOWN_KEY);
      const parsed = raw ? Number(raw) : 0;
      return Number.isFinite(parsed) ? parsed : 0;
    } catch {
      return 0;
    }
  },
  setUntil(timestampMs: number): void {
    try {
      sessionStorage.setItem(COOLDOWN_KEY, String(timestampMs));
    } catch {
      // Ignore storage quota / private mode issues.
    }
  },
};
