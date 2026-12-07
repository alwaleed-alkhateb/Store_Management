import { Link } from 'react-router-dom';
import { t } from '../i18n';

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-2xl font-semibold text-slate-900">{t('Page not found')}</h1>
      <Link to="/" className="mt-4 inline-block text-accent-600 underline">{t('Back to dashboard')}</Link>
    </div>
  );
}
