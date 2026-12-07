import { t } from '../../i18n';
import { useState } from 'react';
import { getOne } from '../../api/client';
import { useDebounce } from '../../hooks/useDebounce';
import { useList } from '../../hooks/useApi';
import { EmptyState, Spinner } from '../../components/ui/States';
import { formatMoney, formatNumber } from '../../utils/format';

export default function ProductPicker({ searchRef, onAdd }) {
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const debounced = useDebounce(query, 250);
  const { data: categories } = useList('/categories', { limit: 200, sort: 'name' });
  const { data, isLoading } = useList('/products', { search: debounced, categoryId, active: 'true', limit: 40, sort: 'name' });
  const products = data?.rows || [];

  const onEnter = async (e) => {
    if (e.key !== 'Enter' || !query.trim()) return;
    e.preventDefault();
    try {
      onAdd(await getOne('/products/lookup', { code: query.trim() }));
      setQuery('');
    } catch {
      // No exact barcode/SKU match: the search results below stay available.
    }
  };

  const chip = (active) =>
    `shrink-0 rounded-full px-3 py-1 text-sm ${active ? 'bg-accent-600 text-white' : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-50'}`;

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <input
        ref={searchRef}
        autoFocus
        type="search"
        aria-label={t('Search products or scan barcode')}
        placeholder={t('Scan barcode or search products (F2)')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={onEnter}
        className="w-full rounded-md border border-slate-300 bg-white px-4 py-3 text-base focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500"
      />
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={t('Categories')}>
        <button type="button" className={chip(!categoryId)} onClick={() => setCategoryId('')}>{t('All')}</button>
        {(categories?.rows || []).map((c) => (
          <button key={c.id} type="button" className={chip(categoryId === c.id)} onClick={() => setCategoryId(c.id)}>{c.name}</button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoading && <Spinner />}
        {!isLoading && products.length === 0 && <EmptyState message={t('No products found.')} />}
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((p) => (
            <button
              key={p.id}
              type="button"
              disabled={p.quantity <= 0}
              onClick={() => { onAdd(p); searchRef.current?.focus(); }}
              className="rounded-lg border border-slate-200 bg-white p-3 text-start shadow-sm transition hover:border-accent-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="block truncate text-sm font-medium text-slate-900">{p.name}</span>
              <span className="block text-sm font-semibold text-accent-700">{formatMoney(p.sellingPrice)}</span>
              <span className={`block text-xs ${p.quantity <= p.reorderLevel ? 'text-red-600' : 'text-slate-500'}`}>
                {p.quantity <= 0 ? t('Out of stock') : t('{count} in stock', { count: formatNumber(p.quantity) })}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
