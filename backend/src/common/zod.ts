import { z } from 'zod';

export { z };

const blankToUndef = (v: unknown) => (v === '' || v === null ? undefined : v);
const blankToNull = (v: unknown) => (v === '' ? null : v);

export const num = z.coerce.number({ invalid_type_error: 'Must be a number' });
export const money = num.min(0, 'Must be 0 or more');
export const optNum = z.preprocess(blankToUndef, num.optional());
export const optMoney = z.preprocess(blankToUndef, money.optional());
export const id = z.coerce.number().int().positive();
/** Foreign key that may be omitted, or set to null to clear it. */
export const optId = z.preprocess(blankToNull, id.nullable().optional());
export const optStr = (max = 500) => z.preprocess(blankToNull, z.string().trim().max(max).nullable().optional());
export const optDate = z.preprocess(blankToNull, z.coerce.date().nullable().optional());
export const phone = z.string().trim().regex(/^05\d{8}$/, 'Must be a 10-digit Saudi mobile number starting with 05');
export const optPhone = z.preprocess(blankToNull, phone.nullable().optional());
export const email = z.string().trim().toLowerCase().email('Invalid email');
export const optEmail = z.preprocess(blankToNull, email.nullable().optional());
