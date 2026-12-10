const TOKEN_KEY = 'volunteer-passport:token';

/** The session token is kept in localStorage so a refresh does not sign the visitor out. */
export function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function saveToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Storage blocked: the visitor stays signed in until the page is reloaded.
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Nothing was stored, so there is nothing to clear.
  }
}
