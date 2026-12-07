import { t } from '../../i18n';
import { useEffect, useRef, useState } from 'react';
import { post } from '../../api/client';
import ReceiptModal from '../../components/print/ReceiptModal';
import Button from '../../components/ui/Button';
import { useSettings } from '../../context/SettingsContext';
import { useAction } from '../../hooks/useApi';
import { estimateTotals } from '../../utils/tax';
import Cart from './Cart';
import HeldSalesModal from './HeldSalesModal';
import PaymentModal from './PaymentModal';
import ProductPicker from './ProductPicker';
import { usePosCart } from './usePosCart';

export default function POSPage() {
  const settings = useSettings();
  const pos = usePosCart();
  const searchRef = useRef(null);
  const [dialog, setDialog] = useState(null); // 'pay' | 'held'
  const [receipt, setReceipt] = useState(null);

  const { cart } = pos;
  const totals = estimateTotals(cart.lines, cart.invoiceDiscount, settings);

  const sale = useAction((payment) => post('/sales', {
    customerId: cart.customer?.id,
    items: cart.lines.map((l) => ({ productId: l.productId, quantity: l.quantity, discount: l.discount || undefined })),
    discountTotal: cart.invoiceDiscount || undefined,
    ...payment,
  }), {
    onSuccess: (completed) => {
      setDialog(null);
      setReceipt(completed);
      pos.clear();
    },
  });

  const openPay = () => cart.lines.length && setDialog('pay');

  useEffect(() => {
    const onKey = (e) => {
      if (!['F2', 'F4', 'F8'].includes(e.key)) return;
      e.preventDefault();
      if (e.key === 'F2') searchRef.current?.focus();
      if (e.key === 'F4' && !dialog && !receipt) openPay();
      if (e.key === 'F8' && !dialog && !receipt) pos.hold();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  const closeDialog = () => {
    setDialog(null);
    setTimeout(() => searchRef.current?.focus(), 0);
  };

  return (
    <div className="flex flex-col gap-2 md:h-[calc(100vh-4.5rem)]">
      <div className="flex justify-end">
        <Button variant="secondary" size="sm" onClick={() => setDialog('held')}>{t('Held sales ({count})', { count: pos.held.length })}</Button>
      </div>

      <div className="grid min-h-0 flex-1 gap-3 md:grid-cols-[minmax(0,1fr)_22rem] lg:grid-cols-[minmax(0,1fr)_26rem]">
        <ProductPicker searchRef={searchRef} onAdd={pos.add} />
        <Cart pos={pos} totals={totals} onPay={openPay} onHold={pos.hold} />
      </div>

      {dialog === 'pay' && (
        <PaymentModal
          total={totals.grandTotal}
          customer={cart.customer}
          busy={sale.isPending}
          onSubmit={sale.mutate}
          onClose={closeDialog}
        />
      )}
      {dialog === 'held' && <HeldSalesModal held={pos.held} onResume={pos.resume} onDiscard={pos.discardHeld} onClose={closeDialog} />}
      {receipt && <ReceiptModal sale={receipt} closeLabel={t('New sale')} onClose={() => { setReceipt(null); closeDialog(); }} />}
    </div>
  );
}
