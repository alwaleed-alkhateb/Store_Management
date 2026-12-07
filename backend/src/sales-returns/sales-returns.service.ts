import { Injectable } from '@nestjs/common';
import type { User } from '../database/types';
import { badRequest, conflict, notFound } from '../common/errors';
import { paginate } from '../common/list';
import { Query, Where, intOrUndef, orderBy } from '../common/query';
import { DatabaseService } from '../database/database.service';
import { Db } from '../database/pool';
import { attachMany, attachOne } from '../database/relations';
import { NotifyService } from '../shared/notify.service';
import { NumberingService } from '../shared/numbering.service';
import { StockService, r2, r3 } from '../shared/stock.service';
import { CreateReturnDto } from './sales-returns.schemas';

/** Adds the sale, who created the return and its items. */
async function loadReturns(db: Db, rows: any[]) {
  await attachOne(db, rows, 'sale', 'saleId', 'sales', 'id, invoice_number');
  await attachOne(db, rows, 'createdBy', 'createdById', 'users');
  await attachMany(db, rows, 'items', 'sales_return_items', 'sales_return_id');
}

/** Returned quantity per sale item of one sale, counting returns in the given statuses. */
async function returnedBySaleItem(db: Db, saleId: number, statuses: string[]) {
  const rows = await db.query(
    `SELECT ri.sale_item_id, SUM(ri.quantity) AS quantity
     FROM sales_return_items ri
     JOIN sales_returns r ON r.id = ri.sales_return_id
     JOIN sale_items si ON si.id = ri.sale_item_id
     WHERE si.sale_id = $1 AND r.status = ANY($2::"ReturnStatus"[])
     GROUP BY ri.sale_item_id`,
    [saleId, statuses],
  );
  return new Map<number, number>(rows.map((r) => [r.saleItemId, r.quantity]));
}

@Injectable()
export class SalesReturnsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly stock: StockService,
    private readonly numbering: NumberingService,
    private readonly notify: NotifyService,
  ) {}

  private async find(db: Db, id: number) {
    const row = await db.one('SELECT * FROM sales_returns WHERE id = $1', [id]);
    if (row) await loadReturns(db, [row]);
    return row;
  }

  create(b: CreateReturnDto, user: User) {
    return this.db.transaction(
      async (tx) => {
        // FOR UPDATE: two return requests for the same sale cannot both use the same remaining quantity
        const sale = await tx.one('SELECT * FROM sales WHERE id = $1 FOR UPDATE', [b.saleId]);
        if (!sale) throw badRequest('Sale not found', [{ field: 'saleId', message: 'Not found' }]);
        if (!['completed', 'partially_returned'].includes(sale.status)) throw conflict('This sale cannot be returned');
        if (b.refundMethod === 'store_credit' && !sale.customerId) throw badRequest('Store credit needs a customer on the sale');

        sale.items = await tx.query('SELECT * FROM sale_items WHERE sale_id = $1 ORDER BY id', [sale.id]);
        const used = await returnedBySaleItem(tx, sale.id, ['approved', 'pending']);

        // Refund per unit = what the customer really paid for it (line total, scaled by the invoice-level discount).
        const lineSum = sale.items.reduce((s, i) => s + Number(i.total), 0);
        const factor = lineSum > 0 ? Number(sale.grandTotal) / lineSum : 1;

        let refundAmount = 0;
        const items = b.items.map((line) => {
          const si = sale.items.find((i) => i.id === line.saleItemId);
          if (!si) throw badRequest(`Item ${line.saleItemId} is not part of this sale`);
          const left = r3(Number(si.quantity) - (used.get(si.id) || 0));
          if (line.quantity > left) throw conflict(`"${si.productName}": only ${left} can still be returned`);
          used.set(si.id, (used.get(si.id) || 0) + line.quantity);
          const unit = r2((Number(si.total) / Number(si.quantity)) * factor);
          refundAmount += unit * line.quantity;
          return {
            saleItemId: si.id,
            productId: si.productId,
            productName: si.productName,
            quantity: line.quantity,
            unitPrice: unit,
            reason: line.reason ?? null,
            restock: line.restock ?? true,
          };
        });

        const returnNumber = await this.numbering.next(tx, 'return');
        const row = (await tx.one<{ id: number }>(
          `INSERT INTO sales_returns (return_number, sale_id, customer_id, refund_amount, refund_method, created_by)
           VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
          [returnNumber, sale.id, sale.customerId, r2(refundAmount), b.refundMethod, user.id],
        ))!;
        for (const it of items) {
          await tx.execute(
            `INSERT INTO sales_return_items (sales_return_id, sale_item_id, product_id, product_name, quantity, unit_price, reason, restock)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [row.id, it.saleItemId, it.productId, it.productName, it.quantity, it.unitPrice, it.reason, it.restock],
          );
        }
        await this.notify.notifyRoles(tx, ['Admin', 'Manager'], {
          type: 'return_request',
          message: `New return request ${returnNumber} for ${sale.invoiceNumber}`,
          link: '/sales-returns',
        });
        return this.find(tx, row.id);
      },
    );
  }

  async list(query: Query, user: User) {
    const where = new Where().search(query.search, ['returnNumber']);
    if (user.role === 'Cashier') where.add('created_by = ?', user.id);
    if (query.status) where.add('status = ?', String(query.status));
    const saleId = intOrUndef(query.saleId);
    if (saleId) where.add('sale_id = ?', saleId);
    where.dateRange(query);
    const order = orderBy(query, ['id', 'createdAt', 'refundAmount']);
    return paginate(this.db, 'sales_returns', where, order, query, (rows) => loadReturns(this.db, rows));
  }

  async get(id: number, user: User) {
    const row = await this.find(this.db, id);
    if (!row || (user.role === 'Cashier' && row.createdById !== user.id)) throw notFound();
    return row;
  }

  approve(retId: number, user: User) {
    return this.db.transaction(
      async (tx) => {
        const ret = await tx.one('SELECT * FROM sales_returns WHERE id = $1 FOR UPDATE', [retId]);
        if (!ret) throw notFound();
        ret.items = await tx.query('SELECT * FROM sales_return_items WHERE sales_return_id = $1 ORDER BY id', [retId]);
        if (ret.status !== 'pending') throw conflict('This return was already handled');

        await this.stock.lockProducts(tx, ret.items.filter((i) => i.restock).map((i) => i.productId));
        for (const it of ret.items) {
          if (it.restock) {
            await this.stock.moveStock(tx, {
              productId: it.productId,
              type: 'sale_return',
              delta: Number(it.quantity),
              referenceType: 'sales_return',
              referenceId: retId,
              reason: ret.returnNumber,
              userId: user.id,
            });
          }
        }
        if (ret.customerId) {
          // balance = what the customer owes the store; store credit makes it more negative
          await tx.execute(
            'UPDATE customers SET total_purchases = GREATEST(0, total_purchases - $1), balance = balance - $2 WHERE id = $3',
            [ret.refundAmount, ret.refundMethod === 'store_credit' ? ret.refundAmount : 0, ret.customerId],
          );
        }

        await tx.execute("UPDATE sales_returns SET status = 'approved', approved_by = $1 WHERE id = $2", [user.id, retId]);

        // The sale becomes "returned" once every item has been fully returned, otherwise "partially_returned"
        await tx.query('SELECT id FROM sales WHERE id = $1 FOR UPDATE', [ret.saleId]);
        const sold = await tx.query('SELECT * FROM sale_items WHERE sale_id = $1', [ret.saleId]);
        const back = await returnedBySaleItem(tx, ret.saleId, ['approved']);
        const all = sold.every((i) => (back.get(i.id) || 0) >= i.quantity);
        await tx.execute('UPDATE sales SET status = $1 WHERE id = $2', [all ? 'returned' : 'partially_returned', ret.saleId]);
        return this.find(tx, retId);
      },
    );
  }

  async reject(retId: number, user: User) {
    // The status check is part of the UPDATE, so an approval running at the same moment cannot be overwritten
    const changed = await this.db.execute("UPDATE sales_returns SET status = 'rejected', approved_by = $1 WHERE id = $2 AND status = 'pending'", [user.id, retId]);
    const row = await this.find(this.db, retId);
    if (!row) throw notFound();
    if (!changed) throw conflict('This return was already handled');
    return row;
  }
}
