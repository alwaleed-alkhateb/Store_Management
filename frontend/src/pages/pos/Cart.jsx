import { t } from '../../i18n';
import { TextInput } from '../../components/forms/Field';
import Button from '../../components/ui/Button';
import { formatMoney } from '../../utils/format';
import CustomerPicker from './CustomerPicker';

function TotalRow({ label, value, strong }) {
  return (
    <div className={`flex justify-between ${strong ? 'text-lg font-bold text-slate-900' : 'text-sm text-slate-600'}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

export default function Cart({ pos, totals, onPay, onHold }) {
  const { cart } = pos;
  const empty = cart.lines.length === 0;

  return (
    <div className="flex min-h-0 flex-col rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 p-3"><CustomerPicker customer={cart.customer} onChange={pos.setCustomer} /></div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {empty && <p className="py-10 text-center text-sm text-slate-500">{t('Cart is empty. Scan or pick a product.')}</p>}
        <ul className="divide-y divide-slate-100">
          {cart.lines.map((l) => (
            <li key={l.productId} className="p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{l.name}</p>
                  <p className="text-xs text-slate-500">{t('{price} each', { price: formatMoney(l.price) })}</p>
                </div>
                <button type="button" aria-label={t('Remove {name}', { name: l.name })} onClick={() => pos.remove(l.productId)} className="text-lg leading-none text-slate-400 hover:text-red-600">&times;</button>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <div className="flex items-center">
                  <button type="button" aria-label={t('Decrease quantity')} onClick={() => (l.quantity <= 1 ? pos.remove(l.productId) : pos.setQuantity(l.productId, l.quantity - 1))} className="h-8 w-8 rounded-s border border-slate-300 hover:bg-slate-50">-</button>
                  <input
                    type="number"
                    min="1"
                    aria-label={t('Quantity of {name}', { name: l.name })}
                    value={l.quantity}
                    onChange={(e) => pos.setQuantity(l.productId, e.target.value)}
                    className="h-8 w-14 border-y border-slate-300 text-center text-sm"
                  />
                  <button type="button" aria-label={t('Increase quantity')} onClick={() => pos.setQuantity(l.productId, l.quantity + 1)} className="h-8 w-8 rounded-e border border-slate-300 hover:bg-slate-50">+</button>
                </div>
                <label className="flex items-center gap-1 text-xs text-slate-500">
                  {t('Disc.')}
                  <input
                    type="number"
                    min="0"
                    aria-label={t('Discount amount for {name}', { name: l.name })}
                    value={l.discount || ''}
                    placeholder="0"
                    onChange={(e) => pos.setDiscount(l.productId, e.target.value)}
                    className="h-8 w-16 rounded border border-slate-300 px-1 text-end text-sm"
                  />
                </label>
                <span className="w-20 text-end text-sm font-semibold">{formatMoney(l.price * l.quantity - l.discount)}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-2 border-t border-slate-200 p-3">
        <TextInput
          label={t('Invoice discount')}
          type="number"
          min="0"
          value={cart.invoiceDiscount || ''}
          placeholder="0"
          onChange={(e) => pos.setInvoiceDiscount(e.target.value)}
        />
        <TotalRow label={t('Subtotal')} value={formatMoney(totals.subtotal)} />
        <TotalRow label={t('Discount')} value={`-${formatMoney(totals.discount)}`} />
        <TotalRow label={t('Tax (estimate)')} value={formatMoney(totals.tax)} />
        <TotalRow label={t('Total')} value={formatMoney(totals.grandTotal)} strong />
        <div className="grid grid-cols-3 gap-2 pt-1">
          <Button variant="secondary" disabled={empty} onClick={onHold}>{t('Hold (F8)')}</Button>
          <Button variant="ghost" disabled={empty} onClick={pos.clear}>{t('Clear')}</Button>
          <Button disabled={empty} onClick={onPay}>{t('Pay (F4)')}</Button>
        </div>
      </div>
    </div>
  );
}
