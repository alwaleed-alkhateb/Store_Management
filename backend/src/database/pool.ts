import { Pool, PoolClient, PoolConfig, defaults, types } from 'pg';

// Timestamps are stored as UTC in "timestamp without time zone" columns.
defaults.parseInputDatesAsUTC = true;
types.setTypeParser(1114, (v) => new Date(`${v.replace(' ', 'T')}Z`)); // timestamp
types.setTypeParser(1082, (v) => new Date(`${v}T00:00:00.000Z`)); // date
types.setTypeParser(1700, Number); // numeric (money and quantities) -> number

/** Connection settings from DATABASE_URL (the optional ?schema= part selects the PostgreSQL schema). */
export function poolConfig(url: string): PoolConfig {
  const schema = new URL(url).searchParams.get('schema') || 'public';
  if (!/^\w+$/.test(schema)) throw new Error('Invalid schema name in DATABASE_URL');
  return { connectionString: url, options: `-c timezone=UTC -c search_path=${schema}` };
}

// Columns whose name in the API differs from the plain snake_case -> camelCase rule
const RENAMED: Record<string, string> = { created_by: 'createdById', approved_by: 'approvedById', voided_by: 'voidedById' };
const COLUMN_OF = Object.fromEntries(Object.entries(RENAMED).map(([column, key]) => [key, column]));

export const camel = (column: string) => RENAMED[column] ?? column.replace(/_([a-z])/g, (_, c) => c.toUpperCase());

/** API field name -> column name. Throws on anything that is not a plain identifier, so it is safe inside SQL text. */
export function column(field: string): string {
  const name = COLUMN_OF[field] ?? field.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
  if (!/^[a-z_]+$/.test(name)) throw new Error(`Invalid column name: ${field}`);
  return name;
}

const toCamelRow = (row: Record<string, unknown>) => {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) out[camel(k)] = v;
  return out;
};

/** What services use to run SQL: the pool itself, or one connection inside a transaction. Values always go in `params`. */
export class Db {
  constructor(protected readonly client: Pool | PoolClient) {}

  /** All rows, with camelCase keys. */
  async query<T = any>(sql: string, params: unknown[] = []): Promise<T[]> {
    const res = await this.client.query(sql, params);
    return res.rows.map(toCamelRow) as T[];
  }

  /** The first row, or null. */
  async one<T = any>(sql: string, params: unknown[] = []): Promise<T | null> {
    return (await this.query<T>(sql, params))[0] ?? null;
  }

  /** Runs a statement and returns the number of affected rows. */
  async execute(sql: string, params: unknown[] = []): Promise<number> {
    return (await this.client.query(sql, params)).rowCount ?? 0;
  }

  /** INSERT built from an object: { sellingPrice: 5 } -> column selling_price. `undefined` values use the column default. */
  insert<T = any>(table: string, data: object): Promise<T> {
    const entries = Object.entries(data).filter(([, v]) => v !== undefined);
    const columns = entries.map(([k]) => column(k)).join(', ');
    const marks = entries.map((_, i) => `$${i + 1}`).join(', ');
    return this.one<T>(`INSERT INTO ${table} (${columns}) VALUES (${marks}) RETURNING *`, entries.map(([, v]) => v)) as Promise<T>;
  }

  /** Partial UPDATE of one row (only the given fields). Returns null when the id does not exist. */
  update<T = any>(table: string, id: number, data: object): Promise<T | null> {
    const entries = Object.entries(data).filter(([, v]) => v !== undefined);
    if (!entries.length) return this.one<T>(`SELECT * FROM ${table} WHERE id = $1`, [id]);
    const sets = entries.map(([k], i) => `${column(k)} = $${i + 2}`).join(', ');
    return this.one<T>(`UPDATE ${table} SET ${sets} WHERE id = $1 RETURNING *`, [id, ...entries.map(([, v]) => v)]);
  }
}
