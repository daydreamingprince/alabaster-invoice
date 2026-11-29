import { describe, expect, it } from 'vitest';
import type { InvoiceDocument, LineItem } from '../types/invoice';
import {
  calculateInvoiceTotals,
  calculateLineItemDiscount,
  calculateLineItemGross,
  calculateLineItemNet,
  roundCurrency,
} from './calc';
import { CURRENCIES, CURRENCY_LIST, formatCurrency, getCurrencyInfo } from './currencies';
import { createSampleInvoice } from './defaults';

function makeItem(overrides: Partial<LineItem> = {}): LineItem {
  return {
    id: 'item-1',
    description: 'Consulting',
    quantity: 1,
    unitPrice: 100,
    taxRate: 0,
    ...overrides,
  };
}

function makeInvoice(overrides: Partial<InvoiceDocument> = {}): InvoiceDocument {
  const base = createSampleInvoice();
  return {
    ...base,
    currency: 'USD',
    items: [makeItem({ quantity: 2, unitPrice: 100, taxRate: 10 })],
    taxMode: 'none',
    globalTaxRate: 0,
    taxLabel: 'Tax',
    discountType: 'percent',
    discountValue: 0,
    shippingAmount: 0,
    amountPaid: 0,
    ...overrides,
  };
}

describe('roundCurrency', () => {
  it('handles classic floating-point midpoint drift accurately', () => {
    expect(roundCurrency(1.005, 2)).toBe(1.01);
    expect(roundCurrency(0.1 + 0.2, 2)).toBe(0.3);
    expect(roundCurrency(35.855, 2)).toBe(35.86);
    expect(roundCurrency(1.004, 2)).toBe(1);
  });

  it('supports 0-decimal rounding and negative values', () => {
    expect(roundCurrency(1234.5, 0)).toBe(1235);
    expect(roundCurrency(1234.49, 0)).toBe(1234);
    expect(roundCurrency(-1.005, 2)).toBe(-1.01);
  });

  it('normalizes non-finite values and -0 to 0', () => {
    expect(roundCurrency(Number.NaN, 2)).toBe(0);
    expect(roundCurrency(Number.POSITIVE_INFINITY, 2)).toBe(0);
    expect(Object.is(roundCurrency(-0, 2), 0)).toBe(true);
    expect(Object.is(roundCurrency(-0.0001, 2), 0)).toBe(true);
  });
});

describe('line item calculations', () => {
  it('computes gross, percent discount, fixed discount, and net', () => {
    const percentItem = makeItem({
      quantity: 3,
      unitPrice: 33.33,
      discount: 10,
      discountType: 'percent',
    });
    expect(calculateLineItemGross(percentItem)).toBe(99.99);
    expect(calculateLineItemDiscount(percentItem)).toBe(10);
    expect(calculateLineItemNet(percentItem)).toBe(89.99);

    const fixedItem = makeItem({
      quantity: 2,
      unitPrice: 50,
      discount: 25,
      discountType: 'fixed',
    });
    expect(calculateLineItemGross(fixedItem)).toBe(100);
    expect(calculateLineItemDiscount(fixedItem)).toBe(25);
    expect(calculateLineItemNet(fixedItem)).toBe(75);
  });

  it('clamps discounts and negative inputs safely', () => {
    const overDiscountPercent = makeItem({
      quantity: 1,
      unitPrice: 100,
      discount: 150,
      discountType: 'percent',
    });
    expect(calculateLineItemDiscount(overDiscountPercent)).toBe(100);
    expect(calculateLineItemNet(overDiscountPercent)).toBe(0);

    const overDiscountFixed = makeItem({
      quantity: 1,
      unitPrice: 40,
      discount: 99,
      discountType: 'fixed',
    });
    expect(calculateLineItemDiscount(overDiscountFixed)).toBe(40);
    expect(calculateLineItemNet(overDiscountFixed)).toBe(0);

    const negativeItem = makeItem({ quantity: -5, unitPrice: -20, discount: -10 });
    expect(calculateLineItemGross(negativeItem)).toBe(0);
    expect(calculateLineItemDiscount(negativeItem)).toBe(0);
    expect(calculateLineItemNet(negativeItem)).toBe(0);
  });
});

describe('calculateInvoiceTotals', () => {
  it('handles taxMode = none with shipping and partial payment', () => {
    const invoice = makeInvoice({
      items: [
        makeItem({ id: 'a', quantity: 2, unitPrice: 150 }),
        makeItem({ id: 'b', quantity: 1, unitPrice: 75.5 }),
      ],
      taxMode: 'none',
      shippingAmount: 24.5,
      amountPaid: 100,
    });

    const totals = calculateInvoiceTotals(invoice);
    expect(totals.subtotal).toBe(375.5);
    expect(totals.itemDiscountsTotal).toBe(0);
    expect(totals.discountAmount).toBe(0);
    expect(totals.taxableSubtotal).toBe(375.5);
    expect(totals.taxTotal).toBe(0);
    expect(totals.taxBreakdown).toEqual([]);
    expect(totals.shippingAmount).toBe(24.5);
    expect(totals.total).toBe(400);
    expect(totals.amountPaid).toBe(100);
    expect(totals.balanceDue).toBe(300);
  });

  it('applies per-item discounts before global discount and computes global tax', () => {
    const invoice = makeInvoice({
      items: [
        makeItem({
          id: 'a',
          quantity: 2,
          unitPrice: 100,
          discount: 10,
          discountType: 'percent', // net 180, itemDiscount 20
        }),
        makeItem({
          id: 'b',
          quantity: 1,
          unitPrice: 120,
          discount: 20,
          discountType: 'fixed', // net 100, itemDiscount 20
        }),
      ],
      discountType: 'percent',
      discountValue: 10, // 10% of 280 = 28 -> taxableSubtotal = 252
      taxMode: 'global',
      globalTaxRate: 8.5, // 252 * 0.085 = 21.42
      taxLabel: 'VAT',
      shippingAmount: 15,
      amountPaid: 50,
    });

    const totals = calculateInvoiceTotals(invoice);
    expect(totals.subtotal).toBe(280);
    expect(totals.itemDiscountsTotal).toBe(40);
    expect(totals.discountAmount).toBe(28);
    expect(totals.taxableSubtotal).toBe(252);
    expect(totals.taxTotal).toBe(21.42);
    expect(totals.taxBreakdown).toEqual([
      { rate: 8.5, label: 'VAT (8.5%)', taxableAmount: 252, taxAmount: 21.42 },
    ]);
    expect(totals.total).toBe(288.42);
    expect(totals.balanceDue).toBe(238.42);
  });

  it('groups per-item tax rates and allocates global discount proportionally', () => {
    const invoice = makeInvoice({
      items: [
        makeItem({ id: 'a', quantity: 1, unitPrice: 100, taxRate: 10 }),
        makeItem({ id: 'b', quantity: 1, unitPrice: 100, taxRate: 5 }),
        makeItem({ id: 'c', quantity: 1, unitPrice: 200, taxRate: 10 }),
        makeItem({ id: 'd', quantity: 1, unitPrice: 100, taxRate: 0 }),
      ],
      // subtotal = 500; global fixed discount = 50 (10% reduction across all items)
      discountType: 'fixed',
      discountValue: 50,
      taxMode: 'per-item',
      taxLabel: 'GST',
    });

    const totals = calculateInvoiceTotals(invoice);
    expect(totals.subtotal).toBe(500);
    expect(totals.discountAmount).toBe(50);
    expect(totals.taxableSubtotal).toBe(450);
    // 5% bucket: 100 * 0.9 = 90 -> tax 4.50
    // 10% bucket: (100 + 200) * 0.9 = 270 -> tax 27.00
    // 0% bucket omitted
    expect(totals.taxBreakdown).toEqual([
      { rate: 5, label: 'GST (5%)', taxableAmount: 90, taxAmount: 4.5 },
      { rate: 10, label: 'GST (10%)', taxableAmount: 270, taxAmount: 27 },
    ]);
    expect(totals.taxTotal).toBe(31.5);
    expect(totals.total).toBe(481.5);
  });

  it('clamps excessive fixed global discount and overpayment to 0', () => {
    const invoice = makeInvoice({
      items: [makeItem({ quantity: 1, unitPrice: 100 })],
      discountType: 'fixed',
      discountValue: 500,
      taxMode: 'global',
      globalTaxRate: 10,
      shippingAmount: 20,
      amountPaid: 50,
    });

    const totals = calculateInvoiceTotals(invoice);
    expect(totals.discountAmount).toBe(100);
    expect(totals.taxableSubtotal).toBe(0);
    expect(totals.taxTotal).toBe(0);
    expect(totals.total).toBe(20);
    expect(totals.balanceDue).toBe(0);
  });

  it('rounds to 0 decimals for JPY invoices', () => {
    const invoice = makeInvoice({
      currency: 'JPY',
      items: [makeItem({ quantity: 3, unitPrice: 333 })], // 999
      taxMode: 'global',
      globalTaxRate: 10, // 99.9 -> 100
      discountType: 'percent',
      discountValue: 0,
    });

    const totals = calculateInvoiceTotals(invoice);
    expect(totals.subtotal).toBe(999);
    expect(totals.taxTotal).toBe(100);
    expect(totals.total).toBe(1099);
    expect(formatCurrency(totals.total, 'JPY')).toMatch(/1,099/);
    expect(formatCurrency(totals.total, 'JPY')).not.toContain('.00');
  });
});

describe('currencies', () => {
  it('defines all 22 currencies with accurate decimal precision', () => {
    expect(CURRENCY_LIST).toHaveLength(22);
    expect(Object.keys(CURRENCIES)).toHaveLength(22);
    expect(getCurrencyInfo('JPY').decimals).toBe(0);
    expect(getCurrencyInfo('KRW').decimals).toBe(0);
    expect(getCurrencyInfo('USD').decimals).toBe(2);
    expect(formatCurrency(1234.5, 'USD')).toBe('$1,234.50');
  });
});
