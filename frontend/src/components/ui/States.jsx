import { translateMessage } from '../../api/client';
import { t } from '../../i18n';
import { tx } from '../../utils/translate';

export function Spinner({ className = 'py-12' }) {
  return (
    <div className={`flex items-center justify-center ${className}`} role="status" aria-label={t('Loading')}>
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-accent-600" />
    </div>
  );
}

export function EmptyState({ message = 'Nothing to show yet.' }) {
  return <div className="py-12 text-center text-sm text-slate-500">{tx(message)}</div>;
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="py-12 text-center text-sm text-red-600" role="alert">
      <p>{translateMessage(error?.response?.data?.message || error?.message) || t('Failed to load data')}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="mt-2 text-accent-600 underline">
          {t('Try again')}
        </button>
      )}
    </div>
  );
}
