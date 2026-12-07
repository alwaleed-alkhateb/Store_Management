import { ALL, MANAGEMENT, ADMIN } from '../utils/roles';

/** Single source of truth for sidebar items and the matching route guards. */
export const NAV = [
  { to: '/', label: 'Dashboard', roles: ALL, end: true },
  { to: '/pos', label: 'POS', roles: ALL },
  { to: '/products', label: 'Products', roles: ALL },
  { to: '/categories', label: 'Categories', roles: MANAGEMENT },
  { to: '/sub-categories', label: 'Sub categories', roles: MANAGEMENT },
  { to: '/brands', label: 'Brands', roles: MANAGEMENT },
  { to: '/stock', label: 'Stock', roles: MANAGEMENT },
  { to: '/stock-movements', label: 'Stock movements', roles: MANAGEMENT },
  { to: '/suppliers', label: 'Suppliers', roles: MANAGEMENT },
  { to: '/purchase-orders', label: 'Purchase orders', roles: MANAGEMENT },
  { to: '/customers', label: 'Customers', roles: ALL },
  { to: '/sales', label: 'Sales', roles: ALL },
  { to: '/sales-returns', label: 'Sales returns', roles: ALL },
  { to: '/expenses', label: 'Expenses', roles: MANAGEMENT },
  { to: '/reports', label: 'Reports', roles: MANAGEMENT },
  { to: '/users', label: 'Users', roles: MANAGEMENT },
  { to: '/audit-log', label: 'Audit log', roles: [ADMIN] },
  { to: '/settings', label: 'Settings', roles: ALL },
];

export const rolesFor = (path) => NAV.find((item) => item.to === path)?.roles;
