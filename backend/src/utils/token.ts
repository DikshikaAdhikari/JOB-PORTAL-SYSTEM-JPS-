import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";
import { Role, TokenPayload } from "../types/index.js";

type ExpiresIn = NonNullable<SignOptions["expiresIn"]>;
type TokenType = "access" | "refresh";

const ROLES: Role[] = ["CANDIDATE", "RECRUITER", "ADMIN"];

export type TokenVerification =
  | { ok: true; payload: TokenPayload }
  | { ok: false; reason: "expired" | "invalid" };

function sign(payload: TokenPayload, type: TokenType, secret: string, expiresIn: string): string {
  return jwt.sign(
    { id: payload.id, email: payload.email, role: payload.role, type },
    secret,
    { expiresIn: expiresIn as ExpiresIn, algorithm: "HS256" }
  );
}

function toPayload(decoded: unknown, expectedType: TokenType): TokenPayload | null {
  if (typeof decoded !== "object" || decoded === null) return null;
  const claims = decoded as Record<string, unknown>;

  // The "type" claim makes sure a refresh token can never be used as an access token (and vice versa).
  if (claims.type !== expectedType) return null;
  if (typeof claims.id !== "string" || typeof claims.email !== "string" || typeof claims.role !== "string") {
    return null;
  }
  if (!ROLES.includes(claims.role as Role)) return null;

  return { id: claims.id, email: claims.email, role: claims.role as Role };
}

function verify(token: string, type: TokenType, secret: string): TokenVerification {
  try {
    const decoded = jwt.verify(token, secret, { algorithms: ["HS256"] });
    const payload = toPayload(decoded, type);
    return payload ? { ok: true, payload } : { ok: false, reason: "invalid" };
  } catch (error) {
    return { ok: false, reason: error instanceof jwt.TokenExpiredError ? "expired" : "invalid" };
  }
}

export const signAccessToken = (payload: TokenPayload): string =>
  sign(payload, "access", env.JWT_SECRET, env.JWT_EXPIRES_IN);

export const signRefreshToken = (payload: TokenPayload): string =>
  sign(payload, "refresh", env.JWT_REFRESH_SECRET, env.JWT_REFRESH_EXPIRES_IN);

export const verifyAccessToken = (token: string): TokenVerification =>
  verify(token, "access", env.JWT_SECRET);

export const verifyRefreshToken = (token: string): TokenVerification =>
  verify(token, "refresh", env.JWT_REFRESH_SECRET);