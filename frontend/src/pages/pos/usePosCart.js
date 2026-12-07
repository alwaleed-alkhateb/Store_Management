import { t } from '../../i18n';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { round2 } from '../../utils/format';

const HELD_KEY = 'sms_held_sales';
const EMPTY = { lines: [], customer: null, invoiceDiscount: 0 };

const readHeld = () => {
  try {
    return JSON.parse(localStorage.getItem(HELD_KEY)) || [];
  } catch {
    return [];
  }
};

/** POS cart state plus held-sales persistence in localStorage. */
export function usePosCart() {
  const [cart, setCart] = useState(EMPTY);
  const [held, setHeld] = useState(readHeld);

  const updateLines = (fn) => setCart((c) => ({ ...c, lines: fn(c.lines) }));
  const saveHeld = (next) => {
    localStorage.setItem(HELD_KEY, JSON.stringify(next));
    setHeld(next);
  };

  const add = (product) => {
    const existing = cart.lines.find((l) => l.productId === product.id);
    const wanted = (existing?.quantity || 0) + 1;
    if (wanted > product.quantity) {
      toast.error(t('Only {qty} of {name} available', { qty: product.quantity, name: product.name }));
      return;
    }
    if (existing) {
      updateLines((lines) => lines.map((l) => (l.productId === product.id ? { ...l, quantity: wanted } : l)));
    } else {
      updateLines((lines) => [
        ...lines,
        {
          productId: product.id,
          name: product.name,
          sku: product.sku,
          price: product.sellingPrice,
          taxRate: product.taxRate,
          stock: product.quantity,
          quantity: 1,
          discount: 0,
        },
      ]);
    }
  };

  const setQuantity = (productId, value) => {
    const line = cart.lines.find((l) => l.productId === productId);
    const quantity = Math.max(Number(value) || 0, 0);
    if (quantity > line.stock) toast.error(t('Only {qty} of {name} available', { qty: line.stock, name: line.name }));
    const clamped = Math.min(quantity, line.stock);
    updateLines((lines) => lines.map((l) => (l.productId === productId ? { ...l, quantity: clamped, discount: Math.min(l.discount, round2(l.price * clamped)) } : l)));
  };

  const setDiscount = (productId, value) =>
    updateLines((lines) =>
      lines.map((l) => (l.productId === productId ? { ...l, discount: Math.min(Math.max(Number(value) || 0, 0), round2(l.price * l.quantity)) } : l)),
    );

  const remove = (productId) => updateLines((lines) => lines.filter((l) => l.productId !== productId));
  const setCustomer = (customer) => setCart((c) => ({ ...c, customer }));
  const setInvoiceDiscount = (value) => setCart((c) => ({ ...c, invoiceDiscount: Math.max(Number(value) || 0, 0) }));
  const clear = () => setCart(EMPTY);

  const hold = () => {
    if (!cart.lines.length) return;
    saveHeld([...held, { ...cart, id: Date.now(), savedAt: new Date().toISOString() }]);
    clear();
    toast.success(t('Sale held'));
  };

  const resume = (id) => {
    const target = held.find((h) => h.id === id);
    const rest = held.filter((h) => h.id !== id);
    const current = cart.lines.length ? [{ ...cart, id: Date.now(), savedAt: new Date().toISOString() }] : [];
    saveHeld([...rest, ...current]);
    setCart({ lines: target.lines, customer: target.customer, invoiceDiscount: target.invoiceDiscount });
  };

  const discardHeld = (id) => saveHeld(held.filter((h) => h.id !== id));

  return { cart, held, add, setQuantity, setDiscount, remove, setCustomer, setInvoiceDiscount, clear, hold, resume, discardHeld };
}
