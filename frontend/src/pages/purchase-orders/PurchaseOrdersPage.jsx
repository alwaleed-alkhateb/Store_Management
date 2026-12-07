import { useState } from 'react';
import { post } from '../../api/client';
import DataTable from '../../components/table/DataTable';
import Button from '../../components/ui/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import PageHeader from '../../components/ui/PageHeader';
import { Spinner } from '../../components/ui/States';
import { PAYMENT_STATUSES, PO_STATUSES, toOptions } from '../../config/options';
import { useAction, useOne } from '../../hooks/useApi';
import { isRTL, t } from '../../i18n';
import { humanize } from '../../utils/format';
import { ItemQuantitiesModal, PaymentModal } from './POActions';
import PurchaseOrderDetails from './PurchaseOrderDetails';
import PurchaseOrderForm from './PurchaseOrderForm';

/** Loads the full purchase order (with items) before rendering a dialog that needs it. */
function WithOrder({ id, children }) {
  const { data } = useOne(`/purchase-orders/${id}`);
  return data ? children(data) : <Spinner className="fixed inset-0 z-50 bg-white/50" />;
}

export default function PurchaseOrdersPage() {
  const [dialog, setDialog] = useState(null); // { type, id? }
  const close = () => setDialog(null);
  const transition = useAction(({ id, step }) => post(`/purchase-orders/${id}/${step}`), {
    success: (data) => {
      if (!data?.status) return t('Purchase order updated');
      const status = humanize(data.status);
      return t('Purchase order {status}', { status: isRTL() ? status : status.toLowerCase() });
    },
    onSuccess: close,
  });
  const open = (type, po) => () => setDialog({ type, id: po?.id });

  return (
    <>
      <PageHeader title={t('Purchase orders')}>
        <Button onClick={open('create')}>{t('New purchase order')}</Button>
      </PageHeader>
      <DataTable
        endpoint="/purchase-orders"
        searchPlaceholder={t('Search PO number...')}
        filters={[
          { name: 'supplierId', label: t('Supplier'), type: 'select', remote: { endpoint: '/suppliers' } },
          { name: 'status', label: t('Status'), type: 'select', options: toOptions(PO_STATUSES) },
          { name: 'paymentStatus', label: t('Payment'), type: 'select', options: toOptions(PAYMENT_STATUSES) },
          { name: 'from', label: t('From'), type: 'date' },
          { name: 'to', label: t('To'), type: 'date' },
        ]}
        columns={[
          { key: 'poNumber', label: t('PO #'), sortable: true },
          { key: 'createdAt', label: t('Date'), type: 'date', sortable: true },
          { key: 'supplier', label: t('Supplier'), render: (p) => p.supplier?.name || '-' },
          { key: 'status', label: t('Status'), type: 'badge' },
          { key: 'paymentStatus', label: t('Payment'), type: 'badge' },
          { key: 'totalAmount', label: t('Total'), type: 'money', sortable: true },
          { key: 'paidAmount', label: t('Paid'), type: 'money' },
        ]}
        rowActions={(po) => (
          <>
            <Button variant="secondary" size="sm" onClick={open('view', po)}>{t('View')}</Button>
            {po.status === 'draft' && (
              <>
                <Button variant="secondary" size="sm" onClick={open('edit', po)}>{t('Edit')}</Button>
                <Button size="sm" onClick={() => transition.mutate({ id: po.id, step: 'order' })}>{t('Order')}</Button>
              </>
            )}
            {['ordered', 'partially_received'].includes(po.status) && <Button size="sm" onClick={open('receive', po)}>{t('Receive')}</Button>}
            {['received', 'partially_received'].includes(po.status) && <Button variant="secondary" size="sm" onClick={open('return', po)}>{t('Return')}</Button>}
            {!['draft', 'cancelled'].includes(po.status) && po.paymentStatus !== 'paid' && <Button variant="secondary" size="sm" onClick={open('pay', po)}>{t('Pay')}</Button>}
            {['draft', 'ordered'].includes(po.status) && <Button variant="danger" size="sm" onClick={open('cancel', po)}>{t('Cancel')}</Button>}
          </>
        )}
      />

      {dialog?.type === 'create' && <PurchaseOrderForm onClose={close} />}
      {dialog?.type === 'edit' && <WithOrder id={dialog.id}>{(po) => <PurchaseOrderForm po={po} onClose={close} />}</WithOrder>}
      {dialog?.type === 'view' && <WithOrder id={dialog.id}>{(po) => <PurchaseOrderDetails po={po} onClose={close} />}</WithOrder>}
      {dialog?.type === 'receive' && <WithOrder id={dialog.id}>{(po) => <ItemQuantitiesModal po={po} mode="receive" onClose={close} />}</WithOrder>}
      {dialog?.type === 'return' && <WithOrder id={dialog.id}>{(po) => <ItemQuantitiesModal po={po} mode="return" onClose={close} />}</WithOrder>}
      {dialog?.type === 'pay' && <WithOrder id={dialog.id}>{(po) => <PaymentModal po={po} onClose={close} />}</WithOrder>}
      {dialog?.type === 'cancel' && (
        <ConfirmDialog
          danger
          title={t('Cancel purchase order')}
          message={t('Cancel this purchase order? This cannot be undone.')}
          confirmLabel={t('Cancel order')}
          busy={transition.isPending}
          onConfirm={() => transition.mutate({ id: dialog.id, step: 'cancel' })}
          onClose={close}
        />
      )}
    </>
  );
}
