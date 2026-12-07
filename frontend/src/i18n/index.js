// Tiny i18n layer. The English text itself is the key: t('Add product') returns the Arabic
// translation when the language is Arabic and a translation exists, otherwise the English text.
// Switching language reloads the page, so plain functions (no hooks) are enough everywhere.
const modules = import.meta.glob('./ar/*.js', { eager: true });
const ar = Object.assign({}, ...Object.values(modules).map((m) => m.default));

const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('lang') : null;
const lang = stored === 'ar' ? 'ar' : 'en';

export const getLang = () => lang;
export const isRTL = () => lang === 'ar';
/** Locale used for dates (Gregorian calendar and Latin digits in Arabic, to match the numbers in the UI). */
export const dateLocale = () => (lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB');

/**
 * Translate `text`. Use {name} placeholders for values: t('Invoice #{id}', { id: 5 }).
 * Placeholders are replaced after translation, so the Arabic text can reorder them.
 */
export function t(text, vars) {
  if (text === null || text === undefined || text === '') return text;
  const key = String(text);
  const out = lang === 'ar' ? (ar[key] ?? key) : key;
  return vars ? out.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? '')) : out;
}

export function setLang(next) {
  localStorage.setItem('lang', next === 'ar' ? 'ar' : 'en');
  window.location.reload();
}

/** Call once before rendering: sets <html lang dir>. */
export function applyDocumentLanguage() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}
