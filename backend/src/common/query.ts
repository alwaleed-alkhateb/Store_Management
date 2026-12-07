// Helpers for list endpoints: pagination, sorting, search and date ranges.
import { column } from '../database/pool';

export type Query = Record<string, any>;

export interface ListMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export function pageParams(query: Query, maxLimit = 200) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit, skip: (page - 1) * limit, take: limit };
}

export const meta = (page: number, limit: number, total: number): ListMeta => ({
  page,
  limit,
  total,
  pages: Math.max(1, Math.ceil(total / limit)),
});

/** `sort=-createdAt,name` -> "created_at DESC, name ASC", limited to the allowed fields (safe to put in SQL). */
export function orderBy(query: Query, allowed: string[], fallback = 'id DESC'): string {
  if (!query.sort) return fallback;
  const out = String(query.sort)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s): [string, string] => (s.startsWith('-') ? [s.slice(1), 'DESC'] : [s, 'ASC']))
    .filter(([f]) => allowed.includes(f))
    .map(([f, d]) => `${column(f)} ${d}`);
  return out.length ? out.join(', ') : fallback;
}

/**
 * Collects the conditions of a WHERE clause. Write each value as ? in the condition; it is sent to PostgreSQL
 * as a numbered parameter and never becomes part of the SQL text.
 */
export class Where {
  private readonly conditions: string[] = [];
  readonly params: unknown[] = [];

  add(condition: string, ...values: unknown[]): this {
    let i = 0;
    this.conditions.push(condition.replace(/\?/g, () => {
      this.params.push(values[i++]);
      return `$${this.params.length}`;
    }));
    return this;
  }

  /** Case-insensitive "contains" search in any of the fields. */
  search(term: unknown, fields: string[]): this {
    const text = String(term ?? '').trim();
    if (!text || !fields.length) return this;
    const pattern = `%${text.replace(/[\\%_]/g, '\\$&')}%`;
    return this.add(`(${fields.map((f) => `${column(f)} ILIKE ?`).join(' OR ')})`, ...fields.map(() => pattern));
  }

  /** `from` / `to` (YYYY-MM-DD) of the request, applied to a timestamp column. */
  dateRange(query: Query, columnName = 'created_at'): this {
    if (isDay(query.from)) this.add(`${columnName} >= ?`, startOfDay(query.from));
    if (isDay(query.to)) this.add(`${columnName} <= ?`, endOfDay(query.to));
    return this;
  }

  /** The same for a DATE column: compare calendar days, so the time zone cannot shift the range by a day. */
  days(query: Query, columnName: string): this {
    if (isDay(query.from)) this.add(`${columnName} >= ?`, query.from);
    if (isDay(query.to)) this.add(`${columnName} <= ?`, query.to);
    return this;
  }

  /** "WHERE a AND b", or an empty string. */
  toString(): string {
    return this.conditions.length ? `WHERE ${this.conditions.join(' AND ')}` : '';
  }
}

const startOfDay = (s: string) => new Date(`${s}T00:00:00.000`);
const endOfDay = (s: string) => new Date(`${s}T23:59:59.999`);
const isDay = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Report range: defaults to the last 30 days. */
export function rangeDates(query: Query) {
  const from = isDay(query.from) ? startOfDay(query.from) : new Date(Date.now() - 29 * 864e5);
  const to = isDay(query.to) ? endOfDay(query.to) : new Date();
  if (!isDay(query.from)) from.setHours(0, 0, 0, 0);
  return { from, to };
}

export const intOrUndef = (v: unknown): number | undefined =>
  v !== undefined && v !== '' && !Number.isNaN(Number(v)) ? parseInt(String(v), 10) : undefined;
export const boolOrUndef = (v: unknown): boolean | undefined => (v === 'true' ? true : v === 'false' ? false : undefined);

export const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
