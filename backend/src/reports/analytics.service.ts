import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { attachMany } from '../database/relations';
import { r2 } from '../shared/stock.service';

/** Local-time calendar day as YYYY-MM-DD. */
export const dayKey = (d: Date | string): string => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

/** Group key for a date: the day, the Monday of its week, or its month (YYYY-MM). */
export function bucketKey(d: Date | string, groupBy: string): string {
  const x = new Date(d);
  if (groupBy === 'month') return dayKey(x).slice(0, 7);
  if (groupBy === 'week') {
    const m = new Date(x);
    m.setDate(x.getDate() - ((x.getDay() + 6) % 7)); // Monday
    return dayKey(m);
  }
  return dayKey(x);
}

export interface DayProfit {
  date: string;
  invoices: number;
  sales: number;
  revenue: number;
  cogs: number;
  returns: number;
  expenses: number;
  grossProfit: number;
  netProfit: number;
}

@Injectable()
export class AnalyticsService {
  constructor(private readonly db: DatabaseService) {}

  /**
   * Profit figures per day between two dates.
   *   revenue  = sales without tax, after discounts
   *   cogs     = cost of the goods sold
   *   returns  = refunds paid for approved returns, minus the cost of the goods that went back to stock
   *   profit   = revenue - cogs - returns
   */
  async profitByDay(from: Date, to: Date): Promise<DayProfit[]> {
    const settings = await this.db.one('SELECT tax_included_in_price FROM settings WHERE id = 1');
    const included = !!settings?.taxIncludedInPrice;
    type Day = { date: string; invoices: number; sales: number; revenue: number; cogs: number; returns: number; expenses: number };
    const days = new Map<string, Day>();
    const day = (k: string): Day => {
      if (!days.has(k)) days.set(k, { date: k, invoices: 0, sales: 0, revenue: 0, cogs: 0, returns: 0, expenses: 0 });
      return days.get(k)!;
    };

    const sales = await this.db.query(
      "SELECT id, created_at, grand_total, discount_total FROM sales WHERE status <> 'voided' AND created_at BETWEEN $1 AND $2",
      [from, to],
    );
    await attachMany(this.db, sales, 'items', 'sale_items', 'sale_id');
    for (const s of sales) {
      const d = day(dayKey(s.createdAt));
      d.invoices += 1;
      d.sales += Number(s.grandTotal);
      let lineDiscounts = 0;
      for (const i of s.items) {
        const q = Number(i.quantity);
        lineDiscounts += Number(i.discount);
        d.revenue += q * Number(i.unitPrice) - Number(i.discount) - (included ? Number(i.taxAmount) : 0);
        d.cogs += q * Number(i.costPrice);
      }
      d.revenue -= Number(s.discountTotal) - lineDiscounts; // invoice-level discount
    }

    // One row per returned item; "back" is the cost of the goods that went back to stock
    const returns = await this.db.query<{ updatedAt: Date; refundAmount: number; back: number }>(
      `SELECT r.updated_at, r.refund_amount,
              COALESCE(SUM(CASE WHEN ri.restock THEN ri.quantity * si.cost_price ELSE 0 END), 0) AS back
       FROM sales_returns r
       LEFT JOIN sales_return_items ri ON ri.sales_return_id = r.id
       LEFT JOIN sale_items si ON si.id = ri.sale_item_id
       WHERE r.status = 'approved' AND r.updated_at BETWEEN $1 AND $2
       GROUP BY r.id`,
      [from, to],
    );
    for (const r of returns) {
      const d = day(dayKey(r.updatedAt));
      d.returns += r.refundAmount - r.back;
    }

    const expenses = await this.db.query('SELECT date, amount FROM expenses WHERE date BETWEEN $1 AND $2', [dayKey(from), dayKey(to)]);
    for (const e of expenses) day(dayKey(e.date)).expenses += Number(e.amount);

    return [...days.values()]
      .map((d) => ({
        ...d,
        sales: r2(d.sales),
        revenue: r2(d.revenue),
        cogs: r2(d.cogs),
        returns: r2(d.returns),
        expenses: r2(d.expenses),
        grossProfit: r2(d.revenue - d.cogs - d.returns),
        netProfit: r2(d.revenue - d.cogs - d.returns - d.expenses),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }
}
