import { z, phone, optEmail, optStr } from '../common/zod';

export const customerSchema = z.object({
  name: z.string().trim().min(3, 'Min 3 characters').max(50),
  phone: phone,
  email: optEmail,
  address: optStr(300),
  notes: optStr(2000),
});
export const customerUpdateSchema = customerSchema.partial();
