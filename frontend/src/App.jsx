import { Route, Routes } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import RoleRoute from './components/layout/RoleRoute';
import CrudPage from './components/crud/CrudPage';
import { brandConfig, categoryConfig, expenseConfig, subCategoryConfig } from './config/crud';
import { rolesFor } from './config/nav';
import ForgotPassword from './pages/auth/ForgotPassword';
import Login from './pages/auth/Login';
import ResetPassword from './pages/auth/ResetPassword';
import AuditLogPage from './pages/audit/AuditLogPage';
import CustomersPage from './pages/customers/CustomersPage';
import Dashboard from './pages/Dashboard';
import NotFound from './pages/NotFound';
import NotificationsPage from './pages/notifications/NotificationsPage';
import POSPage from './pages/pos/POSPage';
import ProductsPage from './pages/products/ProductsPage';
import ProfilePage from './pages/profile/ProfilePage';
import PurchaseOrdersPage from './pages/purchase-orders/PurchaseOrdersPage';
import ReportsPage from './pages/reports/ReportsPage';
import SalesPage from './pages/sales/SalesPage';
import SalesReturnsPage from './pages/sales/SalesReturnsPage';
import SettingsPage from './pages/settings/SettingsPage';
import StockMovementsPage from './pages/stock/StockMovementsPage';
import StockPage from './pages/stock/StockPage';
import SuppliersPage from './pages/suppliers/SuppliersPage';
import UsersPage from './pages/users/UsersPage';

/** Route guarded by the roles declared for `path` in the navigation config. */
const guarded = (path, element) => (
  <Route element={<RoleRoute roles={rolesFor(path)} />}>
    <Route path={path} element={element} />
  </Route>
);

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<RoleRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          {guarded('/pos', <POSPage />)}
          {guarded('/products', <ProductsPage />)}
          {guarded('/categories', <CrudPage config={categoryConfig} />)}
          {guarded('/sub-categories', <CrudPage config={subCategoryConfig} />)}
          {guarded('/brands', <CrudPage config={brandConfig} />)}
          {guarded('/stock', <StockPage />)}
          {guarded('/stock-movements', <StockMovementsPage />)}
          {guarded('/suppliers', <SuppliersPage />)}
          {guarded('/purchase-orders', <PurchaseOrdersPage />)}
          {guarded('/customers', <CustomersPage />)}
          {guarded('/sales', <SalesPage />)}
          {guarded('/sales-returns', <SalesReturnsPage />)}
          {guarded('/expenses', <CrudPage config={expenseConfig} />)}
          {guarded('/reports', <ReportsPage />)}
          {guarded('/users', <UsersPage />)}
          {guarded('/audit-log', <AuditLogPage />)}
          {guarded('/settings', <SettingsPage />)}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}
