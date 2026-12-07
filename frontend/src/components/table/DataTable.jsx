import { Fragment, useState } from 'react';
import { useDebounce } from '../../hooks/useDebounce';
import { useList } from '../../hooks/useApi';
import { t } from '../../i18n';
import { tx } from '../../utils/translate';
import Cell from '../ui/Cell';
import { EmptyState, ErrorState, Spinner } from '../ui/States';
import FilterBar from './FilterBar';
import Pagination from './Pagination';

/**
 * Server-driven table. columns: [{ key, label, type?, sortable?, sortKey?, render?(row) }].
 * filters: [{ name, label, type: 'select'|'date'|'text', options?, remote? }].
 */
export default function DataTable({
  endpoint,
  columns,
  filters = [],
  params = {},
  initialSort = '-createdAt',
  searchable = true,
  searchPlaceholder = 'Search...',
  toolbar,
  rowActions,
  expandRow,
  onRowClick,
  emptyMessage,
}) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [sort, setSort] = useState(initialSort);
  const [search, setSearch] = useState('');
  const [filterValues, setFilterValues] = useState({});
  const [expanded, setExpanded] = useState(null);
  const debouncedSearch = useDebounce(search);

  const { data, isLoading, isFetching, error, refetch } = useList(endpoint, {
    page, limit, sort, search: debouncedSearch, ...filterValues, ...params,
  });
  const rows = data?.rows || [];

  const toggleSort = (column) => {
    const key = column.sortKey || column.key;
    setSort((prev) => (prev === key ? `-${key}` : key));
    setPage(1);
  };
  const changeFilter = (name, value) => {
    setFilterValues((prev) => ({ ...prev, [name]: value }));
    setPage(1);
  };
  const colCount = columns.length + (rowActions ? 1 : 0);

  return (
    <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-end gap-3 border-b border-slate-200 p-4 print:hidden">
        {searchable && (
          <div className="w-full sm:w-64">
            <input
              type="search"
              aria-label={t('Search')}
              placeholder={tx(searchPlaceholder)}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-accent-500 focus:outline-none focus:ring-1 focus:ring-accent-500"
            />
          </div>
        )}
        <FilterBar filters={filters} values={filterValues} onChange={changeFilter} />
        <div className="ms-auto flex flex-wrap gap-2">{toolbar}</div>
      </div>

      <div className={`overflow-x-auto ${isFetching && !isLoading ? 'opacity-70' : ''}`}>
        <table className="w-full text-start text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide rtl:tracking-normal text-slate-500">
            <tr>
              {columns.map((c) => {
                const key = c.sortKey || c.key;
                const active = sort === key || sort === `-${key}`;
                return (
                  <th key={c.key} className="whitespace-nowrap px-4 py-2.5 font-semibold" aria-sort={active ? (sort.startsWith('-') ? 'descending' : 'ascending') : undefined}>
                    {c.sortable ? (
                      <button type="button" onClick={() => toggleSort(c)} className="uppercase hover:text-slate-800">
                        {tx(c.label)} {active ? (sort.startsWith('-') ? '▼' : '▲') : ''}
                      </button>
                    ) : tx(c.label)}
                  </th>
                );
              })}
              {rowActions && <th className="sticky end-0 bg-slate-50 px-4 py-2.5 text-end">{t('Actions')}</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <Fragment key={row.id}>
                <tr
                  className={`hover:bg-slate-50 ${onRowClick || expandRow ? 'cursor-pointer' : ''}`}
                  onClick={() => (expandRow ? setExpanded(expanded === row.id ? null : row.id) : onRowClick?.(row))}
                >
                  {columns.map((c) => (
                    <td key={c.key} className="whitespace-nowrap px-4 py-2.5">
                      {c.render ? c.render(row) : <Cell type={c.type} value={row[c.key]} />}
                    </td>
                  ))}
                  {rowActions && (
                    <td className="sticky end-0 whitespace-nowrap bg-white px-4 py-2.5 text-end shadow-[0_0_6px_rgb(0_0_0/0.08)]" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1.5">{rowActions(row)}</div>
                    </td>
                  )}
                </tr>
                {expandRow && expanded === row.id && (
                  <tr className="bg-slate-50"><td colSpan={colCount} className="px-4 py-3">{expandRow(row)}</td></tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
        {isLoading && <Spinner />}
        {error && !data && <ErrorState error={error} onRetry={refetch} />}
        {!isLoading && !error && rows.length === 0 && <EmptyState message={emptyMessage} />}
      </div>

      <Pagination meta={data?.meta} onPage={setPage} onLimit={(n) => { setLimit(n); setPage(1); }} />
    </div>
  );
}
