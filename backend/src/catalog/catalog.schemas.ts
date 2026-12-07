import { id, optStr, z } from '../common/zod';

export const categorySchema = z.object({
  name: z.string().trim().min(3, 'Min 3 characters').max(30, 'Max 30 characters'),
  description: optStr(1000),
  image: optStr(500),
});

export const subCategorySchema = z.object({
  name: z.string().trim().min(2, 'Min 2 characters').max(30, 'Max 30 characters'),
  categoryId: id,
});

export const brandSchema = z.object({
  name: z.string().trim().min(2, 'Min 2 characters').max(100, 'Max 100 characters'),
  image: optStr(500),
});

export const categoryUpdateSchema = categorySchema.partial();
export const subCategoryUpdateSchema = subCategorySchema.partial();
export const brandUpdateSchema = brandSchema.partial();
