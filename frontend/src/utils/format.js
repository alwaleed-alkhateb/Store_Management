import { dateLocale, getLang, t } from '../i18n';

let currency = 'SR';

export function setCurrency(code) {
  if (code) currency = code;
}

const money = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "SR 13.68" in English, "13.68 ر.س" in Arabic (the currency code is translated through the dictionary). */
export function formatMoney(value) {
  const amount = Number(value ?? 0);
  const sign = amount < 0 ? '-' : '';
  const digits = money.format(Math.abs(amount));
  const label = t(currency);
  return getLang() === 'ar' ? `${sign}${digits} ${label}` : `${sign}${label} ${digits}`;
}

export const formatNumber = (value) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 }).format(Number(value ?? 0));

export function formatDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString(dateLocale());
}

export function formatDateTime(value) {
  if (!value) return '-';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString(dateLocale(), { dateStyle: 'short', timeStyle: 'short' });
}

export const toDateInput = (value) => (value ? String(value).slice(0, 10) : '');

export const todayISO = () => new Date().toISOString().slice(0, 10);

/** "partially_received" -> "Partially received" (translated). */
export const humanize = (value) =>
  t(
    String(value ?? '')
      .replace(/_/g, ' ')
      .replace(/^\w/, (c) => c.toUpperCase()),
  );

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
