import { Response, NextFunction } from "express";
import { prisma } from "../config/db.js";
import { verifyAccessToken } from "../utils/token.js";
import { AuthenticatedRequest, Role, TokenPayload } from "../types/index.js";

type AuthOutcome =
  | { ok: true; user: TokenPayload }
  | { ok: false; status: number; code: string; message: string };

const extractBearerToken = (req: AuthenticatedRequest): string | null => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
};

/**
 * Verifies the access token AND re-checks the account in the database on every request,
 * so banned / inactive / deleted users lose access immediately instead of when their token expires.
 * The role is taken from the database, not from the token.
 */
async function resolveUser(token: string): Promise<AuthOutcome> {
  const verified = verifyAccessToken(token);
  if (!verified.ok) {
    return verified.reason === "expired"
      ? { ok: false, status: 401, code: "TOKEN_EXPIRED", message: "Access token has expired" }
      : { ok: false, status: 401, code: "INVALID_TOKEN", message: "Invalid authentication token" };
  }

  const account = await prisma.user.findUnique({
    where: { id: verified.payload.id },
    select: { id: true, email: true, role: true, status: true },
  });

  if (!account) {
    return { ok: false, status: 401, code: "ACCOUNT_NOT_FOUND", message: "Account no longer exists" };
  }
  if (account.status === "BANNED") {
    return { ok: false, status: 403, code: "ACCOUNT_BANNED", message: "Your account has been banned" };
  }
  if (account.status === "INACTIVE") {
    return { ok: false, status: 403, code: "ACCOUNT_INACTIVE", message: "Your account is inactive" };
  }

  return { ok: true, user: { id: account.id, email: account.email, role: account.role } };
}

export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({
      success: false,
      code: "TOKEN_REQUIRED",
      message: "Authentication token is required",
    });
    return;
  }

  try {
    const outcome = await resolveUser(token);
    if (!outcome.ok) {
      res.status(outcome.status).json({ success: false, code: outcome.code, message: outcome.message });
      return;
    }
    req.user = outcome.user;
    next();
  } catch (error) {
    console.error("[AuthMiddleware] authenticateToken error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * For public routes that show more to logged-in users (e.g. a recruiter viewing their own draft job).
 * A missing, invalid or expired token simply means "anonymous" - it never blocks the request.
 */
export const optionalAuthenticate = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  const token = extractBearerToken(req);
  if (token) {
    try {
      const outcome = await resolveUser(token);
      if (outcome.ok) {
        req.user = outcome.user;
      }
    } catch (error) {
      console.error("[AuthMiddleware] optionalAuthenticate error:", error);
    }
  }
  next();
};

export const authorizeRoles = (...roles: Role[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        code: "TOKEN_REQUIRED",
        message: "Authentication required",
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        code: "FORBIDDEN",
        message: "Forbidden: you do not have permission to perform this action",
      });
      return;
    }

    next();
  };
};