import { getLang, setLang } from '../../i18n';

/** Toggles between English and Arabic (reloads the page so every screen re-renders in the new language). */
export default function LanguageSwitcher({ className = '' }) {
  const isArabic = getLang() === 'ar';
  return (
    <button
      type="button"
      onClick={() => setLang(isArabic ? 'en' : 'ar')}
      lang={isArabic ? 'en' : 'ar'}
      className={`rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 ${className}`}
    >
      {isArabic ? 'English' : 'العربية'}
    </button>
  );
}
