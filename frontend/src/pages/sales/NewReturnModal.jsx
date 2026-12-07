import { t } from '../../i18n';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { post } from '../../api/client';
import { SelectInput, TextInput } from '../../components/forms/Field';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { Spinner } from '../../components/ui/States';
import { useDebounce } from '../../hooks/useDebounce';
import { useAction, useList, useOne } from '../../hooks/useApi';
import { formatDateTime, formatMoney, formatNumber } from '../../utils/format';
import { toOptions } from '../../config/options';

const REFUND_METHODS = toOptions(['cash', 'card', 'store_credit']);

function SalePicker({ onPick }) {
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search);
  const { data } = useList('/sales', { search: debounced, limit: 8, sort: '-createdAt' });
  return (
    <>
      <TextInput label={t('Find invoice')} placeholder={t('Invoice number')} value={search} onChange={(e) => setSearch(e.target.value)} autoFocus />
      <ul className="mt-3 divide-y divide-slate-100">
        {(data?.rows || []).filter((s) => s.status !== 'voided').map((s) => (
          <li key={s.id}>
            <button type="button" onClick={() => onPick(s.id)} className="flex w-full justify-between px-2 py-2 text-start text-sm hover:bg-slate-50">
              <span>{s.invoiceNumber} <span className="text-slate-500">{formatDateTime(s.createdAt)}</span></span>
              <span>{formatMoney(s.grandTotal)}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function ReturnForm({ saleId, onDone, onBack }) {
  const { data: sale, isLoading } = useOne(`/sales/${saleId}`);
  const [qty, setQty] = useState({});
  const [reasons, setReasons] = useState({});
  const [noRestock, setNoRestock] = useState({});
  const [refundMethod, setRefundMethod] = useState('cash');
  const create = useAction((body) => post('/sales-returns', body), { success: t('Return created'), onSuccess: onDone });

  if (isLoading || !sale) return <Spinner />;

  const available = (item) => item.quantity - (item.returnedQuantity || 0);
  const items = sale.items
    .filter((i) => Number(qty[i.id]) > 0)
    .map((i) => ({ saleItemId: i.id, quantity: Number(qty[i.id]), reason: reasons[i.id] || undefined, restock: !noRestock[i.id] }));

  const submit = (e) => {
    e.preventDefault();
    const tooMany = sale.items.find((i) => Number(qty[i.id]) > available(i));
    if (tooMany) return toast.error(t('Cannot return more than {qty} of {name}', { qty: available(tooMany), name: tooMany.productName }));
    if (!items.length) return toast.error(t('Enter a quantity for at least one item'));
    create.mutate({ saleId, refundMethod, items });
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <p className="text-sm text-slate-600">{t('Invoice')} <strong dir="ltr">{sale.invoiceNumber}</strong> &middot; {formatMoney(sale.grandTotal)}</p>
      <table className="w-full text-start text-sm">
        <thead className="text-xs uppercase text-slate-500">
          <tr><th className="py-1">{t('Item')}</th><th className="py-1 text-end">{t('Available')}</th><th className="py-1">{t('Return qty')}</th><th className="py-1">{t('Reason')}</th><th className="py-1">{t('Restock')}</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {sale.items.map((i) => (
            <tr key={i.id}>
              <td className="py-1.5">{i.productName}</td>
              <td className="py-1.5 text-end">{formatNumber(available(i))}</td>
              <td className="py-1.5">
                <input type="number" min="0" max={available(i)} disabled={available(i) <= 0} aria-label={t('Return quantity for {name}', { name: i.productName })} value={qty[i.id] ?? ''} onChange={(e) => setQty((q) => ({ ...q, [i.id]: e.target.value }))} className="w-20 rounded border border-slate-300 px-2 py-1" />
              </td>
              <td className="py-1.5">
                <input aria-label={t('Reason for {name}', { name: i.productName })} value={reasons[i.id] ?? ''} onChange={(e) => setReasons((r) => ({ ...r, [i.id]: e.target.value }))} className="w-full rounded border border-slate-300 px-2 py-1" />
              </td>
              <td className="py-1.5 text-center">
                <input type="checkbox" aria-label={t('Restock {name}', { name: i.productName })} checked={!noRestock[i.id]} onChange={(e) => setNoRestock((r) => ({ ...r, [i.id]: !e.target.checked }))} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <SelectInput label={t('Refund method')} options={REFUND_METHODS} placeholder={t('Refund method')} value={refundMethod} onChange={(e) => setRefundMethod(e.target.value)} className="max-w-xs" />
      <div className="flex justify-between">
        {onBack ? <Button variant="secondary" onClick={onBack}>{t('Choose another invoice')}</Button> : <span />}
        <Button type="submit" disabled={create.isPending}>{t('Create return')}</Button>
      </div>
    </form>
  );
}

export default function NewReturnModal({ saleId: initialSaleId, onClose }) {
  const [saleId, setSaleId] = useState(initialSaleId || null);
  return (
    <Modal title={t('New sales return')} size="lg" onClose={onClose}>
      {saleId ? <ReturnForm saleId={saleId} onDone={onClose} onBack={() => setSaleId(null)} /> : <SalePicker onPick={setSaleId} />}
    </Modal>
  );
}
