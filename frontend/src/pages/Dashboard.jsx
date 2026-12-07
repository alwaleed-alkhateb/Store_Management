import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import Button from '../components/ui/Button';
import Card, { Stat } from '../components/ui/Card';
import { ErrorState, Spinner } from '../components/ui/States';
import PageHeader from '../components/ui/PageHeader';
import Badge from '../components/ui/Badge';
import { useOne } from '../hooks/useApi';
import { dateLocale, isRTL, t } from '../i18n';
import { formatDate, formatMoney, formatNumber } from '../utils/format';

const shortDate = (d) => new Date(d).toLocaleDateString(dateLocale(), { day: '2-digit', month: '2-digit' });

const COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#64748b'];

function CashierDashboard({ data }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Stat label={t('My sales today')} value={formatMoney(data.todaySales)} />
        <Stat label={t('My invoices today')} value={formatNumber(data.todayInvoices)} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link to="/pos"><Button>{t('Go to POS')}</Button></Link>
        <Link to="/products"><Button variant="secondary">{t('Products')}</Button></Link>
      </div>
    </>
  );
}

function ManagerDashboard({ data }) {
  const { today } = data;
  const rtl = isRTL();
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Stat label={t('Sales today')} value={formatMoney(today.sales)} />
        <Stat label={t('Invoices today')} value={formatNumber(today.invoices)} />
        <Stat label={t('Profit today')} value={formatMoney(today.profit)} />
        <Stat label={t('Returns today')} value={formatMoney(today.returns)} />
        <Link to="/stock"><Stat label={t('Low stock items')} value={formatNumber(data.lowStockCount)} tone={data.lowStockCount ? 'text-amber-600' : 'text-slate-900'} /></Link>
        <Link to="/sales-returns"><Stat label={t('Pending returns')} value={formatNumber(data.pendingReturns)} tone={data.pendingReturns ? 'text-amber-600' : 'text-slate-900'} /></Link>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title={t('Sales, last 30 days')} className="xl:col-span-2">
          <div className="h-72">
            <ResponsiveContainer>
              <LineChart data={data.salesOverTime}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tickFormatter={shortDate} fontSize={12} reversed={rtl} />
                <YAxis fontSize={12} orientation={rtl ? 'right' : 'left'} />
                <Tooltip formatter={(v) => formatMoney(v)} labelFormatter={formatDate} />
                <Line type="monotone" dataKey="total" name={t('Sales')} stroke="#4f46e5" strokeWidth={2} dot={{ r: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title={t('Sales by category')}>
          <div className="h-72">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={data.salesByCategory} dataKey="total" nameKey="name" outerRadius={90}>
                  {data.salesByCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => formatMoney(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title={t('Top products')}>
          <table className="w-full text-start text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr><th className="py-1">{t('Product')}</th><th className="py-1 text-end">{t('Qty')}</th><th className="py-1 text-end">{t('Revenue')}</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.topProducts.map((p, i) => (
                <tr key={`${p.name}-${i}`}><td className="py-1.5">{p.name}</td><td className="py-1.5 text-end">{formatNumber(p.quantity)}</td><td className="py-1.5 text-end">{formatMoney(p.total)}</td></tr>
              ))}
              {data.topProducts.length === 0 && <tr><td colSpan={3} className="py-4 text-center text-slate-500">{t('No sales yet')}</td></tr>}
            </tbody>
          </table>
        </Card>
        <Card title={t('Revenue by category')}>
          <div className="h-60">
            <ResponsiveContainer>
              <BarChart data={data.salesByCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" fontSize={12} reversed={rtl} />
                <YAxis fontSize={12} orientation={rtl ? 'right' : 'left'} />
                <Tooltip formatter={(v) => formatMoney(v)} />
                <Bar dataKey="total" name={t('Sales')} fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </>
  );
}

export default function Dashboard() {
  const { data, isLoading, error, refetch } = useOne('/dashboard');
  return (
    <>
      <PageHeader title={t('Dashboard')}>{data?.role && <Badge value={data.role} tone="blue" />}</PageHeader>
      {isLoading && <Spinner />}
      {error && <ErrorState error={error} onRetry={refetch} />}
      {data && (data.role === 'Cashier' ? <CashierDashboard data={data} /> : <ManagerDashboard data={data} />)}
    </>
  );
}
