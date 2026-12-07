import { t } from '../../i18n';
import { isRTL } from '../../i18n';
import { useSettings } from '../../context/SettingsContext';
import { formatDateTime, formatMoney, formatNumber, humanize } from '../../utils/format';

function Row({ label, value, bold }) {
  return (
    <div className={`flex justify-between ${bold ? 'text-sm font-bold' : ''}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

/** Thermal-style (80mm) receipt. Totals come from the server's sale record. */
export default function Receipt({ sale }) {
  const s = useSettings();
  return (
    <div dir={isRTL() ? 'rtl' : 'ltr'} className="mx-auto w-[80mm] bg-white p-3 font-mono text-xs leading-snug text-black">
      <div className="text-center">
        {s.logo && <img src={s.logo} alt="" className="mx-auto mb-1 max-h-14" />}
        <p className="text-sm font-bold">{s.storeName}</p>
        {s.address && <p>{s.address}</p>}
        {s.phone && <p>{t('Tel')}: <bdi>{s.phone}</bdi></p>}
        {s.taxNumber && <p>{t('Tax no')}: <bdi>{s.taxNumber}</bdi></p>}
      </div>
      <hr className="my-2 border-dashed border-black" />
      <p>{t('Invoice')}: <bdi>{sale.invoiceNumber}</bdi></p>
      <p>{t('Date')}: {formatDateTime(sale.createdAt)}</p>
      {sale.cashier && <p>{t('Cashier')}: {sale.cashier.name}</p>}
      {sale.customer && <p>{t('Customer')}: {sale.customer.name}</p>}
      <hr className="my-2 border-dashed border-black" />
      {sale.items.map((item) => (
        <div key={item.id || item.productId} className="mb-1">
          <p>{item.productName}</p>
          <Row label={<bdi>{`${formatNumber(item.quantity)} x ${formatMoney(item.unitPrice)}`}</bdi>} value={formatMoney(item.total)} />
          {item.discount > 0 && <Row label={t('Discount')} value={`-${formatMoney(item.discount)}`} />}
        </div>
      ))}
      <hr className="my-2 border-dashed border-black" />
      <Row label={t('Subtotal')} value={formatMoney(sale.subtotal)} />
      {sale.discountTotal > 0 && <Row label={t('Discount')} value={`-${formatMoney(sale.discountTotal)}`} />}
      <Row label={t('Tax')} value={formatMoney(sale.taxTotal)} />
      <Row label={t('TOTAL')} value={formatMoney(sale.grandTotal)} bold />
      <hr className="my-2 border-dashed border-black" />
      {(sale.payments?.length ? sale.payments : [{ method: sale.paymentMethod, amount: sale.amountPaid }]).map((p, i) => (
        <Row key={p.id || i} label={humanize(p.method)} value={formatMoney(p.amount)} />
      ))}
      <Row label={t('Paid')} value={formatMoney(sale.amountPaid)} />
      {sale.change > 0 && <Row label={t('Change')} value={formatMoney(sale.change)} />}
      {sale.status === 'voided' && <p className="mt-2 text-center font-bold">{t('*** VOIDED ***')}</p>}
      {s.receiptFooter && <p className="mt-3 text-center">{s.receiptFooter}</p>}
    </div>
  );
}
