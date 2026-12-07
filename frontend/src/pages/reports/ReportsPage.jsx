import { useState } from 'react';
import toast from 'react-hot-toast';
import { downloadFile, errorMessage } from '../../api/client';
import { SelectInput, TextInput } from '../../components/forms/Field';
import Button from '../../components/ui/Button';
import Cell from '../../components/ui/Cell';
import { Stat } from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import { EmptyState, ErrorState, Spinner } from '../../components/ui/States';
import { useOne } from '../../hooks/useApi';
import { t } from '../../i18n';
import { formatMoney, formatNumber, humanize } from '../../utils/format';

const TABS = ['sales', 'profit', 'inventory', 'purchases', 'expenses'];

/** Report labels come from the API in English; translate them (and the "• category" expense lines). */
const tLabel = (label) => (typeof label === 'string' && label.startsWith('• ') ? `• ${humanize(label.slice(2))}` : t(label));

/** Text cells that hold enum-like values (PO status, expense category, inventory status). */
const cellValue = (tab, key, value) => {
  if (key === 'status' || (tab === 'expenses' && key === 'category')) return humanize(value);
  return value;
};

/** Summary values arrive untyped; format numbers sensibly and leave text alone. */
const formatSummary = (item) => {
  if (typeof item.value !== 'number') return item.value;
  return item.type === 'money' ? formatMoney(item.value) : formatNumber(item.value);
};

export default function ReportsPage() {
  const [tab, setTab] = useState('sales');
  const [filters, setFilters] = useState({ from: '', to: '', groupBy: 'day' });
  const params = { from: filters.from || undefined, to: filters.to || undefined, groupBy: tab === 'sales' ? filters.groupBy : undefined };
  const { data: report, isLoading, error, refetch } = useOne(`/reports/${tab}`, params);

  const groups = [{ value: 'day', label: t('Day') }, { value: 'week', label: t('Week') }, { value: 'month', label: t('Month') }];

  const exportExcel = () =>
    downloadFile(`/reports/${tab}`, { ...params, format: 'xlsx' }, `${tab}-report.xlsx`).catch((e) => toast.error(errorMessage(e)));

  return (
    <>
      <PageHeader title={t('Reports')}>
        <Button variant="secondary" onClick={exportExcel}>{t('Export Excel')}</Button>
        <Button variant="secondary" onClick={() => window.print()}>{t('Export PDF')}</Button>
      </PageHeader>

      <div role="tablist" className="mb-4 flex flex-wrap gap-1 print:hidden">
        {TABS.map((name) => (
          <button
            key={name}
            role="tab"
            aria-selected={tab === name}
            onClick={() => setTab(name)}
            className={`rounded-md px-4 py-2 text-sm font-medium capitalize ${tab === name ? 'bg-accent-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
          >
            {t(humanize(name))}
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-end gap-3 print:hidden">
        <div className="w-40"><TextInput label={t('From')} type="date" value={filters.from} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))} /></div>
        <div className="w-40"><TextInput label={t('To')} type="date" value={filters.to} onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))} /></div>
        {tab === 'sales' && (
          <div className="w-36"><SelectInput label={t('Group by')} options={groups} placeholder={t('Group by')} value={filters.groupBy} onChange={(e) => setFilters((f) => ({ ...f, groupBy: e.target.value }))} /></div>
        )}
      </div>

      {isLoading && <Spinner />}
      {error && <ErrorState error={error} onRetry={refetch} />}
      {report && (
        <div>
          <h2 className="mb-3 text-xl font-semibold">{t(report.title)}{(filters.from || filters.to) && <span className="ms-2 text-sm font-normal text-slate-500">{t('{from} to {to}', { from: filters.from || '...', to: filters.to || '...' })}</span>}</h2>
          <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {report.summary.map((item) => <Stat key={item.label} label={tLabel(item.label)} value={formatSummary(item)} />)}
          </div>
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-start text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>{report.columns.map((c) => <th key={c.key} className={`px-4 py-2.5 ${c.type === 'money' || c.type === 'number' ? 'text-end' : ''}`}>{t(c.label)}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.rows.map((row, i) => (
                  <tr key={i}>
                    {report.columns.map((c) => (
                      <td key={c.key} className={`px-4 py-2 ${c.type === 'money' || c.type === 'number' ? 'text-end' : ''}`}><Cell type={c.type} value={cellValue(tab, c.key, row[c.key])} /></td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {report.rows.length === 0 && <EmptyState message={t('No data for this period.')} />}
          </div>
        </div>
      )}
    </>
  );
}
