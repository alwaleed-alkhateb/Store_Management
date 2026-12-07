import { email, optPhone, optStr, z } from '../common/zod';

export const passwordRule = z.string().min(6, 'Min 6 characters').max(20, 'Max 20 characters');

export const loginSchema = z.object({ email, password: z.string().min(1, 'Required') });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ email, code: z.string().min(6).max(6), newPassword: passwordRule });
export const updateMeSchema = z.object({ name: z.string().trim().min(3).max(30).optional(), phone: optPhone, avatar: optStr(500) });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1, 'Required'), newPassword: passwordRule });
