import { id, money, num, optDate, optMoney, optStr, z } from '../common/zod';

const item = z.object({ productId: id, quantity: num.positive('Must be more than 0'), unitCost: money, expiryDate: optDate });

export const purchaseOrderSchema = z.object({
  supplierId: id,
  items: z.array(item).min(1, 'Add at least one item'),
  taxAmount: optMoney,
  shippingCost: optMoney,
  expectedDate: optDate,
  notes: optStr(2000),
  status: z.enum(['draft', 'ordered']).optional(),
});

const line = z.object({ itemId: id, quantity: num.positive('Must be more than 0') });

export const receiveSchema = z.object({ items: z.array(line).min(1) });
export const paymentSchema = z.object({ amount: num.positive('Must be more than 0') });
export const returnSchema = z.object({ reason: optStr(300), items: z.array(line).min(1) });

export type PurchaseOrderDto = z.infer<typeof purchaseOrderSchema>;
export type ReceiveDto = z.infer<typeof receiveSchema>;
export type PaymentDto = z.infer<typeof paymentSchema>;
export type ReturnDto = z.infer<typeof returnSchema>;
