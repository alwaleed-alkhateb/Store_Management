import { useState } from 'react';
import { post } from '../../api/client';
import FormModal from '../../components/forms/FormModal';
import DataTable from '../../components/table/DataTable';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import PageHeader from '../../components/ui/PageHeader';
import { TextInput } from '../../components/forms/Field';
import { useDebounce } from '../../hooks/useDebounce';
import { useAction, useList } from '../../hooks/useApi';
import { lowStock } from '../../config/products';
import { t } from '../../i18n';
import { formatNumber } from '../../utils/format';

const buildAdjustFields = () => [
  {
    name: 'type', label: t('Type'), type: 'select', required: true, default: 'adjustment',
    options: [{ value: 'adjustment', label: t('Adjustment') }, { value: 'damaged', label: t('Damaged') }, { value: 'expired', label: t('Expired') }],
  },
  {
    name: 'quantity', label: t('Quantity'), type: 'number', required: true,
    hint: t('Adjustment: positive adds, negative removes. Damaged/expired are always removed.'),
  },
  { name: 'reason', label: t('Reason'), type: 'textarea', required: true, minLength: 3, full: true },
];

function StockCountModal({ onClose }) {
  const [search, setSearch] = useState('');
  const [counted, setCounted] = useState({});
  const [reason, setReason] = useState('');
  const debounced = useDebounce(search);
  const { data } = useList('/products', { limit: 100, sort: 'name', search: debounced, active: 'true' });
  const save = useAction((body) => post('/products/stock-count', body), { success: t('Stock count saved'), onSuccess: onClose });

  const items = Object.entries(counted)
    .filter(([, v]) => v !== '')
    .map(([productId, v]) => ({ productId, countedQuantity: Number(v) }));

  return (
    <Modal
      title={t('Stock count')}
      size="lg"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button>
          <Button disabled={!items.length || save.isPending} onClick={() => save.mutate({ reason: reason || undefined, items })}>
            {t('Save count')} ({items.length})
          </Button>
        </>
      }
    >
      <div className="mb-3 grid gap-3 sm:grid-cols-2">
        <TextInput label={t('Find product')} value={search} onChange={(e) => setSearch(e.target.value)} />
        <TextInput label={t('Reason')} value={reason} onChange={(e) => setReason(e.target.value)} />
      </div>
      <p className="mb-2 text-xs text-slate-500">{t('Enter the counted quantity only for products you counted; differences become adjustments.')}</p>
      <div className="max-h-96 overflow-y-auto">
        <table className="w-full text-start text-sm">
          <thead className="text-xs uppercase text-slate-500">
            <tr><th className="py-1">{t('Product')}</th><th className="py-1 text-end">{t('System qty')}</th><th className="py-1 text-end">{t('Counted')}</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(data?.rows || []).map((p) => (
              <tr key={p.id}>
                <td className="py-1.5">{p.name} <span className="text-xs text-slate-400" dir="ltr">{p.sku}</span></td>
                <td className="py-1.5 text-end">{formatNumber(p.quantity)}</td>
                <td className="py-1.5 text-end">
                  <input
                    type="number"
                    min="0"
                    aria-label={t('Counted quantity for {name}', { name: p.name })}
                    value={counted[p.id] ?? ''}
                    onChange={(e) => setCounted((c) => ({ ...c, [p.id]: e.target.value }))}
                    className="w-24 rounded border border-slate-300 px-2 py-1 text-end"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}

export default function StockPage() {
  const [adjusting, setAdjusting] = useState(null);
  const [counting, setCounting] = useState(false);

  return (
    <>
      <PageHeader title={t('Stock')} />
      <DataTable
        endpoint="/products"
        initialSort="name"
        searchPlaceholder={t('Search name, SKU or barcode...')}
        filters={[
          { name: 'categoryId', label: t('Category'), type: 'select', remote: { endpoint: '/categories' } },
          { name: 'lowStock', label: t('Low stock'), type: 'select', options: [{ value: 'true', label: t('Low stock only') }] },
          { name: 'outOfStock', label: t('Out of stock'), type: 'select', options: [{ value: 'true', label: t('Out of stock only') }] },
        ]}
        toolbar={<Button onClick={() => setCounting(true)}>{t('Stock count')}</Button>}
        columns={[
          { key: 'name', label: t('Product'), sortable: true },
          { key: 'sku', label: t('SKU'), sortable: true },
          { key: 'category', label: t('Category'), render: (p) => p.category?.name || '-' },
          {
            key: 'quantity', label: t('Quantity'), sortable: true,
            render: (p) => (
              <span className={`rounded px-2 py-0.5 font-semibold ${p.quantity <= 0 ? 'bg-red-100 text-red-700' : lowStock(p) ? 'bg-amber-100 text-amber-700' : ''}`}>
                {formatNumber(p.quantity)}
              </span>
            ),
          },
          { key: 'reorderLevel', label: t('Reorder level'), type: 'number' },
          { key: 'location', label: t('Location') },
        ]}
        rowActions={(p) => <Button variant="secondary" size="sm" onClick={() => setAdjusting(p)}>{t('Adjust')}</Button>}
      />
      {adjusting && (
        <FormModal
          title={t('Adjust stock - {name}', { name: adjusting.name })}
          fields={buildAdjustFields()}
          initial={{ type: 'adjustment', quantity: '', reason: '' }}
          successMessage={t('Stock updated')}
          onSubmit={(payload) => post('/stock-movements', { ...payload, productId: adjusting.id })}
          onClose={() => setAdjusting(null)}
        />
      )}
      {counting && <StockCountModal onClose={() => setCounting(false)} />}
    </>
  );
}
