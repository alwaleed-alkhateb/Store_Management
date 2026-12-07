import { optEmail, optStr, z } from '../common/zod';

export const supplierSchema = z.object({
  name: z.string().trim().min(3, 'Min 3 characters').max(100),
  contactPerson: optStr(100),
  phone: z.string().trim().min(5, 'Required').max(30),
  email: optEmail,
  address: optStr(300),
  taxNumber: optStr(50),
  notes: optStr(2000),
  active: z.boolean().optional(),
});

export const supplierUpdateSchema = supplierSchema.partial();
