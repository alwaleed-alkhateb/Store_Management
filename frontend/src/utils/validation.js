import { t } from '../i18n';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^05\d{8}$/; // Saudi mobile: 10 digits starting with 05

const isEmpty = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);

/** Validate one value against a field definition. Returns an error message or ''. */
export function validateField(field, value) {
  const label = t(field.label || field.name);
  if (isEmpty(value)) return field.required ? t('{label} is required', { label }) : '';
  const text = String(value);
  if (field.type === 'email' && !EMAIL.test(text)) return t('Enter a valid email address');
  if (field.phone && !PHONE.test(text)) return t('Phone must be 10 digits and start with 05');
  if (field.minLength && text.length < field.minLength) return t('{label} must be at least {n} characters', { label, n: field.minLength });
  if (field.type === 'number') {
    const n = Number(value);
    if (Number.isNaN(n)) return t('{label} must be a number', { label });
    if (field.min !== undefined && n < field.min) return t('{label} must be at least {n}', { label, n: field.min });
    if (field.max !== undefined && n > field.max) return t('{label} must be at most {n}', { label, n: field.max });
  }
  return '';
}

export function validateFields(fields, values) {
  const errors = {};
  fields.forEach((field) => {
    if (field.hidden?.(values)) return;
    const message = validateField(field, values[field.name]);
    if (message) errors[field.name] = message;
  });
  return errors;
}

/** Build an API payload: numbers converted, empty optional values dropped. */
export function buildPayload(fields, values) {
  const payload = {};
  fields.forEach((field) => {
    if (field.hidden?.(values)) return;
    const value = values[field.name];
    if (field.type !== 'images' && isEmpty(value)) return;
    payload[field.name] = field.type === 'number' ? Number(value) : value;
  });
  return payload;
}
