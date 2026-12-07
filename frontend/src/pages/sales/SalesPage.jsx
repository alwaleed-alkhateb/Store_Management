import { t } from '../../i18n';
import { useState } from 'react';
import DataTable from '../../components/table/DataTable';
import Button from '../../components/ui/Button';
import PageHeader from '../../components/ui/PageHeader';
import { PAYMENT_METHODS, SALE_STATUSES, toOptions } from '../../config/options';
import { useAuth } from '../../context/AuthContext';
import { MANAGEMENT } from '../../utils/roles';
import SaleDetails from './SaleDetails';
import { salesColumns } from './salesColumns';

export default function SalesPage() {
  const { hasRole } = useAuth();
  const [selected, setSelected] = useState(null);
  const filters = [
    { name: 'from', label: t('From'), type: 'date' },
    { name: 'to', label: t('To'), type: 'date' },
    { name: 'paymentMethod', label: t('Payment'), type: 'select', options: toOptions(PAYMENT_METHODS) },
    { name: 'status', label: t('Status'), type: 'select', options: toOptions(SALE_STATUSES) },
    ...(hasRole(MANAGEMENT) ? [{ name: 'cashierId', label: t('Cashier'), type: 'select', remote: { endpoint: '/users' } }] : []),
  ];

  return (
    <>
      <PageHeader title={t('Sales / Invoices')} />
      <DataTable
        endpoint="/sales"
        columns={salesColumns}
        filters={filters}
        searchPlaceholder={t('Search invoice number...')}
        onRowClick={(sale) => setSelected(sale.id)}
        rowActions={(sale) => <Button variant="secondary" size="sm" onClick={() => setSelected(sale.id)}>{t('Details')}</Button>}
      />
      {selected && <SaleDetails saleId={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
