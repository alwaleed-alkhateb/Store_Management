import { t } from '../../i18n';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { formatDateTime } from '../../utils/format';

export default function HeldSalesModal({ held, onResume, onDiscard, onClose }) {
  return (
    <Modal title={t('Held sales')} size="sm" onClose={onClose}>
      {held.length === 0 && <p className="text-sm text-slate-500">{t('No held sales.')}</p>}
      <ul className="divide-y divide-slate-100">
        {held.map((h) => (
          <li key={h.id} className="flex items-center justify-between gap-2 py-2 text-sm">
            <span>
              {t('{count} item(s)', { count: h.lines.length })}{h.customer ? ` - ${h.customer.name}` : ''}
              <span className="block text-xs text-slate-500">{formatDateTime(h.savedAt)}</span>
            </span>
            <span className="flex gap-1.5">
              <Button size="sm" onClick={() => { onResume(h.id); onClose(); }}>{t('Resume')}</Button>
              <Button size="sm" variant="danger" onClick={() => onDiscard(h.id)}>{t('Discard')}</Button>
            </span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
