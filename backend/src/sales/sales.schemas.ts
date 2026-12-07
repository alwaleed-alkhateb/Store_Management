import { z, id, money, num, optId, optMoney, optStr } from '../common/zod';

export const paymentMethod = z.enum(['cash', 'card', 'wallet', 'mixed', 'credit']);

export const createSaleSchema = z.object({
  customerId: optId,
  items: z
    .array(z.object({ productId: id, quantity: num.positive('Must be more than 0'), discount: optMoney }))
    .min(1, 'Add at least one product'),
  discountTotal: optMoney,
  paymentMethod,
  payments: z.array(z.object({ method: z.enum(['cash', 'card', 'wallet']), amount: money.positive('Must be more than 0') })).optional(),
  amountPaid: money,
  notes: optStr(1000),
});

export const voidSaleSchema = z.object({ reason: z.string().trim().min(3, 'Please give a reason').max(300) });

export type CreateSaleDto = z.infer<typeof createSaleSchema>;
