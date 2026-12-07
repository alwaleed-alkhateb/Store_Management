import { Db } from '../database/pool';
import { attachMany, attachOne } from '../database/relations';

/** What every purchase order response includes (also used for a supplier's purchase history). */
export async function loadPurchaseOrders(db: Db, orders: any[]) {
  await attachOne(db, orders, 'supplier', 'supplierId', 'suppliers');
  await attachOne(db, orders, 'createdBy', 'createdById', 'users');
  await attachMany(db, orders, 'items', 'purchase_order_items', 'purchase_order_id');
  await attachOne(db, orders.flatMap((o) => o.items), 'product', 'productId', 'products', 'id, name, sku');
}
