import { Db } from '../database/pool';
import { attachMany, attachOne } from '../database/relations';

/** Adds cashier, customer, items (each with returnedQuantity = approved + pending returns) and payments. */
export async function loadSales(db: Db, sales: any[]) {
  await attachOne(db, sales, 'cashier', 'cashierId', 'users');
  await attachOne(db, sales, 'customer', 'customerId', 'customers', 'id, name, phone');
  await attachMany(db, sales, 'items', 'sale_items', 'sale_id');
  await attachMany(db, sales, 'payments', 'sale_payments', 'sale_id');

  const items = sales.flatMap((s) => s.items);
  const sums = items.length
    ? await db.query(
        `SELECT ri.sale_item_id, SUM(ri.quantity) AS quantity
         FROM sales_return_items ri JOIN sales_returns r ON r.id = ri.sales_return_id
         WHERE ri.sale_item_id = ANY($1::int[]) AND r.status IN ('approved', 'pending')
         GROUP BY ri.sale_item_id`,
        [items.map((i) => i.id)],
      )
    : [];
  const returned = new Map(sums.map((s) => [s.saleItemId, s.quantity]));
  for (const i of items) i.returnedQuantity = returned.get(i.id) || 0;
}
