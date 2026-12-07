import { id, money, num, optId, optMoney, optStr, z } from '../common/zod';

export const productBase = z.object({
  name: z.string().trim().min(3, 'Min 3 characters').max(100),
  sku: z.string().trim().min(1, 'Required').max(60),
  barcode: z.preprocess((v) => (v === '' ? null : v), z.string().trim().max(60).nullable().optional()),
  description: optStr(5000),
  categoryId: id,
  subCategoryId: optId,
  brandId: optId,
  supplierId: optId,
  unit: z.enum(['piece', 'kg', 'liter', 'box', 'pack']).default('piece'),
  costPrice: money,
  sellingPrice: money,
  taxRate: z.preprocess((v) => (v === '' ? null : v), num.min(0).max(100).nullable().optional()),
  reorderLevel: z.coerce.number().int().min(0).default(5),
  location: optStr(60),
  imageCover: optStr(500),
  images: z.array(z.string().max(500)).max(10).optional(),
  hasExpiry: z.boolean().optional(),
  active: z.boolean().optional(),
});

export const createProductSchema = productBase.extend({ openingQuantity: optMoney }).refine((p) => p.sellingPrice >= p.costPrice, {
  message: 'Selling price must be at least the cost price',
  path: ['sellingPrice'],
});

export const updateProductSchema = productBase.partial();

/** One row of an Excel import: like a product, but the category comes from its name. */
export const importRowSchema = productBase
  .omit({ categoryId: true })
  .refine((p) => p.sellingPrice >= p.costPrice, { message: 'Selling price below cost', path: ['sellingPrice'] });

export const addStockSchema = z.object({
  quantity: num.positive('Must be more than 0').max(1_000_000),
  reason: optStr(300),
});

export const stockCountSchema = z.object({
  reason: optStr(300),
  items: z.array(z.object({ productId: id, countedQuantity: money })).min(1, 'Add at least one product'),
});

export type AddStockDto = z.infer<typeof addStockSchema>;
export type CreateProductDto = z.infer<typeof createProductSchema>;
export type UpdateProductDto = z.infer<typeof updateProductSchema>;
export type StockCountDto = z.infer<typeof stockCountSchema>;
