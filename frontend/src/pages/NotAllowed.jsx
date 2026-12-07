import { Link } from 'react-router-dom';
import { t } from '../i18n';

export default function NotAllowed() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-2xl font-semibold text-slate-900">{t('Not allowed')}</h1>
      <p className="mt-2 text-slate-600">{t('Your role does not have access to this page.')}</p>
      <Link to="/" className="mt-4 inline-block text-accent-600 underline">{t('Back to dashboard')}</Link>
    </div>
  );
}
