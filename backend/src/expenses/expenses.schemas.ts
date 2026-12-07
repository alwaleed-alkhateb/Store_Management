import { z, money, optStr } from '../common/zod';

export const EXPENSE_CATEGORIES = ['rent', 'salaries', 'utilities', 'maintenance', 'supplies', 'other'] as const;

export const expenseSchema = z.object({
  category: z.enum(EXPENSE_CATEGORIES),
  amount: money.min(1, 'Min 1'),
  date: z.preprocess((v) => (v === '' || v === null ? undefined : v), z.coerce.date().optional()),
  description: optStr(2000),
  receiptImage: optStr(500),
});
export const expenseUpdateSchema = expenseSchema.partial();
