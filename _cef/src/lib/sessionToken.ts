const KEY = "auth.sessionToken";

export function loadToken(): string | null {
    try {
        return localStorage.getItem(KEY);
    } catch {
        return null;
    }
}

export function saveToken(token: string) {
    try {
        localStorage.setItem(KEY, token);
    } catch { /* ignore */ }
}

export function clearToken() {
    try {
        localStorage.removeItem(KEY);
    } catch { /* ignore */ }
}