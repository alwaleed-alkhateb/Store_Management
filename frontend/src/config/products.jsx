import { ALL, MANAGEMENT } from '../utils/roles';
import { ACTIVE_OPTIONS, UNITS, toOptions } from './options';
import Badge from '../components/ui/Badge';
import { t } from '../i18n';
import { formatNumber } from '../utils/format';

export const lowStock = (p) => p.quantity <= p.reorderLevel;

export const productConfig = {
  title: 'Products',
  entity: 'Product',
  endpoint: '/products',
  initialSort: 'name',
  size: 'lg',
  searchPlaceholder: 'Search name, SKU or barcode...',
  createRoles: ALL,
  editRoles: MANAGEMENT,
  deleteRoles: MANAGEMENT,
  filters: [
    { name: 'categoryId', label: 'Category', type: 'select', remote: { endpoint: '/categories' } },
    { name: 'brandId', label: 'Brand', type: 'select', remote: { endpoint: '/brands' } },
    { name: 'supplierId', label: 'Supplier', type: 'select', remote: { endpoint: '/suppliers' } },
    { name: 'active', label: 'Status', type: 'select', options: ACTIVE_OPTIONS },
    { name: 'lowStock', label: 'Low stock', type: 'select', options: [{ value: 'true', label: 'Low stock only' }] },
    { name: 'outOfStock', label: 'Out of stock', type: 'select', options: [{ value: 'true', label: 'Out of stock only' }] },
  ],
  columns: [
    { key: 'imageCover', label: '', type: 'image' },
    { key: 'name', label: 'Name', sortable: true },
    { key: 'sku', label: 'SKU', sortable: true },
    { key: 'category', label: 'Category', render: (p) => p.category?.name || '-' },
    { key: 'brand', label: 'Brand', render: (p) => p.brand?.name || '-' },
    { key: 'costPrice', label: 'Cost', type: 'money', sortable: true },
    { key: 'sellingPrice', label: 'Price', type: 'money', sortable: true },
    {
      key: 'quantity',
      label: 'Stock',
      sortable: true,
      render: (p) => <span className={lowStock(p) ? 'font-semibold text-red-600' : ''}>{formatNumber(p.quantity)}</span>,
    },
    { key: 'active', label: 'Status', render: (p) => <Badge value={p.active}>{p.active ? t('Active') : t('Inactive')}</Badge> },
  ],
  fields: [
    { name: 'name', label: 'Name', required: true, minLength: 2 },
    { name: 'sku', label: 'SKU', required: true },
    { name: 'barcode', label: 'Barcode' },
    { name: 'unit', label: 'Unit', type: 'select', options: toOptions(UNITS), default: 'piece' },
    { name: 'categoryId', label: 'Category', type: 'select', required: true, remote: { endpoint: '/categories' }, clears: ['subCategoryId'] },
    {
      name: 'subCategoryId',
      label: 'Sub category',
      type: 'select',
      remote: { endpoint: '/sub-categories', params: (v) => ({ categoryId: v.categoryId }) },
    },
    { name: 'brandId', label: 'Brand', type: 'select', remote: { endpoint: '/brands' } },
    { name: 'supplierId', label: 'Supplier', type: 'select', remote: { endpoint: '/suppliers' } },
    { name: 'costPrice', label: 'Cost price', type: 'number', required: true, min: 0 },
    { name: 'sellingPrice', label: 'Selling price', type: 'number', required: true, min: 0 },
    { name: 'taxRate', label: 'Tax rate %', type: 'number', min: 0, max: 100, hint: 'Leave empty to use the store default' },
    { name: 'reorderLevel', label: 'Reorder level', type: 'number', min: 0 },
    { name: 'location', label: 'Location' },
    { name: 'openingQuantity', label: 'Opening quantity', type: 'number', min: 0, createOnly: true },
    { name: 'hasExpiry', label: 'Tracks expiry date', type: 'checkbox' },
    { name: 'active', label: 'Active', type: 'checkbox', default: true },
    { name: 'description', label: 'Description', type: 'textarea', full: true },
    { name: 'imageCover', label: 'Cover image', type: 'image', full: true },
    { name: 'images', label: 'More images', type: 'images', full: true },
  ],
};
