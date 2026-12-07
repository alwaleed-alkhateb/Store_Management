import { t } from '../../i18n';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import PrintPortal from './PrintPortal';
import Receipt from './Receipt';

export default function ReceiptModal({ sale, onClose, closeLabel = t('Close'), children }) {
  return (
    <Modal
      title={t('Receipt {number}', { number: sale.invoiceNumber })}
      size="sm"
      onClose={onClose}
      footer={
        <>
          {children}
          <Button variant="secondary" onClick={() => window.print()}>{t('Print')}</Button>
          <Button onClick={onClose}>{closeLabel}</Button>
        </>
      }
    >
      <div className="max-h-[60vh] overflow-y-auto rounded border border-slate-200 bg-slate-50">
        <Receipt sale={sale} />
      </div>
      <PrintPortal>
        <Receipt sale={sale} />
      </PrintPortal>
    </Modal>
  );
}
