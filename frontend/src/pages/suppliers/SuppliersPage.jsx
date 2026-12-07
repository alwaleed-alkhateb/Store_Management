import { useState } from 'react';
import CrudPage from '../../components/crud/CrudPage';
import DataTable from '../../components/table/DataTable';
import Button from '../../components/ui/Button';
import Detail from '../../components/ui/Detail';
import Modal from '../../components/ui/Modal';
import { Spinner } from '../../components/ui/States';
import { supplierConfig } from '../../config/crud';
import { useOne } from '../../hooks/useApi';
import { t } from '../../i18n';
import { formatMoney } from '../../utils/format';

function SupplierDetails({ supplier, onClose }) {
  const { data } = useOne(`/suppliers/${supplier.id}`);
  const s = data || supplier;
  return (
    <Modal title={s.name} size="xl" onClose={onClose}>
      {!data && <Spinner className="py-4" />}
      <dl className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Detail label={t('Balance owed')}><span className="font-semibold">{formatMoney(s.balance)}</span></Detail>
        <Detail label={t('Contact')}>{s.contactPerson}</Detail>
        <Detail label={t('Phone')}><span dir="ltr">{s.phone}</span></Detail>
        <Detail label={t('Email')}><span dir="ltr">{s.email}</span></Detail>
        <Detail label={t('Tax number')}>{s.taxNumber}</Detail>
        <Detail label={t('Address')}>{s.address}</Detail>
        <Detail label={t('Notes')}>{s.notes}</Detail>
      </dl>
      <h3 className="mb-2 font-semibold">{t('Purchase history')}</h3>
      <DataTable
        endpoint={`/suppliers/${supplier.id}/purchases`}
        searchable={false}
        columns={[
          { key: 'poNumber', label: t('PO #') },
          { key: 'createdAt', label: t('Date'), type: 'date', sortable: true },
          { key: 'status', label: t('Status'), type: 'badge' },
          { key: 'paymentStatus', label: t('Payment'), type: 'badge' },
          { key: 'totalAmount', label: t('Total'), type: 'money' },
          { key: 'paidAmount', label: t('Paid'), type: 'money' },
        ]}
      />
    </Modal>
  );
}

export default function SuppliersPage() {
  const [selected, setSelected] = useState(null);
  return (
    <>
      <CrudPage config={supplierConfig} rowActions={(row) => <Button variant="secondary" size="sm" onClick={() => setSelected(row)}>{t('Details')}</Button>} />
      {selected && <SupplierDetails supplier={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
