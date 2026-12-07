import { useState } from 'react';
import toast from 'react-hot-toast';
import { useQueryClient } from '@tanstack/react-query';
import { errorMessage, patch, post, serverFieldErrors } from '../../api/client';
import FormFields, { useFormState } from '../../components/forms/FormFields';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { useDebounce } from '../../hooks/useDebounce';
import { useList } from '../../hooks/useApi';
import { t } from '../../i18n';
import { formatMoney, round2, toDateInput } from '../../utils/format';
import { buildPayload } from '../../utils/validation';

const buildFields = () => [
  { name: 'supplierId', label: t('Supplier'), type: 'select', required: true, remote: { endpoint: '/suppliers' } },
  { name: 'expectedDate', label: t('Expected date'), type: 'date' },
  { name: 'taxAmount', label: t('Tax amount'), type: 'number', min: 0 },
  { name: 'shippingCost', label: t('Shipping cost'), type: 'number', min: 0 },
  { name: 'status', label: t('Save as'), type: 'select', options: [{ value: 'draft', label: t('Draft') }, { value: 'ordered', label: t('Ordered') }], default: 'draft', createOnly: true },
  { name: 'notes', label: t('Notes'), type: 'textarea', full: true },
];

function ProductPicker({ onPick }) {
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search);
  const { data } = useList('/products', { search: debounced, limit: 8 }, { enabled: debounced.length >= 1 });
  return (
    <div className="relative">
      <input
        type="search"
        aria-label={t('Add product')}
        placeholder={t('Search a product to add (name, SKU or barcode)')}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
      />
      {debounced && data?.rows && (
        <ul className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-md border border-slate-200 bg-white shadow-lg">
          {data.rows.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => { onPick(p); setSearch(''); }} className="block w-full px-3 py-1.5 text-start text-sm hover:bg-slate-50">
                {p.name} <span className="text-slate-500" dir="ltr">{p.sku}</span>
              </button>
            </li>
          ))}
          {data.rows.length === 0 && <li className="px-3 py-2 text-sm text-slate-500">{t('No products found')}</li>}
        </ul>
      )}
    </div>
  );
}

export default function PurchaseOrderForm({ po, onClose }) {
  const queryClient = useQueryClient();
  const fields = buildFields().filter((f) => !(po && f.createOnly));
  const initial = Object.fromEntries(fields.map((f) => [f.name, f.name === 'expectedDate' ? toDateInput(po?.expectedDate) : po?.[f.name] ?? f.default ?? '']));
  const { values, errors, setValue, setErrors, validate } = useFormState(fields, initial);
  const [items, setItems] = useState(() =>
    (po?.items || []).map((i) => ({ productId: i.productId, name: i.product?.name, quantity: String(i.quantity), unitCost: String(i.unitCost), expiryDate: toDateInput(i.expiryDate) })),
  );
  const [busy, setBusy] = useState(false);

  const subtotal = round2(items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitCost) || 0), 0));
  const total = round2(subtotal + (Number(values.taxAmount) || 0) + (Number(values.shippingCost) || 0));

  const addProduct = (p) =>
    setItems((list) => (list.some((i) => i.productId === p.id) ? list : [...list, { productId: p.id, name: p.name, quantity: '1', unitCost: String(p.costPrice ?? 0), expiryDate: '' }]));
  const updateItem = (index, change) => setItems((list) => list.map((item, i) => (i === index ? { ...item, ...change } : item)));

  const submit = async (e) => {
    e.preventDefault();
    const formOk = validate();
    if (!items.length) return toast.error(t('Add at least one product'));
    if (items.some((i) => !(Number(i.quantity) > 0) || !(Number(i.unitCost) >= 0) || i.unitCost === '')) return toast.error(t('Every item needs a quantity above 0 and a unit cost'));
    if (!formOk) return;
    setBusy(true);
    const body = {
      ...buildPayload(fields, values),
      items: items.map((i) => ({ productId: i.productId, quantity: Number(i.quantity), unitCost: Number(i.unitCost), expiryDate: i.expiryDate || undefined })),
    };
    try {
      await (po ? patch(`/purchase-orders/${po.id}`, body) : post('/purchase-orders', body));
      toast.success(t('Purchase order saved'));
      queryClient.invalidateQueries();
      onClose();
    } catch (error) {
      setErrors(serverFieldErrors(error));
      toast.error(errorMessage(error));
      setBusy(false);
    }
  };

  return (
    <Modal
      title={po ? t('Edit {number}', { number: po.poNumber }) : t('New purchase order')}
      size="xl"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button>
          <Button type="submit" form="po-form" disabled={busy}>{busy ? t('Saving...') : t('Save')}</Button>
        </>
      }
    >
      <form id="po-form" onSubmit={submit} noValidate className="space-y-4">
        <FormFields fields={fields} values={values} errors={errors} onChange={setValue} />
        <div>
          <h3 className="mb-2 font-semibold">{t('Items')}</h3>
          <ProductPicker onPick={addProduct} />
          {items.length > 0 && (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead className="text-xs uppercase text-slate-500">
                  <tr><th className="py-1">{t('Product')}</th><th className="py-1">{t('Qty')}</th><th className="py-1">{t('Unit cost')}</th><th className="py-1">{t('Expiry')}</th><th className="py-1 text-end">{t('Total')}</th><th /></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item, i) => (
                    <tr key={item.productId}>
                      <td className="py-1.5 pe-2">{item.name}</td>
                      <td className="py-1.5 pe-2"><input type="number" min="1" aria-label={t('Quantity of {name}', { name: item.name })} value={item.quantity} onChange={(e) => updateItem(i, { quantity: e.target.value })} className="w-20 rounded border border-slate-300 px-2 py-1" /></td>
                      <td className="py-1.5 pe-2"><input type="number" min="0" step="any" aria-label={t('Unit cost of {name}', { name: item.name })} value={item.unitCost} onChange={(e) => updateItem(i, { unitCost: e.target.value })} className="w-24 rounded border border-slate-300 px-2 py-1" /></td>
                      <td className="py-1.5 pe-2"><input type="date" aria-label={t('Expiry date of {name}', { name: item.name })} value={item.expiryDate} onChange={(e) => updateItem(i, { expiryDate: e.target.value })} className="rounded border border-slate-300 px-2 py-1" /></td>
                      <td className="py-1.5 text-end">{formatMoney((Number(item.quantity) || 0) * (Number(item.unitCost) || 0))}</td>
                      <td className="py-1.5 text-end"><button type="button" aria-label={t('Remove {name}', { name: item.name })} onClick={() => setItems((list) => list.filter((_, j) => j !== i))} className="text-lg leading-none text-slate-400 hover:text-red-600">&times;</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-end text-sm">{t('Subtotal')} {formatMoney(subtotal)} &middot; <strong>{t('Total')} {formatMoney(total)}</strong></p>
        </div>
      </form>
    </Modal>
  );
}
