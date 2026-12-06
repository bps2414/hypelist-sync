import type { AccessToken, AuthProvider } from "../api/client.ts";
import { API_BASE, FIREBASE_TOKEN_URL } from "../api/endpoints.ts";
import type { Credentials } from "./connection-code.ts";

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

const EXPIRED_REASONS = [
  "INVALID_REFRESH_TOKEN",
  "TOKEN_EXPIRED",
  "USER_DISABLED",
  "USER_NOT_FOUND",
];

/**
 * Turns stored credentials into a Hypelist access token, the same way the web app does:
 * Firebase refresh token -> Firebase ID token -> POST /auth/login -> Hypelist access token.
 */
export class Session implements AuthProvider {
  #credentials: Credentials;
  readonly #onRotate: ((credentials: Credentials) => void) | undefined;
  #cached: (AccessToken & { expiresAt: number }) | undefined;

  constructor(credentials: Credentials, onRotate?: (credentials: Credentials) => void) {
    this.#credentials = credentials;
    this.#onRotate = onRotate;
  }

  async get(forceRefresh = false): Promise<AccessToken> {
    if (!forceRefresh && this.#cached && this.#cached.expiresAt - Date.now() > 60_000) {
      return { token: this.#cached.token, uid: this.#cached.uid };
    }
    const idToken = await this.#idToken();
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ id_token: idToken }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      data?: { access_token?: string; uid?: string; expiry_date?: string };
      errorMessage?: string;
    };
    const data = json.data;
    if (!res.ok || !data?.access_token || !data.uid) {
      throw new AuthError(
        `Hypelist login failed (${res.status}${json.errorMessage ? `: ${json.errorMessage}` : ""}).`,
      );
    }
    const expiresAt = data.expiry_date ? Date.parse(data.expiry_date) : Date.now() + 60 * 60_000;
    this.#cached = { token: data.access_token, uid: data.uid, expiresAt };
    return { token: data.access_token, uid: data.uid };
  }

  async #idToken(): Promise<string> {
    const res = await fetch(
      `${FIREBASE_TOKEN_URL}?key=${encodeURIComponent(this.#credentials.apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: this.#credentials.refreshToken,
        }),
      },
    );
    const json = (await res.json().catch(() => ({}))) as {
      id_token?: string;
      refresh_token?: string;
      error?: { message?: string };
    };
    if (!res.ok || !json.id_token) {
      const reason = json.error?.message ?? `HTTP ${res.status}`;
      if (EXPIRED_REASONS.some((r) => reason.startsWith(r))) {
        throw new AuthError("Your Hypelist connection expired. Run `hypelist-sync login` again.");
      }
      throw new AuthError(`Could not refresh the Hypelist session (${reason}).`);
    }
    if (json.refresh_token && json.refresh_token !== this.#credentials.refreshToken) {
      this.#credentials = { ...this.#credentials, refreshToken: json.refresh_token };
      this.#onRotate?.(this.#credentials);
    }
    return json.id_token;
  }
}
