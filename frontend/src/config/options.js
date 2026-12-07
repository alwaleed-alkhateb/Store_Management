import { humanize } from '../utils/format';

export const toOptions = (values) => values.map((v) => ({ value: v, label: humanize(v) }));

export const ACTIVE_OPTIONS = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

export const PAYMENT_METHODS = ['cash', 'card', 'wallet', 'mixed', 'credit'];
export const SALE_STATUSES = ['completed', 'partially_returned', 'returned', 'voided'];
export const EXPENSE_CATEGORIES = ['rent', 'salaries', 'utilities', 'maintenance', 'supplies', 'other'];
export const UNITS = ['piece', 'kg', 'liter', 'box', 'pack'];
export const MOVEMENT_TYPES = ['purchase', 'sale', 'sale_return', 'purchase_return', 'adjustment', 'damaged', 'expired'];
export const PO_STATUSES = ['draft', 'ordered', 'partially_received', 'received', 'cancelled'];
export const PAYMENT_STATUSES = ['unpaid', 'partial', 'paid'];
