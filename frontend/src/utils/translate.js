import { t } from '../i18n';

/** Translate `value` only when it is a plain string (labels may also be React nodes or empty). */
export const tx = (value) => (typeof value === 'string' ? t(value) : value);
