import { Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import type { Response } from 'express';
import { badRequest } from '../common/errors';
import { intOrUndef, Query, rangeDates, Where } from '../common/query';
import { DatabaseService } from '../database/database.service';
import { attachOne } from '../database/relations';
import { r2 } from '../shared/stock.service';
import { AnalyticsService, bucketKey, dayKey } from './analytics.service';

interface Column {
  key: string;
  label: string;
  type?: 'money' | 'number' | 'date';
}
interface SummaryLine {
  label: string;
  value: number;
  type?: 'money' | 'number';
}
export interface Report {
  title: string;
  summary: SummaryLine[];
  columns: Column[];
  rows: Record<string, any>[];
}

const money = (key: string, label: string): Column => ({ key, label, type: 'money' });
const number = (key: string, label: string): Column => ({ key, label, type: 'number' });
const text = (key: string, label: string): Column => ({ key, label });
const date = (key: string, label: string): Column => ({ key, label, type: 'date' });
const sum = (rows: Record<string, any>[], k: string) => r2(rows.reduce((s, r) => s + Number(r[k] || 0), 0));

// Summary values that are money (everything else is a plain count)
const MONEY_LABELS = new Set([
  'Total sales', 'Average invoice', 'Discounts given', 'Revenue (no tax)', 'Cost of goods sold', 'Returns', 'Expenses',
  'Net profit', 'Stock value (cost)', 'Stock value (selling)', 'Total purchases', 'Paid', 'Unpaid on these orders',
  'Owed to all suppliers now', 'Total expenses', 'Net cash difference',
]);


@Injectable()
export class ReportsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly analytics: AnalyticsService,
  ) {}

  private readonly builders: Record<string, (q: Query) => Promise<Report>> = {
    sales: (q) => this.sales(q),
    profit: (q) => this.profit(q),
    inventory: () => this.inventory(),
    purchases: (q) => this.purchases(q),
    expenses: (q) => this.expenses(q),
  };

  /** Builds one report by name and marks which summary values are money. */
  async build(name: string, q: Query): Promise<Report> {
    const fn = Object.prototype.hasOwnProperty.call(this.builders, name) ? this.builders[name] : undefined;
    if (!fn) throw badRequest(`Unknown report. Use one of: ${Object.keys(this.builders).join(', ')}`);
    const report = await fn(q);
    report.summary = report.summary.map((s) => ({
      ...s,
      type: MONEY_LABELS.has(s.label) || s.label.startsWith('•') ? 'money' : 'number',
    }));
    return report;
  }

  async writeExcel(res: Response, report: Report) {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(report.title.slice(0, 30));
    ws.addRow([report.title]).font = { bold: true, size: 14 };
    ws.addRow([]);
    for (const s of report.summary) ws.addRow([s.label, s.value]).getCell(1).font = { bold: true };
    ws.addRow([]);
    const header = ws.addRow(report.columns.map((c) => c.label));
    header.font = { bold: true };
    for (const r of report.rows) ws.addRow(report.columns.map((c) => r[c.key]));
    ws.columns.forEach((c) => (c.width = 18));
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${report.title.toLowerCase().replace(/\s+/g, '-')}.xlsx"`);
    await wb.xlsx.write(res);
    res.end();
  }

  // ---- the six reports ----

  private async sales(q: Query): Promise<Report> {
    const { from, to } = rangeDates(q);
    const groupBy = ['day', 'week', 'month'].includes(q.groupBy) ? q.groupBy : 'day';
    const where = new Where().add("status <> 'voided'").add('created_at BETWEEN ? AND ?', from, to);
    const cashierId = intOrUndef(q.cashierId);
    const customerId = intOrUndef(q.customerId);
    if (cashierId) where.add('cashier_id = ?', cashierId);
    if (customerId) where.add('customer_id = ?', customerId);
    if (['cash', 'card', 'wallet', 'mixed', 'credit'].includes(q.paymentMethod)) where.add('payment_method = ?', q.paymentMethod);
    const sales = await this.db.query(`SELECT created_at, subtotal, discount_total, tax_total, grand_total FROM sales ${where}`, where.params);
    const map = new Map<string, { period: string; invoices: number; subtotal: number; discount: number; tax: number; total: number }>();
    for (const s of sales) {
      const k = bucketKey(s.createdAt, groupBy);
      const r = map.get(k) || { period: k, invoices: 0, subtotal: 0, discount: 0, tax: 0, total: 0 };
      r.invoices += 1;
      r.subtotal += Number(s.subtotal);
      r.discount += Number(s.discountTotal);
      r.tax += Number(s.taxTotal);
      r.total += Number(s.grandTotal);
      map.set(k, r);
    }
    const rows = [...map.values()]
      .sort((a, b) => a.period.localeCompare(b.period))
      .map((r) => ({ ...r, subtotal: r2(r.subtotal), discount: r2(r.discount), tax: r2(r.tax), total: r2(r.total) }));
    const total = sum(rows, 'total');
    const invoices = sum(rows, 'invoices');
    return {
      title: 'Sales report',
      summary: [
        { label: 'Total sales', value: total },
        { label: 'Invoices', value: invoices },
        { label: 'Average invoice', value: invoices ? r2(total / invoices) : 0 },
        { label: 'Discounts given', value: sum(rows, 'discount') },
      ],
      columns: [
        text('period', groupBy === 'day' ? 'Day' : groupBy === 'week' ? 'Week starting' : 'Month'),
        number('invoices', 'Invoices'),
        money('subtotal', 'Subtotal'),
        money('discount', 'Discounts'),
        money('tax', 'Tax'),
        money('total', 'Total'),
      ],
      rows,
    };
  }

  private async profit(q: Query): Promise<Report> {
    const { from, to } = rangeDates(q);
    const rows = (await this.analytics.profitByDay(from, to)).map((d) => ({
      date: d.date, invoices: d.invoices, sales: d.sales, revenue: d.revenue, cogs: d.cogs,
      returns: d.returns, expenses: d.expenses, grossProfit: d.grossProfit, netProfit: d.netProfit,
    }));
    return {
      title: 'Profit report',
      summary: [
        { label: 'Revenue (no tax)', value: sum(rows, 'revenue') },
        { label: 'Cost of goods sold', value: sum(rows, 'cogs') },
        { label: 'Returns', value: sum(rows, 'returns') },
        { label: 'Expenses', value: sum(rows, 'expenses') },
        { label: 'Net profit', value: sum(rows, 'netProfit') },
      ],
      columns: [
        date('date', 'Day'), number('invoices', 'Invoices'), money('sales', 'Sales'), money('revenue', 'Revenue'),
        money('cogs', 'Cost of goods'), money('returns', 'Returns'), money('grossProfit', 'Gross profit'),
        money('expenses', 'Expenses'), money('netProfit', 'Net profit'),
      ],
      rows,
    };
  }

  private async inventory(): Promise<Report> {
    const since = new Date(Date.now() - 30 * 864e5);
    const [products, soldRecently, expiries] = await Promise.all([
      this.db.query('SELECT * FROM products WHERE active ORDER BY name'),
      this.db.query(
        "SELECT DISTINCT si.product_id FROM sale_items si JOIN sales s ON s.id = si.sale_id WHERE s.status <> 'voided' AND s.created_at >= $1",
        [since],
      ),
      this.db.query('SELECT product_id, MIN(expiry_date) AS expiry FROM purchase_order_items WHERE expiry_date IS NOT NULL AND received_quantity > 0 GROUP BY product_id'),
    ]);
    await attachOne(this.db, products, 'category', 'categoryId', 'categories');
    const sold = new Set(soldRecently.map((s) => s.productId));
    const expiry = new Map(expiries.map((e) => [e.productId, e.expiry as Date]));
    const soon = new Date(Date.now() + 30 * 864e5);
    const rows = products.map((p) => {
      const qty = Number(p.quantity);
      const exp = p.hasExpiry ? expiry.get(p.id) : null;
      return {
        name: p.name,
        sku: p.sku,
        category: p.category.name,
        quantity: qty,
        reorderLevel: p.reorderLevel,
        costValue: r2(qty * Number(p.costPrice)),
        sellingValue: r2(qty * Number(p.sellingPrice)),
        status:
          qty <= 0 ? 'Out of stock'
          : qty <= p.reorderLevel ? 'Low stock'
          : exp && exp < soon ? 'Expiring soon'
          : !sold.has(p.id) && qty > 0 ? 'Slow moving'
          : 'OK',
        nextExpiry: exp ? dayKey(exp) : '',
      };
    });
    return {
      title: 'Inventory report',
      summary: [
        { label: 'Products', value: rows.length },
        { label: 'Stock value (cost)', value: sum(rows, 'costValue') },
        { label: 'Stock value (selling)', value: sum(rows, 'sellingValue') },
        { label: 'Low stock', value: rows.filter((r) => r.status === 'Low stock').length },
        { label: 'Out of stock', value: rows.filter((r) => r.status === 'Out of stock').length },
        { label: 'Slow moving (no sale in 30 days)', value: rows.filter((r) => r.status === 'Slow moving').length },
      ],
      columns: [
        text('name', 'Product'), text('sku', 'SKU'), text('category', 'Category'), number('quantity', 'Quantity'),
        number('reorderLevel', 'Reorder level'), money('costValue', 'Value (cost)'), money('sellingValue', 'Value (selling)'),
        text('status', 'Status'), text('nextExpiry', 'Next expiry'),
      ],
      rows,
    };
  }

  private async purchases(q: Query): Promise<Report> {
    const { from, to } = rangeDates(q);
    const where = new Where().add("status <> 'cancelled'").add('created_at BETWEEN ? AND ?', from, to);
    const supplierId = intOrUndef(q.supplierId);
    if (supplierId) where.add('supplier_id = ?', supplierId);
    const [pos, owed] = await Promise.all([
      this.db.query(`SELECT * FROM purchase_orders ${where} ORDER BY created_at`, where.params),
      this.db.one<{ total: number }>('SELECT COALESCE(SUM(balance), 0) AS total FROM suppliers'),
    ]);
    await attachOne(this.db, pos, 'supplier', 'supplierId', 'suppliers');
    const rows = pos.map((p) => ({
      poNumber: p.poNumber,
      date: dayKey(p.createdAt),
      supplier: p.supplier.name,
      status: p.status,
      total: Number(p.totalAmount),
      paid: Number(p.paidAmount),
      due: r2(Number(p.totalAmount) - Number(p.paidAmount)),
    }));
    return {
      title: 'Purchases report',
      summary: [
        { label: 'Purchase orders', value: rows.length },
        { label: 'Total purchases', value: sum(rows, 'total') },
        { label: 'Paid', value: sum(rows, 'paid') },
        { label: 'Unpaid on these orders', value: sum(rows, 'due') },
        { label: 'Owed to all suppliers now', value: r2(owed!.total) },
      ],
      columns: [
        text('poNumber', 'PO'), date('date', 'Date'), text('supplier', 'Supplier'), text('status', 'Status'),
        money('total', 'Total'), money('paid', 'Paid'), money('due', 'Due'),
      ],
      rows,
    };
  }

  private async expenses(q: Query): Promise<Report> {
    const { from, to } = rangeDates(q);
    const list = await this.db.query('SELECT * FROM expenses WHERE date BETWEEN $1 AND $2 ORDER BY date', [dayKey(from), dayKey(to)]);
    const rows = list.map((e) => ({ date: dayKey(e.date), category: e.category, amount: Number(e.amount), description: e.description || '' }));
    const byCat = new Map<string, number>();
    for (const r of rows) byCat.set(r.category, (byCat.get(r.category) || 0) + r.amount);
    return {
      title: 'Expenses report',
      summary: [
        { label: 'Total expenses', value: sum(rows, 'amount') },
        ...[...byCat].map(([label, value]) => ({ label: `• ${label}`, value: r2(value) })),
      ],
      columns: [date('date', 'Date'), text('category', 'Category'), money('amount', 'Amount'), text('description', 'Description')],
      rows,
    };
  }
}
