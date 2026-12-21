export const AUTH_TOKEN_KEY = "nabiji_auth_token_v1";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // ignore storage quota / privacy errors
  }
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE",
  path: string,
  payload?: unknown,
  fallbackError = "მოთხოვნის შესრულება ვერ მოხერხდა.",
  timeoutMs = 45000
): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  const headers: Record<string, string> = {};
  if (payload !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  const token = getStoredToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: payload !== undefined ? JSON.stringify(payload) : undefined,
      signal: controller.signal,
    });

    const rawText = await res.text();
    let parsed: Record<string, unknown> = {};
    if (rawText) {
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        // Non-JSON response
      }
    }

    if (!res.ok) {
      const serverMsg = typeof parsed.error === "string" ? parsed.error : "";
      throw new ApiError(res.status, serverMsg || fallbackError);
    }

    return parsed as T;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError(408, "მოთხოვნის დრო ამოიწურა. გთხოვთ სცადოთ კიდევ ერთხელ.");
    }
    throw new ApiError(500, err instanceof Error ? err.message : fallbackError);
  } finally {
    window.clearTimeout(timer);
  }
}

export function apiGet<T>(path: string, fallbackError?: string): Promise<T> {
  return requestJson<T>("GET", path, undefined, fallbackError);
}

export function apiPost<T>(
  path: string,
  payload: unknown,
  fallbackError?: string,
  timeoutMs = 45000
): Promise<T> {
  return requestJson<T>("POST", path, payload, fallbackError, timeoutMs);
}

export function apiPatch<T>(path: string, payload: unknown, fallbackError?: string): Promise<T> {
  return requestJson<T>("PATCH", path, payload, fallbackError);
}

export function apiDelete<T>(path: string, fallbackError?: string): Promise<T> {
  return requestJson<T>("DELETE", path, undefined, fallbackError);
}

/**
 * Backwards-compatible POST JSON helper used across AI workspace components.
 */
export function postJson<T>(
  url: string,
  payload: unknown,
  fallbackError: string,
  timeoutMs = 45000
): Promise<T> {
  return apiPost<T>(url, payload, fallbackError, timeoutMs);
}
