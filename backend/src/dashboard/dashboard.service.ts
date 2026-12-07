import { Injectable } from '@nestjs/common';
import type { User } from '../database/types';
import { startOfToday } from '../common/query';
import { DatabaseService } from '../database/database.service';
import { AnalyticsService, dayKey } from '../reports/analytics.service';
import { r2 } from '../shared/stock.service';

@Injectable()
export class DashboardService {
  constructor(
    private readonly db: DatabaseService,
    private readonly analytics: AnalyticsService,
  ) {}

  get(user: User) {
    return user.role === 'Cashier' ? this.cashierView(user) : this.staffView(user);
  }

  /** Cashiers only see their own sales today. */
  private async cashierView(user: User) {
    const today = await this.db.one<{ total: number; invoices: number }>(
      `SELECT COALESCE(SUM(grand_total), 0) AS total, COUNT(*)::int AS invoices
       FROM sales WHERE cashier_id = $1 AND status <> 'voided' AND created_at >= $2`,
      [user.id, startOfToday()],
    );
    return { role: 'Cashier', todaySales: today!.total, todayInvoices: today!.invoices };
  }

  private async staffView(user: User) {
    const today = startOfToday();
    const from30 = new Date(today);
    from30.setDate(from30.getDate() - 29);
    const now = new Date();

    const [todayRows, lowStockRows, pendingReturns, last30, byCategory, top] = await Promise.all([
      this.analytics.profitByDay(today, now),
      this.db.one<{ n: number }>('SELECT COUNT(*)::int AS n FROM products WHERE active AND quantity <= reorder_level'),
      this.db.one<{ n: number }>("SELECT COUNT(*)::int AS n FROM sales_returns WHERE status = 'pending'"),
      this.db.query("SELECT created_at, grand_total FROM sales WHERE status <> 'voided' AND created_at >= $1", [from30]),
      this.db.query<{ name: string; total: number }>(
        `
        SELECT c.name AS name, SUM(si.total) AS total
        FROM sale_items si
        JOIN sales s ON s.id = si.sale_id AND s.status <> 'voided' AND s.created_at >= $1
        JOIN products p ON p.id = si.product_id
        JOIN categories c ON c.id = p.category_id
        GROUP BY c.name ORDER BY total DESC LIMIT 8`,
        [from30],
      ),
      this.db.query<{ name: string; quantity: number; total: number }>(
        `
        SELECT si.product_name AS name, SUM(si.quantity) AS quantity, SUM(si.total) AS total
        FROM sale_items si
        JOIN sales s ON s.id = si.sale_id AND s.status <> 'voided' AND s.created_at >= $1
        GROUP BY si.product_id, si.product_name ORDER BY total DESC LIMIT 10`,
        [from30],
      ),
    ]);

    const t = todayRows.find((d) => d.date === dayKey(today)) || { sales: 0, invoices: 0, grossProfit: 0 };
    const refunds = await this.db.one<{ total: number }>(
      "SELECT COALESCE(SUM(refund_amount), 0) AS total FROM sales_returns WHERE status = 'approved' AND updated_at >= $1",
      [today],
    );

    // Sales per day for the last 30 days, with zero-filled gaps
    const perDay = new Map<string, number>();
    for (const s of last30) perDay.set(dayKey(s.createdAt), (perDay.get(dayKey(s.createdAt)) || 0) + Number(s.grandTotal));
    const salesOverTime: { date: string; total: number }[] = [];
    for (let i = 0; i < 30; i++) {
      const d = new Date(from30);
      d.setDate(from30.getDate() + i);
      salesOverTime.push({ date: dayKey(d), total: r2(perDay.get(dayKey(d)) || 0) });
    }

    return {
      role: user.role,
      today: { sales: t.sales, invoices: t.invoices, profit: t.grossProfit, returns: r2(refunds!.total) },
      lowStockCount: lowStockRows!.n,
      pendingReturns: pendingReturns!.n,
      salesOverTime,
      salesByCategory: byCategory.map((r) => ({ name: r.name, total: r2(r.total) })),
      topProducts: top.map((r) => ({ name: r.name, quantity: r.quantity, total: r2(r.total) })),
    };
  }
}
