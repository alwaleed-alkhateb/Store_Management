import { Db } from '../database/pool';
import { Paginated } from './paginated';
import { Query, Where, meta, pageParams } from './query';

/** One page of `SELECT * FROM table` plus the total count. `table` and `order` come from the code, never from the request. */
export async function paginate(db: Db, table: string, where: Where, order: string, query: Query, load?: (rows: any[]) => unknown) {
  const { page, limit, skip, take } = pageParams(query);
  const n = where.params.length;
  const [rows, count] = await Promise.all([
    db.query(`SELECT * FROM ${table} ${where} ORDER BY ${order} LIMIT $${n + 1} OFFSET $${n + 2}`, [...where.params, take, skip]),
    db.one(`SELECT COUNT(*)::int AS total FROM ${table} ${where}`, where.params),
  ]);
  await load?.(rows);
  return new Paginated(rows, meta(page, limit, count.total));
}
