import { Injectable } from '@nestjs/common';
import type { User } from '../database/types';
import { badRequest, conflict, notFound } from '../common/errors';
import { paginate } from '../common/list';
import { Query, Where, intOrUndef, orderBy } from '../common/query';
import { parse } from '../common/zod-validation.pipe';
import { DatabaseService } from '../database/database.service';
import { Db } from '../database/pool';
import { NotifyService } from '../shared/notify.service';
import { NumberingService } from '../shared/numbering.service';
import { StockService, r2, r3 } from '../shared/stock.service';
import { loadPurchaseOrders } from './purchase-orders.queries';
import { PaymentDto, PurchaseOrderDto, ReceiveDto, ReturnDto, purchaseOrderSchema } from './purchase-orders.schemas';

type Item = PurchaseOrderDto['items'][number];

const payStatus = (paid: number, total: number) => (paid <= 0 ? 'unpaid' : paid >= total ? 'paid' : 'partial');

function totals(items: Item[], taxAmount = 0, shippingCost = 0) {
  const subtotal = r2(items.reduce((s, i) => s + i.quantity * i.unitCost, 0));
  return { subtotal, taxAmount, shippingCost, totalAmount: r2(subtotal + taxAmount + shippingCost) };
}

async function insertItems(tx: Db, poId: number, items: Item[]) {
  for (const i of items) {
    await tx.execute(
      'INSERT INTO purchase_order_items (purchase_order_id, product_id, quantity, unit_cost, expiry_date) VALUES ($1, $2, $3, $4, $5)',
      [poId, i.productId, i.quantity, i.unitCost, i.expiryDate ?? null],
    );
  }
}

@Injectable()
export class PurchaseOrdersService {
  constructor(
    private readonly db: DatabaseService,
    private readonly stock: StockService,
    private readonly numbering: NumberingService,
    private readonly notify: NotifyService,
  ) {}

  private async load(db: Db, poId: number) {
    const po = await db.one('SELECT * FROM purchase_orders WHERE id = $1', [poId]);
    if (po) await loadPurchaseOrders(db, [po]);
    return po;
  }

  /** Locks the purchase order for the rest of the transaction, then loads it. */
  private async lock(tx: Db, poId: number) {
    await tx.query('SELECT id FROM purchase_orders WHERE id = $1 FOR UPDATE', [poId]);
    const po = await this.load(tx, poId);
    if (!po) throw notFound('Purchase order not found');
    return po;
  }

  async mustFind(poId: number) {
    const po = await this.load(this.db, poId);
    if (!po) throw notFound('Purchase order not found');
    return po;
  }

  async list(query: Query) {
    const where = new Where().search(query.search, ['poNumber']);
    const supplierId = intOrUndef(query.supplierId);
    if (supplierId) where.add('supplier_id = ?', supplierId);
    if (query.status) where.add('status = ?', String(query.status));
    if (query.paymentStatus) where.add('payment_status = ?', String(query.paymentStatus));
    where.dateRange(query);
    const order = orderBy(query, ['id', 'createdAt', 'totalAmount', 'poNumber']);
    return paginate(this.db, 'purchase_orders', where, order, query, (rows) => loadPurchaseOrders(this.db, rows));
  }

  async create(b: PurchaseOrderDto, user: User) {
    const t = totals(b.items, b.taxAmount, b.shippingCost);
    return this.db.transaction(async (tx) => {
      const supplier = await tx.one('SELECT id FROM suppliers WHERE id = $1', [b.supplierId]);
      if (!supplier) throw badRequest('Supplier not found', [{ field: 'supplierId', message: 'Not found' }]);
      const created = await tx.insert<{ id: number }>('purchase_orders', {
        poNumber: await this.numbering.next(tx, 'po'),
        supplierId: b.supplierId,
        ...t,
        status: b.status ?? 'draft',
        expectedDate: b.expectedDate ?? null,
        notes: b.notes ?? null,
        createdById: user.id,
      });
      await insertItems(tx, created.id, b.items);
      return this.load(tx, created.id);
    });
  }

  async update(poId: number, rawBody: unknown) {
    const existing = await this.mustFind(poId);
    if (existing.status !== 'draft') throw conflict('Only draft purchase orders can be edited');
    const b = parse(purchaseOrderSchema, rawBody);
    const t = totals(b.items, b.taxAmount ?? 0, b.shippingCost ?? 0);
    return this.db.transaction(async (tx) => {
      const po = await this.lock(tx, poId);
      if (po.status !== 'draft') throw conflict('Only draft purchase orders can be edited');
      await tx.execute('DELETE FROM purchase_order_items WHERE purchase_order_id = $1', [poId]);
      await tx.update('purchase_orders', poId, {
        supplierId: b.supplierId,
        ...t,
        status: b.status ?? 'draft',
        expectedDate: b.expectedDate ?? null,
        notes: b.notes ?? null,
      });
      await insertItems(tx, poId, b.items);
      return this.load(tx, poId);
    });
  }

  async order(poId: number) {
    const po = await this.mustFind(poId);
    if (po.status !== 'draft') throw conflict('Only draft purchase orders can be sent');
    await this.db.execute("UPDATE purchase_orders SET status = 'ordered' WHERE id = $1 AND status = 'draft'", [po.id]);
    return this.mustFind(po.id);
  }

  async cancel(poId: number) {
    const po = await this.mustFind(poId);
    if (!['draft', 'ordered'].includes(po.status)) throw conflict('Only draft or ordered purchase orders (nothing received yet) can be cancelled');
    await this.db.execute("UPDATE purchase_orders SET status = 'cancelled' WHERE id = $1 AND status IN ('draft', 'ordered')", [po.id]);
    return this.mustFind(po.id);
  }

  async receive(poId: number, b: ReceiveDto, user: User) {
    return this.db.transaction(
      async (tx) => {
        const po = await this.lock(tx, poId);
        if (!['ordered', 'partially_received'].includes(po.status)) throw conflict('Only ordered purchase orders can receive goods');
        await this.stock.lockProducts(tx, po.items.map((i) => i.productId));
        let receivedValue = 0;
        for (const line of b.items) {
          const it = po.items.find((i) => i.id === line.itemId);
          if (!it) throw badRequest(`Item ${line.itemId} is not part of this purchase order`);
          const remaining = r3(Number(it.quantity) - Number(it.receivedQuantity));
          if (line.quantity > remaining) throw conflict(`"${it.product.name}": only ${remaining} left to receive`);
          await this.stock.moveStock(tx, {
            productId: it.productId,
            type: 'purchase',
            delta: line.quantity,
            referenceType: 'purchase_order',
            referenceId: poId,
            reason: po.poNumber,
            userId: user.id,
          });
          it.receivedQuantity = r3(Number(it.receivedQuantity) + line.quantity);
          await tx.execute('UPDATE purchase_order_items SET received_quantity = $1 WHERE id = $2', [it.receivedQuantity, it.id]);
          receivedValue += line.quantity * Number(it.unitCost);
        }
        const fresh = (await this.load(tx, poId))!;
        const done = fresh.items.every((i) => Number(i.receivedQuantity) >= Number(i.quantity));
        await tx.execute('UPDATE purchase_orders SET status = $1, received_at = $2 WHERE id = $3', [done ? 'received' : 'partially_received', done ? new Date() : null, poId]);
        // The store now owes the supplier for what it received.
        await tx.execute('UPDATE suppliers SET balance = balance + $1 WHERE id = $2', [r2(receivedValue), po.supplierId]);
        await this.notify.notifyRoles(tx, ['Admin', 'Manager'], {
          type: 'purchase_order',
          message: `${po.poNumber} ${done ? 'fully received' : 'partially received'}`,
          link: '/purchase-orders',
        });
        return this.load(tx, poId);
      },
    );
  }

  async pay(poId: number, { amount }: PaymentDto) {
    return this.db.transaction(
      async (tx) => {
        const po = await this.lock(tx, poId);
        if (po.status === 'cancelled' || po.status === 'draft') throw conflict('Cannot pay a draft or cancelled purchase order');
        const total = Number(po.totalAmount);
        const paid = Number(po.paidAmount);
        if (r2(paid + amount) > total) throw conflict(`Payment is more than the amount due (${r2(total - paid)})`);
        const newPaid = r2(paid + amount);
        await tx.execute('UPDATE purchase_orders SET paid_amount = $1, payment_status = $2 WHERE id = $3', [newPaid, payStatus(newPaid, total), poId]);
        await tx.execute('UPDATE suppliers SET balance = balance - $1 WHERE id = $2', [amount, po.supplierId]);
        return this.load(tx, poId);
      },
    );
  }

  async returnGoods(poId: number, b: ReturnDto, user: User) {
    return this.db.transaction(
      async (tx) => {
        const po = await this.lock(tx, poId);
        if (!['partially_received', 'received'].includes(po.status)) throw conflict('Nothing was received on this purchase order');
        await this.stock.lockProducts(tx, po.items.map((i) => i.productId));
        let value = 0;
        for (const line of b.items) {
          const it = po.items.find((i) => i.id === line.itemId);
          if (!it) throw badRequest(`Item ${line.itemId} is not part of this purchase order`);
          if (line.quantity > Number(it.receivedQuantity)) throw conflict(`"${it.product.name}": only ${Number(it.receivedQuantity)} were received`);
          await this.stock.moveStock(tx, {
            productId: it.productId,
            type: 'purchase_return',
            delta: -line.quantity,
            referenceType: 'purchase_order',
            referenceId: poId,
            reason: b.reason || `Returned to supplier (${po.poNumber})`,
            userId: user.id,
          });
          it.receivedQuantity = r3(Number(it.receivedQuantity) - line.quantity);
          await tx.execute('UPDATE purchase_order_items SET received_quantity = $1 WHERE id = $2', [it.receivedQuantity, it.id]);
          value += line.quantity * Number(it.unitCost);
        }
        await tx.execute('UPDATE suppliers SET balance = balance - $1 WHERE id = $2', [r2(value), po.supplierId]);
        const fresh = (await this.load(tx, poId))!;
        const allBack = fresh.items.every((i) => Number(i.receivedQuantity) === 0);
        const full = fresh.items.every((i) => Number(i.receivedQuantity) >= Number(i.quantity));
        await tx.execute('UPDATE purchase_orders SET status = $1 WHERE id = $2', [allBack ? 'ordered' : full ? 'received' : 'partially_received', poId]);
        return this.load(tx, poId);
      },
    );
  }
}
