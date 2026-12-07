import { Injectable } from '@nestjs/common';
import type { Customer, User } from '../database/types';
import { badRequest, conflict, forbidden, notFound } from '../common/errors';
import { paginate } from '../common/list';
import { Query, Where, intOrUndef, orderBy, startOfToday } from '../common/query';
import { DatabaseService } from '../database/database.service';
import { Db } from '../database/pool';
import { NumberingService } from '../shared/numbering.service';
import { SettingsService } from '../shared/settings.service';
import { StockService, r2 } from '../shared/stock.service';
import { loadSales } from './sales.queries';
import { CreateSaleDto } from './sales.schemas';

@Injectable()
export class SalesService {
  constructor(
    private readonly db: DatabaseService,
    private readonly stock: StockService,
    private readonly numbering: NumberingService,
    private readonly settingsService: SettingsService,
  ) {}

  /** One sale with cashier, customer, items (with returned quantities) and payments, or null. */
  private async find(db: Db, id: number) {
    const sale = await db.one('SELECT * FROM sales WHERE id = $1', [id]);
    if (sale) await loadSales(db, [sale]);
    return sale;
  }

  async create(b: CreateSaleDto, user: User) {
    return this.db.transaction(async (tx) => {
      const settings = await this.settingsService.get(tx);

      const ids = [...new Set(b.items.map((i) => i.productId))];
      await this.stock.lockProducts(tx, ids);
      const products = new Map((await tx.query('SELECT * FROM products WHERE id = ANY($1::int[])', [ids])).map((p) => [p.id, p]));
      const included = settings.taxIncludedInPrice;

      // Prices and tax always come from the database, never from the client.
      let subtotal = 0;
      let lineDiscounts = 0;
      let taxTotal = 0;
      const lines = b.items.map((it) => {
        const p = products.get(it.productId);
        if (!p || !p.active) throw badRequest(`Product ${it.productId} is not available`);
        const unitPrice = Number(p.sellingPrice);
        const gross = r2(it.quantity * unitPrice);
        const discount = Math.min(it.discount ?? 0, gross);
        const net = r2(gross - discount);
        const rate = Number(p.taxRate ?? settings.defaultTaxRate);
        const tax = included ? r2(net - net / (1 + rate / 100)) : r2((net * rate) / 100);
        subtotal += gross;
        lineDiscounts += discount;
        taxTotal += tax;
        return {
          productId: p.id,
          productName: p.name,
          quantity: it.quantity,
          unitPrice,
          costPrice: Number(p.costPrice),
          discount,
          taxAmount: tax,
          total: included ? net : r2(net + tax),
        };
      });
      subtotal = r2(subtotal);
      taxTotal = r2(taxTotal);
      const invoiceDiscount = b.discountTotal ?? 0;
      const discountTotal = r2(lineDiscounts + invoiceDiscount);
      const grandTotal = r2(subtotal - discountTotal + (included ? 0 : taxTotal));
      if (grandTotal < 0) throw badRequest('Discount is more than the invoice total');

      if (user.role === 'Cashier' && subtotal > 0 && (discountTotal / subtotal) * 100 > Number(settings.maxDiscountWithoutApproval)) {
        throw forbidden(`Discounts above ${Number(settings.maxDiscountWithoutApproval)}% need a Manager`);
      }

      // Payment
      let customer: Customer | null = null;
      if (b.customerId) {
        customer = await tx.one<Customer>('SELECT * FROM customers WHERE id = $1 FOR UPDATE', [b.customerId]);
        if (!customer) throw badRequest('Customer not found', [{ field: 'customerId', message: 'Not found' }]);
      }
      const amountPaid = r2(b.amountPaid);
      let change = 0;
      let payments: { method: 'cash' | 'card' | 'wallet'; amount: number }[] = [];
      let unpaid = 0;
      const method = b.paymentMethod;
      if (method === 'cash') {
        if (amountPaid < grandTotal) throw badRequest('Amount paid is less than the total', [{ field: 'amountPaid', message: 'Too low' }]);
        change = r2(amountPaid - grandTotal);
        payments = [{ method: 'cash', amount: grandTotal }];
      } else if (method === 'card' || method === 'wallet') {
        if (Math.abs(amountPaid - grandTotal) > 0.005) throw badRequest(`${method} payment must equal the total`, [{ field: 'amountPaid', message: 'Must equal the total' }]);
        payments = [{ method, amount: grandTotal }];
      } else if (method === 'mixed') {
        if (!b.payments?.length) throw badRequest('Add the payment parts', [{ field: 'payments', message: 'Required' }]);
        const sum = r2(b.payments.reduce((s, p) => s + p.amount, 0));
        if (Math.abs(sum - amountPaid) > 0.005) throw badRequest('Payment parts must add up to the amount paid', [{ field: 'payments', message: 'Does not match amount paid' }]);
        if (sum < grandTotal) throw badRequest('Amount paid is less than the total', [{ field: 'amountPaid', message: 'Too low' }]);
        change = r2(sum - grandTotal);
        const cash = b.payments.filter((p) => p.method === 'cash').reduce((s, p) => s + p.amount, 0);
        if (change > cash + 0.005) throw badRequest('Change can only be given from the cash part');
        // Change is taken back out of the cash part(s)
        let toRemove = change;
        payments = b.payments
          .map((p) => {
            if (p.method === 'cash' && toRemove > 0) {
              const cut = Math.min(p.amount, toRemove);
              toRemove = r2(toRemove - cut);
              return { method: p.method, amount: r2(p.amount - cut) };
            }
            return { method: p.method, amount: p.amount };
          })
          .filter((p) => p.amount > 0);
      } else {
        // credit: the unpaid part stays on the customer's account
        if (!customer) throw badRequest('Choose a customer for a credit sale', [{ field: 'customerId', message: 'Required' }]);
        if (amountPaid > grandTotal) throw badRequest('Amount paid is more than the total', [{ field: 'amountPaid', message: 'Too high' }]);
        unpaid = r2(grandTotal - amountPaid);
        payments = amountPaid > 0 ? [{ method: 'cash', amount: amountPaid }] : [];
      }

      const invoiceNumber = await this.numbering.next(tx, 'invoice');
      const created = (await tx.one<{ id: number }>(
        `INSERT INTO sales (invoice_number, cashier_id, customer_id, subtotal, discount_total, tax_total, grand_total, payment_method, amount_paid, change, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
        [invoiceNumber, user.id, customer?.id ?? null, subtotal, discountTotal, taxTotal, grandTotal, method, amountPaid, change, b.notes ?? null],
      ))!;
      for (const l of lines) {
        await tx.execute(
          `INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_price, cost_price, discount, tax_amount, total)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [created.id, l.productId, l.productName, l.quantity, l.unitPrice, l.costPrice, l.discount, l.taxAmount, l.total],
        );
      }
      for (const p of payments) {
        await tx.execute('INSERT INTO sale_payments (sale_id, method, amount) VALUES ($1, $2, $3)', [created.id, p.method, p.amount]);
      }

      for (const l of lines) {
        await this.stock.moveStock(tx, {
          productId: l.productId,
          type: 'sale',
          delta: -l.quantity,
          referenceType: 'sale',
          referenceId: created.id,
          reason: invoiceNumber,
          userId: user.id,
        });
      }

      if (customer) {
        const points = Math.floor(grandTotal * Number(settings.loyaltyPointsRate));
        await tx.execute(
          'UPDATE customers SET total_purchases = total_purchases + $1, loyalty_points = loyalty_points + $2, balance = balance + $3 WHERE id = $4',
          [grandTotal, points, unpaid, customer.id],
        );
      }

      return this.find(tx, created.id);
    });
  }

  async list(query: Query, user: User) {
    const where = new Where().search(query.search, ['invoiceNumber']);
    const cashierId = user.role === 'Cashier' ? user.id : intOrUndef(query.cashierId);
    if (cashierId) where.add('cashier_id = ?', cashierId);
    const customerId = intOrUndef(query.customerId);
    if (customerId) where.add('customer_id = ?', customerId);
    if (query.paymentMethod) where.add('payment_method = ?', String(query.paymentMethod));
    if (query.status) where.add('status = ?', String(query.status));
    where.dateRange(query);
    const order = orderBy(query, ['id', 'createdAt', 'grandTotal', 'invoiceNumber']);
    return paginate(this.db, 'sales', where, order, query, (rows) => loadSales(this.db, rows));
  }

  /** All sales of one customer (used by GET /customers/:id/sales). */
  async listForCustomer(customerId: number, query: Query) {
    const where = new Where().add('customer_id = ?', customerId);
    return paginate(this.db, 'sales', where, orderBy(query, ['id', 'createdAt', 'grandTotal']), query, (rows) => loadSales(this.db, rows));
  }

  async get(id: number, user: User) {
    const sale = await this.find(this.db, id);
    if (!sale || (user.role === 'Cashier' && sale.cashierId !== user.id)) throw notFound();
    return sale;
  }

  async void(saleId: number, reason: string, user: User) {
    return this.db.transaction(async (tx) => {
      // FOR UPDATE: a second request for the same sale waits here and then sees the new status
      const sale = await tx.one('SELECT * FROM sales WHERE id = $1 FOR UPDATE', [saleId]);
      if (!sale) throw notFound();
      const items = await tx.query('SELECT * FROM sale_items WHERE sale_id = $1 ORDER BY id', [saleId]);
      if (sale.status !== 'completed') throw conflict(sale.status === 'voided' ? 'Already voided' : 'A sale with returns cannot be voided');
      const { n: pending } = (await tx.one("SELECT COUNT(*)::int AS n FROM sales_returns WHERE sale_id = $1 AND status IN ('pending', 'approved')", [saleId]))!;
      if (pending) throw conflict('This sale has return requests');
      if (user.role === 'Manager' && sale.createdAt < startOfToday()) throw forbidden('Managers can only void sales made today');
      const settings = await this.settingsService.get(tx);

      await this.stock.lockProducts(tx, items.map((i) => i.productId));
      for (const it of items) {
        await this.stock.moveStock(tx, {
          productId: it.productId,
          type: 'sale_return',
          delta: Number(it.quantity),
          referenceType: 'sale',
          referenceId: saleId,
          reason: `Void ${sale.invoiceNumber}`,
          userId: user.id,
        });
      }
      if (sale.customerId) {
        const unpaid = sale.paymentMethod === 'credit' ? r2(Number(sale.grandTotal) - Number(sale.amountPaid)) : 0;
        const points = Math.floor(Number(sale.grandTotal) * Number(settings.loyaltyPointsRate));
        await tx.execute(
          `UPDATE customers SET total_purchases = GREATEST(0, total_purchases - $1), loyalty_points = GREATEST(0, loyalty_points - $2), balance = balance - $3
           WHERE id = $4`,
          [sale.grandTotal, points, unpaid, sale.customerId],
        );
      }
      await tx.execute("UPDATE sales SET status = 'voided', voided_by = $1, void_reason = $2 WHERE id = $3", [user.id, reason, saleId]);
      return this.find(tx, saleId);
    });
  }
}
