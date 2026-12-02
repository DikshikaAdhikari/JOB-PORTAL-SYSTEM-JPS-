// API types and helpers used by the client
export type Role = "CANDIDATE" | "RECRUITER" | "ADMIN";
export type JobStatus = "DRAFT" | "OPEN" | "CLOSED" | "PENDING" | "SUSPENDED";
export type ApplicationStatus = "PENDING" | "REVIEWED" | "SHORTLISTED" | "ACCEPTED" | "REJECTED";
export type UserStatus = "ACTIVE" | "INACTIVE" | "BANNED";

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
  name: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data?: {
    user: AuthUser;
    accessToken: string;
    refreshToken: string;
  };
}

export interface RegisterResponse {
  success: boolean;
  message: string;
  data?: {
    user: Pick<AuthUser, "id" | "email" | "role" | "name">;
  };
}

interface RefreshResponse {
  success: boolean;
  message: string;
  code?: string;
  data?: {
    user: AuthUser;
    accessToken: string;
  };
}

// API base URL: the Vite dev proxy ("/api") by default in local dev,
// or VITE_API_URL in production (sanitized against whitespace/newlines, doubled schemes, or missing "/api").
const PRODUCTION_FALLBACK_API_URL = "https://job-portal-system-jps-backend.onrender.com/api";

export function resolveApiBaseUrl(raw?: string): string {
  const firstToken = (raw ?? "")
    .split(/[\r\n,]+/)
    .map((part) => part.trim())
    .find((part) => part.length > 0);

  if (firstToken) {
    const cleaned = firstToken
      .replace(/^(https?:\/\/)(?:https?:\/\/)+/i, "$1")
      .replace(/\/+$/, "");

    if (/^https?:\/\//i.test(cleaned)) {
      try {
        const parsed = new URL(cleaned);
        if (!parsed.pathname || parsed.pathname === "/") {
          parsed.pathname = "/api";
        }
        return parsed.toString().replace(/\/+$/, "");
      } catch {
        // Fall through to environment-appropriate fallback if VITE_API_URL is malformed
      }
    } else if (cleaned.startsWith("/")) {
      return cleaned;
    }
  }

  if (
    import.meta.env.PROD &&
    typeof window !== "undefined" &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1"
  ) {
    return PRODUCTION_FALLBACK_API_URL;
  }

  return "/api";
}

export const API_BASE_URL: string = resolveApiBaseUrl(import.meta.env.VITE_API_URL as string | undefined);

// Fired (on window) when the session can no longer be used (expired, banned...). App.tsx listens to it.
export const SESSION_ENDED_EVENT = "jps:session-ended";
export type SessionEndReason = "expired" | "banned" | "inactive";

export class ApiError extends Error {
  status: number;
  code: string | undefined;
  data: unknown;

  constructor(message: string, status: number, code: string | undefined, data: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

// ---------------------------------------------------------------------------
// Token / session storage
// "Remember this device" ON  -> localStorage (survives closing the browser)
// "Remember this device" OFF -> sessionStorage (cleared when the tab is closed)
// ---------------------------------------------------------------------------
const KEYS = {
  user: "jps_user",
  access: "jps_access_token",
  refresh: "jps_refresh_token",
} as const;

const ROLES: Role[] = ["CANDIDATE", "RECRUITER", "ADMIN"];

type StoreKind = "local" | "session";

function getStore(kind: StoreKind): Storage | null {
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null; // storage blocked (e.g. private mode / disabled cookies)
  }
}

function readItem(key: string): string | null {
  for (const kind of ["session", "local"] as const) {
    try {
      const value = getStore(kind)?.getItem(key) ?? null;
      if (value !== null) return value;
    } catch {
      // ignore and try the next store
    }
  }
  return null;
}

function writeItem(kind: StoreKind, key: string, value: string): void {
  try {
    getStore(kind)?.setItem(key, value);
  } catch {
    // storage full or blocked - the session simply will not persist
  }
}

function removeItemEverywhere(key: string): void {
  for (const kind of ["session", "local"] as const) {
    try {
      getStore(kind)?.removeItem(key);
    } catch {
      // ignore
    }
  }
}

// The store that currently holds the session (so refreshed tokens are written back to the same place).
function activeKind(): StoreKind {
  try {
    return getStore("session")?.getItem(KEYS.refresh) ? "session" : "local";
  } catch {
    return "local";
  }
}

function isAuthUser(value: unknown): value is AuthUser {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.email === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.role === "string" &&
    (ROLES as string[]).includes(candidate.role)
  );
}

export const authStorage = {
  setSession(user: AuthUser, accessToken: string, refreshToken: string, remember = true) {
    authStorage.clearSession();
    const kind: StoreKind = remember ? "local" : "session";
    writeItem(kind, KEYS.user, JSON.stringify(user));
    writeItem(kind, KEYS.access, accessToken);
    writeItem(kind, KEYS.refresh, refreshToken);
  },
  setAccessToken(accessToken: string) {
    writeItem(activeKind(), KEYS.access, accessToken);
  },
  setUser(user: AuthUser) {
    writeItem(activeKind(), KEYS.user, JSON.stringify(user));
  },
  clearSession() {
    removeItemEverywhere(KEYS.user);
    removeItemEverywhere(KEYS.access);
    removeItemEverywhere(KEYS.refresh);
  },
  getUser(): AuthUser | null {
    const raw = readItem(KEYS.user);
    if (!raw) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (isAuthUser(parsed)) return parsed;
    } catch {
      // fall through - corrupted data
    }
    authStorage.clearSession();
    return null;
  },
  getAccessToken(): string | null {
    return readItem(KEYS.access);
  },
  getRefreshToken(): string | null {
    return readItem(KEYS.refresh);
  },
};

function endSession(reason: SessionEndReason): void {
  const hadSession = authStorage.getUser() !== null || authStorage.getRefreshToken() !== null;
  authStorage.clearSession();
  if (hadSession) {
    window.dispatchEvent(new CustomEvent(SESSION_ENDED_EVENT, { detail: { reason } }));
  }
}

// ---------------------------------------------------------------------------
// Response helpers
// ---------------------------------------------------------------------------
async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null; // empty or non-JSON body (e.g. a proxy error page)
  }
}

function field(data: unknown, key: string): unknown {
  return typeof data === "object" && data !== null ? (data as Record<string, unknown>)[key] : undefined;
}

function reasonFromCode(code: unknown): SessionEndReason {
  if (code === "ACCOUNT_BANNED") return "banned";
  if (code === "ACCOUNT_INACTIVE") return "inactive";
  return "expired";
}

// ---------------------------------------------------------------------------
// Automatic access-token refresh
// ---------------------------------------------------------------------------
type RefreshOutcome =
  | { status: "ok"; token: string }
  | { status: "rejected"; reason: SessionEndReason }
  | { status: "unavailable" };

let refreshInFlight: Promise<RefreshOutcome> | null = null;

async function performRefresh(refreshToken: string): Promise<RefreshOutcome> {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    const data = (await readJson(response)) as RefreshResponse | null;

    if (response.ok && data?.data?.accessToken) {
      authStorage.setAccessToken(data.data.accessToken);
      if (data.data.user) authStorage.setUser(data.data.user);
      return { status: "ok", token: data.data.accessToken };
    }

    if (response.status === 400 || response.status === 401 || response.status === 403) {
      return { status: "rejected", reason: reasonFromCode(data?.code) };
    }
    return { status: "unavailable" }; // server error: keep the session, let the user retry
  } catch {
    return { status: "unavailable" }; // network error: keep the session
  }
}

// Several requests can hit an expired token at the same moment (e.g. a dashboard loading 4 endpoints);
// they all share ONE refresh call.
function refreshAccessToken(): Promise<RefreshOutcome> {
  if (refreshInFlight) return refreshInFlight;
  const refreshToken = authStorage.getRefreshToken();
  if (!refreshToken) return Promise.resolve({ status: "rejected", reason: "expired" });

  const attempt: Promise<RefreshOutcome> = performRefresh(refreshToken).finally(() => {
    if (refreshInFlight === attempt) refreshInFlight = null;
  });
  refreshInFlight = attempt;
  return attempt;
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
  } = {}
): Promise<T> {
  const { method = "GET", body, token } = options;
  const isAuthRoute = path.startsWith("/auth/");

  const send = (authToken: string | null): Promise<Response> => {
    const headers: Record<string, string> = {};
    // FormData (file uploads) must NOT get a JSON content type: the browser adds the multipart boundary itself.
    const isForm = typeof FormData !== "undefined" && body instanceof FormData;
    if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";
    if (authToken) headers["Authorization"] = `Bearer ${authToken}`;
    return fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    });
  };

  const startToken = token !== undefined ? token : authStorage.getAccessToken();
  // Callers may pass the stored token explicitly (the dashboards do). Either way, a request that carries
  // the logged-in user's token is part of the session and may be refreshed and retried.
  const usesSessionToken = !isAuthRoute && startToken === authStorage.getAccessToken();

  let response = await send(startToken);
  let data = await readJson(response);

  if (response.status === 401 && usesSessionToken) {
    if (authStorage.getRefreshToken() === null) {
      endSession("expired");
    } else {
      const latest = authStorage.getAccessToken();
      let retryToken: string | null = null;

      if (latest !== null && latest !== startToken) {
        retryToken = latest; // a parallel request already refreshed the token
      } else {
        const outcome = await refreshAccessToken();
        if (outcome.status === "ok") retryToken = outcome.token;
        else if (outcome.status === "rejected") endSession(outcome.reason);
      }

      if (retryToken !== null) {
        response = await send(retryToken);
        data = await readJson(response);
        if (response.status === 401) endSession("expired");
      }
    }
  }

  if (usesSessionToken && response.status === 403) {
    const code = field(data, "code");
    if (code === "ACCOUNT_BANNED" || code === "ACCOUNT_INACTIVE") endSession(reasonFromCode(code));
  }

  if (!response.ok) {
    const message = field(data, "message");
    const code = field(data, "code");
    throw new ApiError(
      typeof message === "string" && message ? message : "Request failed",
      response.status,
      typeof code === "string" ? code : undefined,
      data
    );
  }

  if (data === null) {
    throw new ApiError("The server returned an unexpected response", response.status, undefined, data);
  }
  return data as T;
}

export async function apiPost<T>(path: string, body: Record<string, unknown>): Promise<T> {
  return apiRequest<T>(path, { method: "POST", body });
}