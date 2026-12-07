import { id, num, z } from '../common/zod';

export const movementSchema = z.object({
  productId: id,
  type: z.enum(['adjustment', 'damaged', 'expired']),
  quantity: num.refine((n) => n !== 0, 'Must not be 0'),
  reason: z.string().trim().min(3, 'Please give a reason').max(300),
});

export type MovementDto = z.infer<typeof movementSchema>;
