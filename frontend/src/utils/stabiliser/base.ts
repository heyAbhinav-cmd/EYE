// src/utils/stabiliser/base.ts

/**
 * EYE Stabiliser Engine — Base Helpers
 * All normalisation utilities live here.
 */

/** Extract array from any API response shape */
export function extractArray<T>(response: unknown): T[] {
  if (Array.isArray(response)) return response as T[];
  if (response && typeof response === 'object') {
    const r = response as Record<string, unknown>;
    if (Array.isArray(r.data)) return r.data as T[];
    if (Array.isArray(r.results)) return r.results as T[];
    if (Array.isArray(r.items)) return r.items as T[];
  }
  return [];
}

/** Extract single object from any API response shape */
export function extractObject<T>(response: unknown, fallback: T): T {
  if (!response) return fallback;
  if (typeof response !== 'object' || Array.isArray(response)) return fallback;
  const r = response as Record<string, unknown>;
  if (r.data && typeof r.data === 'object' && !Array.isArray(r.data)) {
    return r.data as T;
  }
  return response as T;
}

/** Capitalise first letter, lowercase rest */
export function capitalise(str: unknown): string {
  if (!str || typeof str !== 'string') return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

/** Title case — every word capitalised */
export function titleCase(str: unknown): string {
  if (!str || typeof str !== 'string') return '';
  return str.split(' ').map(capitalise).join(' ');
}

/** Safe string — never undefined/null */
export function safeStr(val: unknown, fallback = ''): string {
  if (val === null || val === undefined) return fallback;
  return String(val);
}

/** Safe number — never NaN */
export function safeNum(val: unknown, fallback = 0): number {
  const n = Number(val);
  return isNaN(n) ? fallback : n;
}

/** Safe array — never undefined */
export function safeArr<T>(val: unknown): T[] {
  if (Array.isArray(val)) return val as T[];
  return [];
}

/** Safe bool */
export function safeBool(val: unknown, fallback = false): boolean {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    const normalised = val.trim().toLowerCase();
    if (normalised === 'true') return true;
    if (normalised === 'false') return false;
  }
  return Boolean(val);
}

/** Normalise severity to standard values */
export function normaliseSeverity(val: unknown): 'critical' | 'high' | 'medium' | 'low' | 'info' {
  const s = String(val || '').toLowerCase();
  if (s === 'critical' || s === 'crit') return 'critical';
  if (s === 'high') return 'high';
  if (s === 'medium' || s === 'med' || s === 'moderate') return 'medium';
  if (s === 'low') return 'low';
  if (s === 'info' || s === 'informational') return 'info';
  return 'medium'; // safe default
}

/** Normalise status with a map of accepted values */
export function normaliseStatus<T extends string>(
  val: unknown,
  accepted: T[],
  fallback: T
): T {
  const s = String(val || '').toLowerCase();
  const match = accepted.find(a => a.toLowerCase() === s);
  return match || fallback;
}

/** Normalise timestamp to ISO string */
export function normaliseDate(val: unknown): string {
  if (!val) return new Date(0).toISOString();
  try {
    const parsed = new Date(String(val));
    return Number.isNaN(parsed.getTime()) ? new Date(0).toISOString() : parsed.toISOString();
  } catch {
    return new Date(0).toISOString();
  }
}

/** Pagination — always returns full pagination object */
export function normalisePagination(response: unknown) {
  const r = response as Record<string, unknown>;
  const pagination = (r?.pagination || {}) as Record<string, unknown>;
  return {
    page: safeNum(pagination.page, 1),
    pageSize: safeNum(pagination.pageSize, 25),
    total: safeNum(pagination.total, 0),
    totalPages: safeNum(pagination.totalPages, 0),
  };
}

/** Log what stabiliser had to fix (dev only) */
export function stabiliserLog(model: string, field: string, original: unknown, fixed: unknown) {
  if (import.meta.env.DEV) {
    console.debug(`[STABILISER] ${model}.${field}: ${JSON.stringify(original)} → ${JSON.stringify(fixed)}`);
  }
}
