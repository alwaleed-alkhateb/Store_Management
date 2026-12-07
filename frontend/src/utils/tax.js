import { round2 } from './format';

/** Client-side estimate of a cart's totals. The server response is the source of truth. */
export function estimateTotals(lines, invoiceDiscount, settings) {
  const defaultRate = Number(settings?.defaultTaxRate ?? 0);
  const included = Boolean(settings?.taxIncludedInPrice);
  let subtotal = 0;
  let lineDiscounts = 0;
  let tax = 0;
  let net = 0;

  lines.forEach((line) => {
    const rate = line.taxRate ?? defaultRate;
    const gross = line.price * line.quantity;
    const taxable = Math.max(gross - line.discount, 0);
    const lineTax = included ? (taxable * rate) / (100 + rate) : (taxable * rate) / 100;
    subtotal += gross;
    lineDiscounts += Math.min(line.discount, gross);
    tax += lineTax;
    net += included ? taxable : taxable + lineTax;
  });

  const discount = lineDiscounts + Number(invoiceDiscount || 0);
  return {
    subtotal: round2(subtotal),
    discount: round2(discount),
    tax: round2(tax),
    grandTotal: round2(Math.max(net - Number(invoiceDiscount || 0), 0)),
  };
}
