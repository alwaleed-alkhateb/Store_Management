import { useState } from 'react';
import toast from 'react-hot-toast';
import { post } from '../../api/client';
import { TextInput } from '../../components/forms/Field';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { useAction } from '../../hooks/useApi';
import { t } from '../../i18n';
import { formatMoney, formatNumber, round2 } from '../../utils/format';

/** Receive (mode "receive") or return to supplier (mode "return"): choose a quantity per item. */
export function ItemQuantitiesModal({ po, mode, onClose }) {
  const receiving = mode === 'receive';
  const maxFor = (item) => (receiving ? item.quantity - item.receivedQuantity : item.receivedQuantity);
  const [qty, setQty] = useState(() => Object.fromEntries(po.items.map((i) => [i.id, receiving ? String(maxFor(i)) : ''])));
  const [reason, setReason] = useState('');
  const action = useAction((body) => post(`/purchase-orders/${po.id}/${mode}`, body), {
    success: receiving ? t('Goods received') : t('Return recorded'),
    onSuccess: onClose,
  });

  const submit = (e) => {
    e.preventDefault();
    const items = po.items.filter((i) => Number(qty[i.id]) > 0).map((i) => ({ itemId: i.id, quantity: Number(qty[i.id]) }));
    const over = po.items.find((i) => Number(qty[i.id]) > maxFor(i));
    if (over) return toast.error(t('Maximum for {name} is {max}', { name: over.product?.name, max: formatNumber(maxFor(over)) }));
    if (!items.length) return toast.error(t('Enter a quantity for at least one item'));
    action.mutate(receiving ? { items } : { reason: reason || undefined, items });
  };

  return (
    <Modal
      title={`${receiving ? t('Receive goods') : t('Return to supplier')} - ${po.poNumber}`}
      size="lg"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button>
          <Button type="submit" form="po-qty" disabled={action.isPending}>{receiving ? t('Receive') : t('Return')}</Button>
        </>
      }
    >
      <form id="po-qty" onSubmit={submit} noValidate>
        <table className="w-full text-start text-sm">
          <thead className="text-xs uppercase text-slate-500">
            <tr><th className="py-1">{t('Product')}</th><th className="py-1 text-end">{t('Ordered')}</th><th className="py-1 text-end">{t('Received')}</th><th className="py-1 text-end">{receiving ? t('Receive now') : t('Return qty')}</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {po.items.map((i) => (
              <tr key={i.id}>
                <td className="py-1.5">{i.product?.name}</td>
                <td className="py-1.5 text-end">{formatNumber(i.quantity)}</td>
                <td className="py-1.5 text-end">{formatNumber(i.receivedQuantity)}</td>
                <td className="py-1.5 text-end">
                  <input
                    type="number"
                    min="0"
                    max={maxFor(i)}
                    disabled={maxFor(i) <= 0}
                    aria-label={t('Quantity for {name}', { name: i.product?.name })}
                    value={qty[i.id]}
                    onChange={(e) => setQty((q) => ({ ...q, [i.id]: e.target.value }))}
                    className="w-24 rounded border border-slate-300 px-2 py-1 text-end"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!receiving && <TextInput className="mt-3" label={t('Reason')} value={reason} onChange={(e) => setReason(e.target.value)} />}
      </form>
    </Modal>
  );
}

export function PaymentModal({ po, onClose }) {
  const remaining = round2(po.totalAmount - po.paidAmount);
  const [amount, setAmount] = useState(String(remaining));
  const [error, setError] = useState('');
  const pay = useAction((body) => post(`/purchase-orders/${po.id}/payments`, body), { success: t('Payment recorded'), onSuccess: onClose });

  const submit = (e) => {
    e.preventDefault();
    const value = Number(amount);
    if (!(value > 0)) return setError(t('Enter an amount greater than zero'));
    if (value > remaining) return setError(t('The amount cannot exceed the remaining {amount}', { amount: formatMoney(remaining) }));
    pay.mutate({ amount: value });
  };

  return (
    <Modal
      title={`${t('Record payment')} - ${po.poNumber}`}
      size="sm"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button>
          <Button type="submit" form="po-pay" disabled={pay.isPending}>{t('Record payment')}</Button>
        </>
      }
    >
      <form id="po-pay" onSubmit={submit} noValidate>
        <p className="mb-3 text-sm text-slate-600">{t('Total')} {formatMoney(po.totalAmount)} &middot; {t('Paid')} {formatMoney(po.paidAmount)} &middot; {t('Remaining')} {formatMoney(remaining)}</p>
        <TextInput label={t('Amount')} type="number" min="0" step="any" required error={error} value={amount} onChange={(e) => { setAmount(e.target.value); setError(''); }} />
      </form>
    </Modal>
  );
}
