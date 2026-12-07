import { ALL, ADMIN, MANAGEMENT } from '../utils/roles';
import { ACTIVE_OPTIONS, EXPENSE_CATEGORIES, toOptions } from './options';
import { t } from '../i18n';
import { todayISO } from '../utils/format';

const ROLE_OPTIONS = ALL.map((r) => ({ value: r, label: r }));
const name = { name: 'name', label: 'Name', required: true, minLength: 2 };

export const categoryConfig = {
  title: 'Categories',
  entity: 'Category',
  endpoint: '/categories',
  initialSort: 'name',
  createRoles: MANAGEMENT,
  editRoles: MANAGEMENT,
  deleteRoles: MANAGEMENT,
  columns: [
    { key: 'image', label: 'Image', type: 'image' },
    { key: 'name', label: 'Name', sortable: true },
    { key: 'description', label: 'Description' },
  ],
  fields: [
    { ...name, full: true },
    { name: 'description', label: 'Description', type: 'textarea', full: true },
    { name: 'image', label: 'Image', type: 'image', full: true },
  ],
};

export const subCategoryConfig = {
  title: 'Sub categories',
  entity: 'Sub category',
  endpoint: '/sub-categories',
  initialSort: 'name',
  createRoles: MANAGEMENT,
  editRoles: MANAGEMENT,
  deleteRoles: MANAGEMENT,
  filters: [{ name: 'categoryId', label: 'Category', type: 'select', remote: { endpoint: '/categories' } }],
  columns: [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'category', label: 'Category', render: (r) => r.category?.name || '-' },
  ],
  fields: [
    name,
    { name: 'categoryId', label: 'Category', type: 'select', required: true, remote: { endpoint: '/categories' } },
  ],
};

export const brandConfig = {
  title: 'Brands',
  entity: 'Brand',
  endpoint: '/brands',
  initialSort: 'name',
  createRoles: MANAGEMENT,
  editRoles: MANAGEMENT,
  deleteRoles: MANAGEMENT,
  columns: [
    { key: 'image', label: 'Logo', type: 'image' },
    { key: 'name', label: 'Name', sortable: true },
  ],
  fields: [{ ...name, full: true }, { name: 'image', label: 'Logo', type: 'image', full: true }],
};

export const supplierConfig = {
  title: 'Suppliers',
  entity: 'Supplier',
  endpoint: '/suppliers',
  initialSort: 'name',
  searchPlaceholder: 'Search name or phone...',
  createRoles: MANAGEMENT,
  editRoles: MANAGEMENT,
  deleteRoles: MANAGEMENT,
  filters: [{ name: 'active', label: 'Status', type: 'select', options: ACTIVE_OPTIONS }],
  columns: [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'contactPerson', label: 'Contact' },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'balance', label: 'Balance', type: 'money', sortable: true },
    { key: 'active', label: 'Active', type: 'bool' },
  ],
  fields: [
    name,
    { name: 'contactPerson', label: 'Contact person' },
    { name: 'phone', label: 'Phone' },
    { name: 'email', label: 'Email', type: 'email' },
    { name: 'taxNumber', label: 'Tax number' },
    { name: 'address', label: 'Address', full: true },
    { name: 'notes', label: 'Notes', type: 'textarea', full: true },
    { name: 'active', label: 'Active', type: 'checkbox', default: true },
  ],
};

export const customerConfig = {
  title: 'Customers',
  entity: 'Customer',
  endpoint: '/customers',
  initialSort: 'name',
  searchPlaceholder: 'Search name or phone...',
  createRoles: ALL,
  editRoles: ALL,
  deleteRoles: MANAGEMENT,
  columns: [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'loyaltyPoints', label: 'Points', type: 'number' },
    { key: 'totalPurchases', label: 'Total purchases', type: 'money', sortable: true },
    { key: 'balance', label: 'Balance', type: 'money' },
  ],
  fields: [
    name,
    { name: 'phone', label: 'Phone (05xxxxxxxx)', required: true, phone: true },
    { name: 'email', label: 'Email', type: 'email' },
    { name: 'address', label: 'Address' },
    { name: 'notes', label: 'Notes', type: 'textarea', full: true },
  ],
};

export const expenseConfig = {
  title: 'Expenses',
  entity: 'Expense',
  endpoint: '/expenses',
  initialSort: '-date',
  searchPlaceholder: 'Search description...',
  createRoles: MANAGEMENT,
  editRoles: MANAGEMENT,
  deleteRoles: MANAGEMENT,
  filters: [
    { name: 'category', label: 'Category', type: 'select', options: toOptions(EXPENSE_CATEGORIES) },
    { name: 'from', label: 'From', type: 'date' },
    { name: 'to', label: 'To', type: 'date' },
  ],
  columns: [
    { key: 'date', label: 'Date', type: 'date', sortable: true },
    { key: 'category', label: 'Category', type: 'badge', sortable: true },
    { key: 'amount', label: 'Amount', type: 'money', sortable: true },
    { key: 'description', label: 'Description' },
    { key: 'createdBy', label: 'By', render: (r) => r.createdBy?.name || '-' },
    { key: 'receiptImage', label: 'Receipt', render: (r) => (r.receiptImage ? <a href={r.receiptImage} target="_blank" rel="noreferrer" className="text-accent-600 underline">{t('View')}</a> : '-') },
  ],
  fields: [
    { name: 'category', label: 'Category', type: 'select', required: true, options: toOptions(EXPENSE_CATEGORIES) },
    { name: 'amount', label: 'Amount', type: 'number', required: true, min: 0.01 },
    { name: 'date', label: 'Date', type: 'date', required: true, default: todayISO() },
    { name: 'description', label: 'Description', type: 'textarea', full: true },
    { name: 'receiptImage', label: 'Receipt image', type: 'image', full: true },
  ],
};

export const userConfig = {
  title: 'Users',
  entity: 'User',
  endpoint: '/users',
  initialSort: 'name',
  searchPlaceholder: 'Search name or email...',
  createRoles: [ADMIN],
  editRoles: [ADMIN],
  deleteRoles: [ADMIN],
  filters: [
    { name: 'role', label: 'Role', type: 'select', options: ROLE_OPTIONS },
    { name: 'active', label: 'Status', type: 'select', options: ACTIVE_OPTIONS },
  ],
  columns: [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'role', label: 'Role', type: 'badge' },
    { key: 'phone', label: 'Phone' },
    { key: 'active', label: 'Active', type: 'bool' },
    { key: 'lastLogin', label: 'Last login', type: 'datetime' },
  ],
  fields: [
    name,
    { name: 'email', label: 'Email', type: 'email', required: true },
    { name: 'password', label: 'Password', type: 'password', required: true, minLength: 6, createOnly: true },
    { name: 'role', label: 'Role', type: 'select', required: true, options: ROLE_OPTIONS },
    { name: 'phone', label: 'Phone (05xxxxxxxx)', phone: true },
    { name: 'active', label: 'Active', type: 'checkbox', default: true },
  ],
};
