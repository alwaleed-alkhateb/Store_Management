import { t } from '../../i18n';
export const salesColumns = [
  { key: 'invoiceNumber', label: t('Invoice'), sortable: true },
  { key: 'createdAt', label: t('Date'), type: 'datetime', sortable: true },
  { key: 'customer', label: t('Customer'), render: (s) => s.customer?.name || t('Walk-in') },
  { key: 'cashier', label: t('Cashier'), render: (s) => s.cashier?.name || '-' },
  { key: 'paymentMethod', label: t('Payment'), type: 'badge' },
  { key: 'grandTotal', label: t('Total'), type: 'money', sortable: true },
  { key: 'status', label: t('Status'), type: 'badge' },
];
