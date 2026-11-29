import type {
  InvoiceDocument,
  InvoiceTotals,
  LineItem,
  TaxBreakdownItem,
} from '../types/invoice';
import { getCurrencyInfo } from './currencies';

function safeNumber(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return value;
}

/**
 * Half-up currency rounding that avoids binary floating-point drift on decimal midpoints
 * (e.g. 1.005 * 100 === 100.49999999999999 -> rounds to 1.01).
 */
export function roundCurrency(value: number, decimals = 2): number {
  if (!Number.isFinite(value) || value === 0) return 0;
  const safeDecimals = Math.max(0, Math.min(8, Math.floor(decimals)));
  const factor = 10 ** safeDecimals;
  const sign = value < 0 ? -1 : 1;
  const shifted = Math.abs(value) * factor;
  const rounded = Math.floor(shifted + 0.5 + 1e-12) / factor;
  const result = sign * rounded;
  return Object.is(result, -0) ? 0 : result;
}

export function calculateLineItemGross(item: LineItem, decimals = 2): number {
  const qty = Math.max(0, safeNumber(item.quantity));
  const unitPrice = Math.max(0, safeNumber(item.unitPrice));
  return roundCurrency(qty * unitPrice, decimals);
}

export function calculateLineItemDiscount(item: LineItem, decimals = 2): number {
  const gross = calculateLineItemGross(item, decimals);
  const rawDiscount = Math.max(0, safeNumber(item.discount));
  if (gross <= 0 || rawDiscount <= 0) return 0;

  if (item.discountType === 'fixed') {
    return roundCurrency(Math.min(rawDiscount, gross), decimals);
  }

  const clampedPercent = Math.min(rawDiscount, 100);
  return roundCurrency(gross * (clampedPercent / 100), decimals);
}

export function calculateLineItemNet(item: LineItem, decimals = 2): number {
  const gross = calculateLineItemGross(item, decimals);
  const discount = calculateLineItemDiscount(item, decimals);
  return roundCurrency(Math.max(0, gross - discount), decimals);
}

export function calculateInvoiceTotals(invoice: InvoiceDocument): InvoiceTotals {
  const decimals = getCurrencyInfo(invoice.currency).decimals;
  const items = Array.isArray(invoice.items) ? invoice.items : [];

  let subtotalAcc = 0;
  let itemDiscountsAcc = 0;

  const lineNets = items.map((item) => {
    const gross = calculateLineItemGross(item, decimals);
    const itemDiscount = calculateLineItemDiscount(item, decimals);
    const net = roundCurrency(Math.max(0, gross - itemDiscount), decimals);
    subtotalAcc += net;
    itemDiscountsAcc += itemDiscount;
    return { item, net };
  });

  const subtotal = roundCurrency(subtotalAcc, decimals);
  const itemDiscountsTotal = roundCurrency(itemDiscountsAcc, decimals);

  const rawGlobalDiscount = Math.max(0, safeNumber(invoice.discountValue));
  let discountAmount = 0;
  if (subtotal > 0 && rawGlobalDiscount > 0) {
    if (invoice.discountType === 'fixed') {
      discountAmount = roundCurrency(Math.min(rawGlobalDiscount, subtotal), decimals);
    } else {
      const clampedPercent = Math.min(rawGlobalDiscount, 100);
      discountAmount = roundCurrency(subtotal * (clampedPercent / 100), decimals);
    }
  }

  const taxableSubtotal = roundCurrency(Math.max(0, subtotal - discountAmount), decimals);
  const taxLabel = (invoice.taxLabel || 'Tax').trim() || 'Tax';
  const taxBreakdown: TaxBreakdownItem[] = [];
  let taxTotal = 0;

  if (invoice.taxMode === 'global') {
    const rate = Math.max(0, safeNumber(invoice.globalTaxRate));
    if (rate > 0 && taxableSubtotal > 0) {
      const taxAmount = roundCurrency(taxableSubtotal * (rate / 100), decimals);
      taxBreakdown.push({
        rate,
        label: `${taxLabel} (${rate}%)`,
        taxableAmount: taxableSubtotal,
        taxAmount,
      });
      taxTotal = taxAmount;
    }
  } else if (invoice.taxMode === 'per-item') {
    // Allocate global discount proportionally across line items when computing per-item taxes
    const discountRatio = subtotal > 0 ? taxableSubtotal / subtotal : 0;
    const buckets = new Map<number, number>();

    for (const { item, net } of lineNets) {
      const rate = Math.max(0, safeNumber(item.taxRate));
      if (rate <= 0 || net <= 0) continue;
      const discountedNet = net * discountRatio;
      buckets.set(rate, (buckets.get(rate) ?? 0) + discountedNet);
    }

    const sortedRates = Array.from(buckets.keys()).sort((a, b) => a - b);
    let taxSum = 0;
    for (const rate of sortedRates) {
      const rawTaxable = buckets.get(rate) ?? 0;
      const taxableAmount = roundCurrency(rawTaxable, decimals);
      const taxAmount = roundCurrency(taxableAmount * (rate / 100), decimals);
      taxBreakdown.push({
        rate,
        label: `${taxLabel} (${rate}%)`,
        taxableAmount,
        taxAmount,
      });
      taxSum += taxAmount;
    }
    taxTotal = roundCurrency(taxSum, decimals);
  }

  const shippingAmount = roundCurrency(Math.max(0, safeNumber(invoice.shippingAmount)), decimals);
  const total = roundCurrency(taxableSubtotal + taxTotal + shippingAmount, decimals);
  const amountPaid = roundCurrency(Math.max(0, safeNumber(invoice.amountPaid)), decimals);
  const balanceDue = roundCurrency(Math.max(0, total - amountPaid), decimals);

  return {
    subtotal,
    itemDiscountsTotal,
    discountAmount,
    taxableSubtotal,
    taxTotal,
    taxBreakdown,
    shippingAmount,
    total,
    amountPaid,
    balanceDue,
  };
}
