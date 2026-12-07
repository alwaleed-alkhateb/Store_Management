// Row types used across modules (enum values match the PostgreSQL enum types).
export type Role = 'Admin' | 'Manager' | 'Cashier';
export type MovementType = 'purchase' | 'sale' | 'sale_return' | 'purchase_return' | 'adjustment' | 'damaged' | 'expired';
export type ReferenceType = 'sale' | 'purchase_order' | 'sales_return';
export type NotificationType = 'low_stock' | 'purchase_order' | 'return_request' | 'system';

export interface User {
  id: number;
  name: string;
  email: string;
  password: string;
  role: Role;
  phone: string | null;
  avatar: string | null;
  active: boolean;
  passwordChangedAt: Date | null;
  passwordResetCode: string | null;
  passwordResetExpires: Date | null;
  lastLogin: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Customer {
  id: number;
  name: string;
  phone: string;
  totalPurchases: number;
  loyaltyPoints: number;
  balance: number;
}
