import { t } from '../../i18n';
import { tx } from '../../utils/translate';
import Button from './Button';
import Modal from './Modal';

export default function ConfirmDialog({ title = 'Please confirm', message, confirmLabel = 'Confirm', danger, busy, onConfirm, onClose }) {
  return (
    <Modal
      title={title}
      size="sm"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button>
          <Button variant={danger ? 'danger' : 'primary'} disabled={busy} onClick={onConfirm}>{tx(confirmLabel)}</Button>
        </>
      }
    >
      <p className="text-sm text-slate-600">{tx(message)}</p>
    </Modal>
  );
}
