import { t } from '../../i18n';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { post } from '../../api/client';
import DataTable from '../../components/table/DataTable';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Modal from '../../components/ui/Modal';
import PageHeader from '../../components/ui/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { useAction } from '../../hooks/useApi';
import { MANAGEMENT } from '../../utils/roles';
import { formatMoney, formatNumber, humanize } from '../../utils/format';
import NewReturnModal from './NewReturnModal';

function ReturnDetails({ ret, onClose }) {
  return (
    <Modal title={t('Return {number}', { number: ret.returnNumber })} size="md" onClose={onClose}>
      <p className="mb-3 text-sm text-slate-600">
        {t('Invoice')} <span dir="ltr">{ret.sale?.invoiceNumber}</span> &middot; <Badge value={ret.status} /> &middot; {t('Refund')} {formatMoney(ret.refundAmount)} ({humanize(ret.refundMethod)})
      </p>
      <table className="w-full text-start text-sm">
        <thead className="text-xs uppercase text-slate-500"><tr><th className="py-1">{t('Item')}</th><th className="py-1 text-end">{t('Qty')}</th><th className="py-1 text-end">{t('Price')}</th><th className="py-1">{t('Reason')}</th><th className="py-1">{t('Restock')}</th></tr></thead>
        <tbody className="divide-y divide-slate-100">
          {ret.items.map((i) => (
            <tr key={i.id}>
              <td className="py-1.5">{i.productName}</td>
              <td className="py-1.5 text-end">{formatNumber(i.quantity)}</td>
              <td className="py-1.5 text-end">{formatMoney(i.unitPrice)}</td>
              <td className="py-1.5">{i.reason || '-'}</td>
              <td className="py-1.5">{i.restock ? t('Yes') : t('No')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Modal>
  );
}

export default function SalesReturnsPage() {
  const { hasRole } = useAuth();
  const [params, setParams] = useSearchParams();
  const [creating, setCreating] = useState(params.has('saleId'));
  const [viewing, setViewing] = useState(null);
  const [decision, setDecision] = useState(null); // { ret, action }

  const decide = useAction(({ ret, action }) => post(`/sales-returns/${ret.id}/${action}`), {
    success: (data) => (data?.status ? t('Return {status}', { status: humanize(data.status).toLowerCase() }) : t('Return updated')),
    onSuccess: () => setDecision(null),
  });
  const canDecide = hasRole(MANAGEMENT);

  return (
    <>
      <PageHeader title={t('Sales returns')}>
        <Button onClick={() => setCreating(true)}>{t('New return')}</Button>
      </PageHeader>
      <DataTable
        endpoint="/sales-returns"
        searchable={false}
        filters={[
          { name: 'status', label: t('Status'), type: 'select', options: [{ value: 'pending', label: t('Pending') }, { value: 'approved', label: t('Approved') }, { value: 'rejected', label: t('Rejected') }] },
          { name: 'from', label: t('From'), type: 'date' },
          { name: 'to', label: t('To'), type: 'date' },
        ]}
        columns={[
          { key: 'returnNumber', label: t('Return #') },
          { key: 'createdAt', label: t('Date'), type: 'datetime', sortable: true },
          { key: 'sale', label: t('Invoice'), render: (r) => r.sale?.invoiceNumber || '-' },
          { key: 'refundAmount', label: t('Refund'), type: 'money' },
          { key: 'refundMethod', label: t('Method'), type: 'badge' },
          { key: 'status', label: t('Status'), type: 'badge' },
          { key: 'createdBy', label: t('By'), render: (r) => r.createdBy?.name || '-' },
        ]}
        rowActions={(ret) => (
          <>
            <Button variant="secondary" size="sm" onClick={() => setViewing(ret)}>{t('View')}</Button>
            {canDecide && ret.status === 'pending' && (
              <>
                <Button size="sm" onClick={() => setDecision({ ret, action: 'approve' })}>{t('Approve')}</Button>
                <Button variant="danger" size="sm" onClick={() => setDecision({ ret, action: 'reject' })}>{t('Reject')}</Button>
              </>
            )}
          </>
        )}
      />
      {creating && <NewReturnModal saleId={params.get('saleId')} onClose={() => { setCreating(false); setParams({}); }} />}
      {viewing && <ReturnDetails ret={viewing} onClose={() => setViewing(null)} />}
      {decision && (
        <ConfirmDialog
          danger={decision.action === 'reject'}
          title={t('{action} return', { action: humanize(decision.action) })}
          message={t('{action} return {number} ({amount})?', { action: humanize(decision.action), number: decision.ret.returnNumber, amount: formatMoney(decision.ret.refundAmount) })}
          confirmLabel={humanize(decision.action)}
          busy={decide.isPending}
          onConfirm={() => decide.mutate(decision)}
          onClose={() => setDecision(null)}
        />
      )}
    </>
  );
}
