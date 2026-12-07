// Loads related rows for a list with one extra query per relation (table and column names are constants in the code).
import { Db, camel } from './pool';

const unique = (values: unknown[]) => [...new Set(values.filter((v) => v !== null && v !== undefined))];

/** Many-to-one: row[key] = the `table` row whose id is row[foreignKey] (or null). */
export async function attachOne(db: Db, rows: any[], key: string, foreignKey: string, table: string, columns = 'id, name') {
  const ids = unique(rows.map((r) => r[foreignKey]));
  const found = ids.length ? await db.query(`SELECT ${columns} FROM ${table} WHERE id = ANY($1::int[])`, [ids]) : [];
  const byId = new Map(found.map((f) => [f.id, f]));
  for (const r of rows) r[key] = byId.get(r[foreignKey]) ?? null;
  return rows;
}

/** One-to-many: row[key] = the `table` rows whose `foreignColumn` is row.id, oldest first. */
export async function attachMany(db: Db, rows: any[], key: string, table: string, foreignColumn: string) {
  const ids = unique(rows.map((r) => r.id));
  const found = ids.length ? await db.query(`SELECT * FROM ${table} WHERE ${foreignColumn} = ANY($1::int[]) ORDER BY id`, [ids]) : [];
  const parent = camel(foreignColumn);
  for (const r of rows) r[key] = found.filter((f) => f[parent] === r.id);
  return rows;
}
