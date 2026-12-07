import { z, id, num, optStr } from '../common/zod';

export const createReturnSchema = z.object({
  saleId: id,
  refundMethod: z.enum(['cash', 'card', 'store_credit']),
  items: z
    .array(z.object({ saleItemId: id, quantity: num.positive('Must be more than 0'), reason: optStr(300), restock: z.boolean().optional() }))
    .min(1, 'Choose at least one item'),
});

export type CreateReturnDto = z.infer<typeof createReturnSchema>;
