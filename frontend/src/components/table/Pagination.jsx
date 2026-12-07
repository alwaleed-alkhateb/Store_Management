import { t } from '../../i18n';
import Button from '../ui/Button';

export default function Pagination({ meta, onPage, onLimit }) {
  if (!meta) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm text-slate-600">
      <span>{t('{total} records', { total: meta.total })}</span>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-1">
          {t('Rows')}
          <select
            value={meta.limit}
            onChange={(e) => onLimit(Number(e.target.value))}
            className="rounded border border-slate-300 bg-white px-1 py-0.5"
          >
            {[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <Button variant="secondary" size="sm" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>{t('Previous')}</Button>
        <span>{t('Page {page} of {pages}', { page: meta.page, pages: Math.max(meta.pages, 1) })}</span>
        <Button variant="secondary" size="sm" disabled={meta.page >= meta.pages} onClick={() => onPage(meta.page + 1)}>{t('Next')}</Button>
      </div>
    </div>
  );
}
