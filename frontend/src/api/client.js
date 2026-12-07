import axios from 'axios';
import { t } from '../i18n';
import { humanize } from '../utils/format';

export const TOKEN_KEY = 'sms_token';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const isLogin = error.config?.url?.startsWith('/auth/login');
    if (error.response?.status === 401 && !isLogin) {
      localStorage.removeItem(TOKEN_KEY);
      if (window.location.pathname !== '/login') window.location.assign('/login');
    }
    return Promise.reject(error);
  },
);

const unwrap = (res) => res.data.data;

export const getOne = (path, params) => api.get(path, { params }).then(unwrap);
export const getList = (path, params) =>
  api.get(path, { params }).then((res) => ({ rows: res.data.data, meta: res.data.meta }));
export const post = (path, body) => api.post(path, body).then(unwrap);
export const patch = (path, body) => api.patch(path, body).then(unwrap);
export const remove = (path) => api.delete(path).then(unwrap);

export async function uploadFile(file) {
  const form = new FormData();
  form.append('file', file);
  const data = await post('/uploads', form);
  return data.url;
}

export async function downloadFile(path, params, filename) {
  const res = await api.get(path, { params, responseType: 'blob' });
  const url = URL.createObjectURL(res.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// Server sentences that embed values (names, numbers, ids). The English template is the dictionary key;
// the matching Arabic template lives in i18n/ar/server.js.
const DYNAMIC_MESSAGES = [
  'Missing column "{name}" in the first row',
  'Item {id} is not part of this purchase order',
  'Item {id} is not part of this sale',
  '"{name}": only {n} left to receive',
  '"{name}": only {n} were received',
  '"{name}": only {n} can still be returned',
  'Payment is more than the amount due ({n})',
  'Product {id} is not available',
  'Product {id} not found',
  'Discounts above {n}% need a Manager',
  '{method} payment must equal the total',
  'Not enough stock for "{name}" (available: {n})',
  'Low stock: "{name}" has {n} left (reorder level {level})',
  '{po} fully received',
  '{po} partially received',
  'New return request {ret} for {invoice}',
  'Unknown report. Use one of: {list}',
  'Already exists ({field})',
  'Already used by "{name}"',
  'Route not found: {route}',
  'Request failed with status code {code}',
].map((template) => {
  const names = [];
  const source = template.replace(/[.*+?^$()[\]|\\]/g, '\\$&').replace(/\{(\w+)\}/g, (_, name) => {
    names.push(name);
    return '(.+?)';
  });
  return { template, names, re: new RegExp(`^${source}$`) };
});

// Values such as payment methods arrive in their raw enum form ("cash"); show them translated when known.
const translateValue = (value) => {
  const label = humanize(value);
  return label !== value.charAt(0).toUpperCase() + value.slice(1) ? label : value;
};

/** Translate a message sent by the server (static sentences and the ones with embedded values). */
export function translateMessage(message) {
  if (typeof message !== 'string' || !message) return message;
  const direct = t(message);
  if (direct !== message) return direct;
  for (const { template, names, re } of DYNAMIC_MESSAGES) {
    const match = message.match(re);
    if (match) return t(template, Object.fromEntries(names.map((name, i) => [name, translateValue(match[i + 1])])));
  }
  return message;
}

/** "sellingPrice" -> translated "Selling price" (falls back to the English words). */
const fieldLabel = (field) => t(humanize(field.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()));

/** Human readable, translated message for any thrown error, including per-field validation errors. */
export function errorMessage(error) {
  const data = error?.response?.data;
  // Validation responses already carry every problem in `errors`; the top-level message only repeats the first one.
  if (Array.isArray(data?.errors) && data.errors.length) {
    return data.errors.map((e) => (e.field ? `${fieldLabel(e.field)}: ${translateMessage(e.message)}` : translateMessage(e.message))).join('; ');
  }
  return translateMessage(data?.message || error?.message) || t('Something went wrong');
}

/** Map of field -> translated message from a validation error response. */
export function serverFieldErrors(error) {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return Object.fromEntries(list.map((e) => [e.field, translateMessage(e.message)]));
}
