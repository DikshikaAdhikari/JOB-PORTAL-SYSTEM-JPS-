import type { Role } from "./api";

export type ViewName =
  | "home"
  | "find-jobs"
  | "login"
  | "register"
  | "candidate-dashboard"
  | "recruiter-dashboard"
  | "admin-dashboard"
  | "notifications";

const VIEW_NAMES: readonly ViewName[] = [
  "home",
  "find-jobs",
  "login",
  "register",
  "candidate-dashboard",
  "recruiter-dashboard",
  "admin-dashboard",
  "notifications",
];

// Pages any signed-in user may open (every role).
const AUTH_ONLY: readonly ViewName[] = ["notifications"];

// Which role may open which protected page.
const REQUIRED_ROLE: Partial<Record<ViewName, Role>> = {
  "candidate-dashboard": "CANDIDATE",
  "recruiter-dashboard": "RECRUITER",
  "admin-dashboard": "ADMIN",
};

export const isViewName = (value: string): value is ViewName =>
  (VIEW_NAMES as readonly string[]).includes(value);

export function dashboardViewFor(role: string): ViewName {
  switch (role) {
    case "CANDIDATE":
      return "candidate-dashboard";
    case "RECRUITER":
      return "recruiter-dashboard";
    case "ADMIN":
      return "admin-dashboard";
    default:
      return "home";
  }
}

/** Reads the view name from a URL hash such as "#candidate-dashboard". Unknown hashes return null. */
export function viewFromHash(hash: string): ViewName | null {
  const name = hash.replace(/^#/, "");
  return isViewName(name) ? name : null;
}

const PATH_ALIASES: Record<string, ViewName> = {
  "/": "home",
  "/home": "home",
  "/jobs": "find-jobs",
  "/find-jobs": "find-jobs",
  "/login": "login",
  "/register": "register",
  "/candidate-dashboard": "candidate-dashboard",
  "/recruiter-dashboard": "recruiter-dashboard",
  "/admin-dashboard": "admin-dashboard",
  "/notifications": "notifications",
};

/** Reads the view name from hash first, then falls back to direct pathname URLs (e.g. /jobs, /login). */
export function viewFromLocation(location: Pick<Location, "hash" | "pathname">): ViewName | null {
  const fromHash = viewFromHash(location.hash);
  if (fromHash) return fromHash;
  const normalizedPath = location.pathname.replace(/\/+$/, "") || "/";
  return PATH_ALIASES[normalizedPath] ?? null;
}

/**
 * Route guard. Returns the view the user is actually allowed to see:
 * - dashboards need a login with the matching role (otherwise: login page, or the user's own dashboard)
 * - login / register are not shown to people who are already signed in
 * The server still enforces every permission; this only keeps the UI honest.
 */
export function resolveView(requested: ViewName, session: { role: string } | null): ViewName {
  const requiredRole = REQUIRED_ROLE[requested];

  if (requiredRole) {
    if (!session) return "login";
    return session.role === requiredRole ? requested : dashboardViewFor(session.role);
  }

  if (AUTH_ONLY.includes(requested)) return session ? requested : "login";

  if ((requested === "login" || requested === "register") && session) {
    return dashboardViewFor(session.role);
  }

  return requested;
}