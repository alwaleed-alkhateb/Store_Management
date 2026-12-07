import { t } from '../../i18n';
import { useState } from 'react';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { SelectInput, TextInput } from '../../components/forms/Field';
import { PAYMENT_METHODS, toOptions } from '../../config/options';
import { formatMoney, humanize, round2 } from '../../utils/format';

const SINGLE = ['cash', 'card', 'wallet'];
const SPLIT_METHODS = toOptions(['cash', 'card', 'wallet']);

export default function PaymentModal({ total, customer, busy, onSubmit, onClose }) {
  const [method, setMethod] = useState('cash');
  const [paid, setPaid] = useState(String(total));
  const [rows, setRows] = useState([{ method: 'cash', amount: String(total) }]);

  const mixedTotal = round2(rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0));
  const amountPaid = method === 'mixed' ? mixedTotal : Number(paid) || 0;
  const change = method === 'cash' || method === 'mixed' ? Math.max(round2(amountPaid - total), 0) : 0;
  const shortBy = round2(total - amountPaid);

  const needsCustomer = method === 'credit' && !customer;
  const invalid = needsCustomer || (method !== 'credit' && amountPaid <= 0) || (method === 'mixed' && rows.some((r) => !(Number(r.amount) > 0)));

  const changeMethod = (next) => {
    setMethod(next);
    setPaid(next === 'credit' ? '0' : String(total));
  };
  const updateRow = (index, patchRow) => setRows((rs) => rs.map((r, i) => (i === index ? { ...r, ...patchRow } : r)));

  const submit = (e) => {
    e.preventDefault();
    if (invalid) return;
    onSubmit({
      paymentMethod: method,
      amountPaid,
      ...(method === 'mixed' && { payments: rows.map((r) => ({ method: r.method, amount: Number(r.amount) })) }),
    });
  };

  return (
    <Modal
      title={t('Payment')}
      size="sm"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button>
          <Button type="submit" form="pay-form" disabled={invalid || busy}>{busy ? t('Processing...') : t('Complete sale')}</Button>
        </>
      }
    >
      <form id="pay-form" onSubmit={submit} className="space-y-4">
        <p className="text-center text-3xl font-bold text-slate-900">{formatMoney(total)}</p>
        <div className="grid grid-cols-5 gap-1" role="group" aria-label={t('Payment method')}>
          {PAYMENT_METHODS.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={method === m}
              onClick={() => changeMethod(m)}
              className={`rounded-md py-2 text-xs font-medium capitalize ${method === m ? 'bg-accent-600 text-white' : 'border border-slate-300 hover:bg-slate-50'}`}
            >
              {humanize(m)}
            </button>
          ))}
        </div>

        {(SINGLE.includes(method) || method === 'credit') && (
          <TextInput
            label={method === 'credit' ? t('Paid now (rest goes on the customer balance)') : t('Amount paid')}
            type="number"
            min="0"
            step="any"
            autoFocus
            value={paid}
            onChange={(e) => setPaid(e.target.value)}
          />
        )}

        {method === 'mixed' && (
          <div className="space-y-2">
            {rows.map((r, i) => (
              <div key={i} className="flex items-end gap-2">
                <SelectInput label={i === 0 ? t('Method') : undefined} aria-label={t('Payment method')} className="w-32" options={SPLIT_METHODS} placeholder={t('Method')} value={r.method} onChange={(e) => updateRow(i, { method: e.target.value })} />
                <TextInput label={i === 0 ? t('Amount') : undefined} aria-label={t('Amount')} className="flex-1" type="number" min="0" step="any" value={r.amount} onChange={(e) => updateRow(i, { amount: e.target.value })} />
                {rows.length > 1 && <Button variant="ghost" size="sm" aria-label={t('Remove payment')} onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}>&times;</Button>}
              </div>
            ))}
            <Button variant="secondary" size="sm" onClick={() => setRows((rs) => [...rs, { method: 'card', amount: '' }])}>{t('Add payment')}</Button>
          </div>
        )}

        {needsCustomer && <p className="text-sm text-red-600">{t('Select a customer to sell on credit.')}</p>}
        <div className="space-y-1 text-sm">
          <div className="flex justify-between"><span>{t('Paid')}</span><strong>{formatMoney(amountPaid)}</strong></div>
          {change > 0 && <div className="flex justify-between text-emerald-700"><span>{t('Change')}</span><strong>{formatMoney(change)}</strong></div>}
          {shortBy > 0 && method !== 'credit' && <div className="flex justify-between text-amber-700"><span>{t('Remaining')}</span><strong>{formatMoney(shortBy)}</strong></div>}
          {method === 'credit' && shortBy > 0 && <div className="flex justify-between text-amber-700"><span>{t('On credit')}</span><strong>{formatMoney(shortBy)}</strong></div>}
        </div>
      </form>
    </Modal>
  );
}
