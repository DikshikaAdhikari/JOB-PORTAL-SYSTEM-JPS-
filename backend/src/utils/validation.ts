// Small, dependency-free helpers for validating untrusted request input.

/** Returns the trimmed string if it is non-empty and within maxLength, otherwise null. */
export function cleanString(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= maxLength ? trimmed : null;
}

export type OptionalText = { ok: true; value: string | null } | { ok: false };

/** Optional text field: undefined / null / empty string -> null, valid string -> trimmed, anything else -> invalid. */
export function optionalText(value: unknown, maxLength: number): OptionalText {
  if (value === undefined || value === null) return { ok: true, value: null };
  if (typeof value !== "string") return { ok: false };
  const trimmed = value.trim();
  if (trimmed.length === 0) return { ok: true, value: null };
  return trimmed.length <= maxLength ? { ok: true, value: trimmed } : { ok: false };
}

/** Reads a query-string value as a single trimmed string (ignores arrays/objects). */
export function queryString(value: unknown, maxLength = 100): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= maxLength ? trimmed : undefined;
}

export interface Pagination {
  page: number;
  limit: number;
  skip: number;
}

function toPositiveInt(value: unknown, fallback: number): number {
  if (typeof value !== "string") return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function parsePagination(
  query: Record<string, unknown>,
  options: { defaultLimit?: number; maxLimit?: number } = {}
): Pagination {
  const defaultLimit = options.defaultLimit ?? 50;
  const maxLimit = options.maxLimit ?? 100;
  const page = Math.min(toPositiveInt(query.page, 1), 100000);
  const limit = Math.min(toPositiveInt(query.limit, defaultLimit), maxLimit);
  return { page, limit, skip: (page - 1) * limit };
}

export function buildPageMeta(total: number, pagination: Pagination) {
  return {
    page: pagination.page,
    limit: pagination.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
  };
}