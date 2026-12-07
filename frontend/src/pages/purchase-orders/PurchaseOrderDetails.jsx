import PrintPortal from '../../components/print/PrintPortal';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Detail from '../../components/ui/Detail';
import Modal from '../../components/ui/Modal';
import { useSettings } from '../../context/SettingsContext';
import { t } from '../../i18n';
import { formatDate, formatMoney, formatNumber } from '../../utils/format';

function Body({ po }) {
  return (
    <>
      <dl className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Detail label={t('Supplier')}>{po.supplier?.name}</Detail>
        <Detail label={t('Status')}><Badge value={po.status} /></Detail>
        <Detail label={t('Payment')}><Badge value={po.paymentStatus} /></Detail>
        <Detail label={t('Expected')}>{formatDate(po.expectedDate)}</Detail>
        <Detail label={t('Created by')}>{po.createdBy?.name}</Detail>
        <Detail label={t('Created on')}>{formatDate(po.createdAt)}</Detail>
        <Detail label={t('Received')}>{po.receivedAt ? formatDate(po.receivedAt) : '-'}</Detail>
        <Detail label={t('Notes')}>{po.notes}</Detail>
      </dl>
      <table className="w-full text-start text-sm">
        <thead className="text-xs uppercase text-slate-500">
          <tr><th className="py-1">{t('Product')}</th><th className="py-1">{t('SKU')}</th><th className="py-1 text-end">{t('Qty')}</th><th className="py-1 text-end">{t('Received')}</th><th className="py-1 text-end">{t('Unit cost')}</th><th className="py-1 text-end">{t('Total')}</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {po.items.map((i) => (
            <tr key={i.id}>
              <td className="py-1.5">{i.product?.name}</td>
              <td className="py-1.5" dir="ltr">{i.product?.sku}</td>
              <td className="py-1.5 text-end">{formatNumber(i.quantity)}</td>
              <td className="py-1.5 text-end">{formatNumber(i.receivedQuantity)}</td>
              <td className="py-1.5 text-end">{formatMoney(i.unitCost)}</td>
              <td className="py-1.5 text-end">{formatMoney(i.quantity * i.unitCost)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4 ms-auto w-64 space-y-0.5 text-end text-sm">
        <p>{t('Subtotal')}: {formatMoney(po.subtotal)}</p>
        <p>{t('Tax')}: {formatMoney(po.taxAmount)}</p>
        <p>{t('Shipping')}: {formatMoney(po.shippingCost)}</p>
        <p className="text-base font-bold">{t('Total')}: {formatMoney(po.totalAmount)}</p>
        <p>{t('Paid')}: {formatMoney(po.paidAmount)}</p>
      </div>
    </>
  );
}

export default function PurchaseOrderDetails({ po, onClose }) {
  const { storeName } = useSettings();
  return (
    <Modal
      title={t('Purchase order {number}', { number: po.poNumber })}
      size="lg"
      onClose={onClose}
      footer={<><Button variant="secondary" onClick={() => window.print()}>{t('Print')}</Button><Button onClick={onClose}>{t('Close')}</Button></>}
    >
      <Body po={po} />
      <PrintPortal>
        <div className="p-4 text-black">
          <h1 className="text-xl font-bold">{storeName}</h1>
          <h2 className="mb-4 text-lg">{t('Purchase order {number}', { number: po.poNumber })}</h2>
          <Body po={po} />
        </div>
      </PrintPortal>
    </Modal>
  );
}
