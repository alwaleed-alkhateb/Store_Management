import DataTable from '../../components/table/DataTable';
import PageHeader from '../../components/ui/PageHeader';
import { MOVEMENT_TYPES, toOptions } from '../../config/options';
import { t } from '../../i18n';
import { formatNumber } from '../../utils/format';

export default function StockMovementsPage() {
  return (
    <>
      <PageHeader title={t('Stock movements')} />
      <DataTable
        endpoint="/stock-movements"
        searchable={false}
        filters={[
          { name: 'productId', label: t('Product'), type: 'select', remote: { endpoint: '/products' } },
          { name: 'type', label: t('Type'), type: 'select', options: toOptions(MOVEMENT_TYPES) },
          { name: 'from', label: t('From'), type: 'date' },
          { name: 'to', label: t('To'), type: 'date' },
        ]}
        columns={[
          { key: 'createdAt', label: t('Date'), type: 'datetime', sortable: true },
          { key: 'product', label: t('Product'), render: (m) => m.product?.name || '-' },
          { key: 'type', label: t('Type'), type: 'badge' },
          { key: 'quantity', label: t('Qty'), render: (m) => <span className={m.quantity < 0 ? 'text-red-600' : 'text-emerald-600'}>{m.quantity > 0 ? '+' : ''}{formatNumber(m.quantity)}</span> },
          { key: 'quantityBefore', label: t('Before'), type: 'number' },
          { key: 'quantityAfter', label: t('After'), type: 'number' },
          { key: 'reason', label: t('Reason') },
          { key: 'createdBy', label: t('By'), render: (m) => m.createdBy?.name || '-' },
        ]}
      />
    </>
  );
}
