import { t } from '../../i18n';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { post } from '../../api/client';
import FormModal from '../../components/forms/FormModal';
import ReceiptModal from '../../components/print/ReceiptModal';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Detail from '../../components/ui/Detail';
import Modal from '../../components/ui/Modal';
import { ErrorState, Spinner } from '../../components/ui/States';
import { useAuth } from '../../context/AuthContext';
import { useOne } from '../../hooks/useApi';
import { ADMIN, MANAGER } from '../../utils/roles';
import { formatDateTime, formatMoney, formatNumber, humanize } from '../../utils/format';

const voidFields = () => [{ name: 'reason', label: t('Reason'), type: 'textarea', required: true, minLength: 3, full: true }];

/** Managers may only void sales created today; admins any day. The server enforces the same rule. */
const canVoid = (user, sale) => {
  if (sale.status === 'voided' || sale.status === 'returned') return false;
  if (user.role === ADMIN) return true;
  return user.role === MANAGER && new Date(sale.createdAt).toDateString() === new Date().toDateString();
};

export default function SaleDetails({ saleId, onClose }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: sale, isLoading, error } = useOne(`/sales/${saleId}`);
  const [dialog, setDialog] = useState(null);

  if (dialog === 'receipt') return <ReceiptModal sale={sale} onClose={() => setDialog(null)} />;
  if (dialog === 'void') {
    return (
      <FormModal
        title={t('Void {invoice}', { invoice: sale.invoiceNumber })}
        size="sm"
        fields={voidFields()}
        initial={{ reason: '' }}
        submitLabel={t('Void sale')}
        successMessage={t('Sale voided')}
        onSubmit={(payload) => post(`/sales/${saleId}/void`, payload)}
        onSuccess={onClose}
        onClose={() => setDialog(null)}
      />
    );
  }

  return (
    <Modal
      title={sale ? t('Invoice {number}', { number: sale.invoiceNumber }) : t('Invoice')}
      size="lg"
      onClose={onClose}
      footer={sale && (
        <>
          <Button variant="secondary" onClick={() => setDialog('receipt')}>{t('Print receipt')}</Button>
          {sale.status !== 'voided' && <Button variant="secondary" onClick={() => navigate(`/sales-returns?saleId=${sale.id}`)}>{t('Create return')}</Button>}
          {canVoid(user, sale) && <Button variant="danger" onClick={() => setDialog('void')}>{t('Void')}</Button>}
        </>
      )}
    >
      {isLoading && <Spinner />}
      {error && <ErrorState error={error} />}
      {sale && (
        <>
          <dl className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Detail label={t('Date')}>{formatDateTime(sale.createdAt)}</Detail>
            <Detail label={t('Cashier')}>{sale.cashier?.name}</Detail>
            <Detail label={t('Customer')}>{sale.customer?.name || t('Walk-in')}</Detail>
            <Detail label={t('Status')}><Badge value={sale.status} /></Detail>
            {sale.voidReason && <Detail label={t('Void reason')}>{sale.voidReason}</Detail>}
            {sale.notes && <Detail label={t('Notes')}>{sale.notes}</Detail>}
          </dl>
          <table className="w-full text-start text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr><th className="py-1">{t('Item')}</th><th className="py-1 text-end">{t('Qty')}</th><th className="py-1 text-end">{t('Price')}</th><th className="py-1 text-end">{t('Discount')}</th><th className="py-1 text-end">{t('Returned')}</th><th className="py-1 text-end">{t('Total')}</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sale.items.map((i) => (
                <tr key={i.id}>
                  <td className="py-1.5">{i.productName}</td>
                  <td className="py-1.5 text-end">{formatNumber(i.quantity)}</td>
                  <td className="py-1.5 text-end">{formatMoney(i.unitPrice)}</td>
                  <td className="py-1.5 text-end">{formatMoney(i.discount)}</td>
                  <td className="py-1.5 text-end">{formatNumber(i.returnedQuantity)}</td>
                  <td className="py-1.5 text-end">{formatMoney(i.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="text-sm">
              <p className="mb-1 font-semibold">{t('Payments')}</p>
              {(sale.payments || []).map((p) => <p key={p.id}>{humanize(p.method)}: {formatMoney(p.amount)}</p>)}
              <p>{t('Paid')}: {formatMoney(sale.amountPaid)} &middot; {t('Change')}: {formatMoney(sale.change)}</p>
            </div>
            <div className="space-y-0.5 text-end text-sm">
              <p>{t('Subtotal')}: {formatMoney(sale.subtotal)}</p>
              <p>{t('Discount')}: {formatMoney(sale.discountTotal)}</p>
              <p>{t('Tax')}: {formatMoney(sale.taxTotal)}</p>
              <p className="text-lg font-bold">{t('Total')}: {formatMoney(sale.grandTotal)}</p>
            </div>
          </div>
        </>
      )}
    </Modal>
  );
}
