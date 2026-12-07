import { t } from '../../i18n';
import { useState } from 'react';
import Barcode from '../../components/print/Barcode';
import PrintPortal from '../../components/print/PrintPortal';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { TextInput } from '../../components/forms/Field';
import { formatMoney } from '../../utils/format';

function Label({ product }) {
  return (
    <div dir="ltr" className="w-[60mm] break-inside-avoid border border-slate-300 p-2 text-center">
      <p className="truncate text-xs font-semibold">{product.name}</p>
      <Barcode value={product.barcode || product.sku} />
      <p className="text-[10px] tracking-wider">{product.barcode || product.sku}</p>
      <p className="text-[10px]">{t('SKU')} {product.sku} &middot; {formatMoney(product.sellingPrice)}</p>
    </div>
  );
}

export default function ProductLabelModal({ product, onClose }) {
  const [copies, setCopies] = useState(1);
  const count = Math.min(Math.max(Number(copies) || 1, 1), 100);
  const labels = Array.from({ length: count }, (_, i) => <Label key={i} product={product} />);

  return (
    <Modal
      title={t('Barcode label - {name}', { name: product.name })}
      size="sm"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t('Close')}</Button>
          <Button onClick={() => window.print()}>{t('Print')}</Button>
        </>
      }
    >
      <TextInput label={t('Copies')} type="number" min="1" max="100" value={copies} onChange={(e) => setCopies(e.target.value)} />
      <div className="mt-4 flex justify-center"><Label product={product} /></div>
      <PrintPortal>
        <div className="flex flex-wrap gap-2">{labels}</div>
      </PrintPortal>
    </Modal>
  );
}
