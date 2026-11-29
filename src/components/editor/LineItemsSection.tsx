import {
  ListOrdered,
  Plus,
  Copy,
  ArrowUp,
  ArrowDown,
  Trash2,
  Percent,
  X,
} from 'lucide-react';
import type {
  DiscountType,
  InvoiceDocument,
  LineItem,
  TaxMode,
} from '../../types/invoice';
import { calculateInvoiceTotals, calculateLineItemNet } from '../../lib/calc';
import { formatCurrency, getCurrencyInfo } from '../../lib/currencies';
import { generateId } from '../../lib/defaults';

export interface LineItemsSectionProps {
  invoice: InvoiceDocument;
  onChange: (updater: (prev: InvoiceDocument) => InvoiceDocument) => void;
}

const inputBaseClass =
  'w-full rounded-lg border border-[var(--builder-border)] bg-[var(--builder-elevated)] px-2.5 py-1.5 text-sm text-[var(--builder-ink)] placeholder:text-[var(--builder-muted)]/60 transition-colors focus:border-[var(--builder-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--builder-ink)]/10';

function parseNonNegativeNumber(raw: string): number {
  if (raw.trim() === '') return 0;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return parsed;
}

export function LineItemsSection({ invoice, onChange }: LineItemsSectionProps) {
  const currencyInfo = getCurrencyInfo(invoice.currency);
  const totals = calculateInvoiceTotals(invoice);

  const updateItem = (
    itemId: string,
    updater: (item: LineItem) => LineItem,
  ) => {
    onChange((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId ? updater(item) : item,
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleAddItem = () => {
    const newItem: LineItem = {
      id: generateId(),
      description: '',
      details: '',
      quantity: 1,
      unitPrice: 0,
      taxRate: invoice.taxMode === 'per-item' ? invoice.globalTaxRate : 0,
      unit: '',
    };
    onChange((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleDuplicateItem = (index: number) => {
    onChange((prev) => {
      const source = prev.items[index];
      if (!source) return prev;
      const copy: LineItem = { ...source, id: generateId() };
      const next = [...prev.items];
      next.splice(index + 1, 0, copy);
      return {
        ...prev,
        items: next,
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleMoveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= invoice.items.length) return;
    onChange((prev) => {
      const next = [...prev.items];
      const [moved] = next.splice(index, 1);
      if (!moved) return prev;
      next.splice(target, 0, moved);
      return {
        ...prev,
        items: next,
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleDeleteItem = (itemId: string) => {
    onChange((prev) => {
      if (prev.items.length <= 1) {
        return {
          ...prev,
          items: [
            {
              id: generateId(),
              description: '',
              details: '',
              quantity: 1,
              unitPrice: 0,
              taxRate: 0,
              unit: '',
            },
          ],
          updatedAt: new Date().toISOString(),
        };
      }
      return {
        ...prev,
        items: prev.items.filter((item) => item.id !== itemId),
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const setTaxMode = (mode: TaxMode) => {
    onChange((prev) => ({
      ...prev,
      taxMode: mode,
      updatedAt: new Date().toISOString(),
    }));
  };

  const setGlobalDiscountType = (discountType: DiscountType) => {
    onChange((prev) => ({
      ...prev,
      discountType,
      updatedAt: new Date().toISOString(),
    }));
  };

  return (
    <section
      aria-labelledby="line-items-heading"
      className="rounded-xl border border-[var(--builder-border)] bg-[var(--builder-surface)] p-4 sm:p-5"
    >
      {/* Header */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ListOrdered
            className="h-4 w-4 text-[var(--builder-muted)]"
            aria-hidden="true"
          />
          <h2
            id="line-items-heading"
            className="text-sm font-semibold tracking-tight text-[var(--builder-ink)]"
          >
            Line Items
          </h2>
          <span className="rounded-full bg-[var(--builder-canvas)] px-2 py-0.5 text-[11px] font-medium text-[var(--builder-muted)] tabular-nums">
            {invoice.items.length}
          </span>
        </div>
      </div>

      {/* Items List */}
      <div className="space-y-3">
        {invoice.items.map((item, index) => {
          const lineNet = calculateLineItemNet(item, currencyInfo.decimals);
          const hasItemDiscount =
            item.discount !== undefined && item.discountType !== undefined;

          return (
            <div
              key={item.id}
              className="rounded-xl border border-[var(--builder-border)] bg-[var(--builder-canvas)]/55 p-3 sm:p-3.5"
            >
              {/* Item Header: Index + Controls */}
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold tracking-wide text-[var(--builder-muted)] uppercase tabular-nums">
                  Item {index + 1}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleMoveItem(index, -1)}
                    disabled={index === 0}
                    aria-label={`Move item ${index + 1} up`}
                    title="Move up"
                    className="rounded-md p-1 text-[var(--builder-muted)] transition-colors hover:bg-[var(--builder-elevated)] hover:text-[var(--builder-ink)] disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveItem(index, 1)}
                    disabled={index === invoice.items.length - 1}
                    aria-label={`Move item ${index + 1} down`}
                    title="Move down"
                    className="rounded-md p-1 text-[var(--builder-muted)] transition-colors hover:bg-[var(--builder-elevated)] hover:text-[var(--builder-ink)] disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateItem(index)}
                    aria-label={`Duplicate item ${index + 1}`}
                    title="Duplicate item"
                    className="rounded-md p-1 text-[var(--builder-muted)] transition-colors hover:bg-[var(--builder-elevated)] hover:text-[var(--builder-ink)]"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item.id)}
                    aria-label={`Delete item ${index + 1}`}
                    title={
                      invoice.items.length <= 1
                        ? 'Clear item'
                        : 'Delete item'
                    }
                    className="rounded-md p-1 text-[var(--builder-muted)] transition-colors hover:bg-red-500/10 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Description & Details */}
              <div className="space-y-2">
                <div>
                  <label
                    htmlFor={`item-desc-${item.id}`}
                    className="sr-only"
                  >
                    Item {index + 1} description
                  </label>
                  <input
                    id={`item-desc-${item.id}`}
                    type="text"
                    value={item.description}
                    onChange={(e) =>
                      updateItem(item.id, (prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Service or product description"
                    className={`${inputBaseClass} font-medium`}
                  />
                </div>

                <div>
                  <label
                    htmlFor={`item-details-${item.id}`}
                    className="sr-only"
                  >
                    Item {index + 1} details
                  </label>
                  <input
                    id={`item-details-${item.id}`}
                    type="text"
                    value={item.details ?? ''}
                    onChange={(e) =>
                      updateItem(item.id, (prev) => ({
                        ...prev,
                        details: e.target.value,
                      }))
                    }
                    placeholder="Additional details or scope (optional)"
                    className={`${inputBaseClass} text-xs`}
                  />
                </div>
              </div>

              {/* Numeric Row */}
              <div
                className={`mt-2.5 grid grid-cols-2 gap-2 ${
                  invoice.taxMode === 'per-item'
                    ? 'sm:grid-cols-12'
                    : 'sm:grid-cols-10'
                }`}
              >
                {/* Quantity */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor={`item-qty-${item.id}`}
                    className="mb-1 block text-[11px] font-medium text-[var(--builder-muted)]"
                  >
                    Qty
                  </label>
                  <input
                    id={`item-qty-${item.id}`}
                    type="number"
                    min="0"
                    step="any"
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(item.id, (prev) => ({
                        ...prev,
                        quantity: parseNonNegativeNumber(e.target.value),
                      }))
                    }
                    className={`${inputBaseClass} tabular-nums`}
                  />
                </div>

                {/* Unit */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor={`item-unit-${item.id}`}
                    className="mb-1 block text-[11px] font-medium text-[var(--builder-muted)]"
                  >
                    Unit
                  </label>
                  <input
                    id={`item-unit-${item.id}`}
                    type="text"
                    value={item.unit ?? ''}
                    onChange={(e) =>
                      updateItem(item.id, (prev) => ({
                        ...prev,
                        unit: e.target.value,
                      }))
                    }
                    placeholder="hrs"
                    className={inputBaseClass}
                  />
                </div>

                {/* Unit Price */}
                <div className="sm:col-span-3">
                  <label
                    htmlFor={`item-price-${item.id}`}
                    className="mb-1 block text-[11px] font-medium text-[var(--builder-muted)]"
                  >
                    Rate ({currencyInfo.symbol})
                  </label>
                  <input
                    id={`item-price-${item.id}`}
                    type="number"
                    min="0"
                    step="any"
                    value={item.unitPrice}
                    onChange={(e) =>
                      updateItem(item.id, (prev) => ({
                        ...prev,
                        unitPrice: parseNonNegativeNumber(e.target.value),
                      }))
                    }
                    className={`${inputBaseClass} tabular-nums`}
                  />
                </div>

                {/* Per-item Tax Rate */}
                {invoice.taxMode === 'per-item' && (
                  <div className="sm:col-span-2">
                    <label
                      htmlFor={`item-tax-${item.id}`}
                      className="mb-1 block text-[11px] font-medium text-[var(--builder-muted)]"
                    >
                      Tax %
                    </label>
                    <input
                      id={`item-tax-${item.id}`}
                      type="number"
                      min="0"
                      max="100"
                      step="any"
                      value={item.taxRate}
                      onChange={(e) =>
                        updateItem(item.id, (prev) => ({
                          ...prev,
                          taxRate: parseNonNegativeNumber(e.target.value),
                        }))
                      }
                      className={`${inputBaseClass} tabular-nums`}
                    />
                  </div>
                )}

                {/* Line Total */}
                <div className="col-span-2 flex flex-col justify-end sm:col-span-3 sm:items-end">
                  <span className="mb-1 text-[11px] font-medium text-[var(--builder-muted)]">
                    Amount
                  </span>
                  <div className="flex h-[34px] items-center text-sm font-semibold text-[var(--builder-ink)] tabular-nums">
                    {formatCurrency(lineNet, invoice.currency)}
                  </div>
                </div>
              </div>

              {/* Optional Per-Item Discount */}
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--builder-border)]/70 pt-2">
                {!hasItemDiscount ? (
                  <button
                    type="button"
                    onClick={() =>
                      updateItem(item.id, (prev) => ({
                        ...prev,
                        discount: 0,
                        discountType: 'percent',
                      }))
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--builder-muted)] transition-colors hover:text-[var(--builder-ink)]"
                  >
                    <Percent className="h-3 w-3" aria-hidden="true" />
                    Add item discount
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <label
                      htmlFor={`item-discount-${item.id}`}
                      className="text-[11px] font-medium text-[var(--builder-muted)]"
                    >
                      Item discount:
                    </label>
                    <input
                      id={`item-discount-${item.id}`}
                      type="number"
                      min="0"
                      step="any"
                      value={item.discount ?? 0}
                      onChange={(e) =>
                        updateItem(item.id, (prev) => ({
                          ...prev,
                          discount: parseNonNegativeNumber(e.target.value),
                        }))
                      }
                      className="w-20 rounded-md border border-[var(--builder-border)] bg-[var(--builder-elevated)] px-2 py-1 text-xs text-[var(--builder-ink)] tabular-nums focus:border-[var(--builder-ink)] focus:outline-none"
                    />
                    <div
                      role="group"
                      aria-label={`Item ${index + 1} discount type`}
                      className="inline-flex rounded-md border border-[var(--builder-border)] bg-[var(--builder-elevated)] p-0.5"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          updateItem(item.id, (prev) => ({
                            ...prev,
                            discountType: 'percent',
                          }))
                        }
                        aria-pressed={item.discountType === 'percent'}
                        className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                          item.discountType === 'percent'
                            ? 'bg-[var(--builder-ink)] text-[var(--builder-elevated)]'
                            : 'text-[var(--builder-muted)]'
                        }`}
                      >
                        %
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateItem(item.id, (prev) => ({
                            ...prev,
                            discountType: 'fixed',
                          }))
                        }
                        aria-pressed={item.discountType === 'fixed'}
                        className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                          item.discountType === 'fixed'
                            ? 'bg-[var(--builder-ink)] text-[var(--builder-elevated)]'
                            : 'text-[var(--builder-muted)]'
                        }`}
                      >
                        {currencyInfo.symbol}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateItem(item.id, (prev) => {
                          const next = { ...prev };
                          delete next.discount;
                          delete next.discountType;
                          return next;
                        })
                      }
                      aria-label={`Remove item ${index + 1} discount`}
                      title="Remove item discount"
                      className="rounded p-1 text-[var(--builder-muted)] hover:bg-[var(--builder-elevated)] hover:text-[var(--builder-ink)]"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Item Button */}
      <button
        type="button"
        onClick={handleAddItem}
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[var(--builder-border-strong)] bg-[var(--builder-elevated)]/60 px-3 py-2 text-xs font-medium text-[var(--builder-ink)] transition-colors hover:border-[var(--builder-ink)] hover:bg-[var(--builder-elevated)]"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        Add Line Item
      </button>

      {/* Tax, Discount, Shipping & Paid Controls */}
      <hr className="my-5 border-[var(--builder-border)]" />

      <div className="space-y-4">
        {/* Tax Mode */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs font-medium text-[var(--builder-muted)]">
            Tax Mode
          </span>
          <div
            role="group"
            aria-label="Tax mode"
            className="inline-flex rounded-lg border border-[var(--builder-border)] bg-[var(--builder-canvas)] p-0.5"
          >
            {(
              [
                { value: 'none', label: 'None' },
                { value: 'global', label: 'Global' },
                { value: 'per-item', label: 'Per-Item' },
              ] as const
            ).map((opt) => {
              const active = invoice.taxMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTaxMode(opt.value)}
                  aria-pressed={active}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[var(--builder-elevated)] text-[var(--builder-ink)] shadow-xs'
                      : 'text-[var(--builder-muted)] hover:text-[var(--builder-ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tax Label & Global Tax Rate */}
        {invoice.taxMode !== 'none' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="invoice-tax-label"
                className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
              >
                Tax Label
              </label>
              <input
                id="invoice-tax-label"
                type="text"
                value={invoice.taxLabel}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    taxLabel: e.target.value,
                    updatedAt: new Date().toISOString(),
                  }))
                }
                placeholder="Tax / VAT / GST"
                className={inputBaseClass}
              />
            </div>

            {invoice.taxMode === 'global' && (
              <div>
                <label
                  htmlFor="invoice-global-tax-rate"
                  className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
                >
                  Tax Rate (%)
                </label>
                <input
                  id="invoice-global-tax-rate"
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  value={invoice.globalTaxRate}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      globalTaxRate: parseNonNegativeNumber(e.target.value),
                      updatedAt: new Date().toISOString(),
                    }))
                  }
                  className={`${inputBaseClass} tabular-nums`}
                />
              </div>
            )}
          </div>
        )}

        {/* Global Discount, Shipping, Amount Paid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {/* Global Discount */}
          <div>
            <label
              htmlFor="invoice-discount-value"
              className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
            >
              Discount
            </label>
            <div className="flex gap-1">
              <input
                id="invoice-discount-value"
                type="number"
                min="0"
                step="any"
                value={invoice.discountValue}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    discountValue: parseNonNegativeNumber(e.target.value),
                    updatedAt: new Date().toISOString(),
                  }))
                }
                className={`${inputBaseClass} tabular-nums`}
              />
              <div
                role="group"
                aria-label="Global discount type"
                className="inline-flex shrink-0 rounded-lg border border-[var(--builder-border)] bg-[var(--builder-canvas)] p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setGlobalDiscountType('percent')}
                  aria-pressed={invoice.discountType === 'percent'}
                  className={`rounded-md px-2 text-xs font-medium ${
                    invoice.discountType === 'percent'
                      ? 'bg-[var(--builder-elevated)] text-[var(--builder-ink)] shadow-xs'
                      : 'text-[var(--builder-muted)]'
                  }`}
                >
                  %
                </button>
                <button
                  type="button"
                  onClick={() => setGlobalDiscountType('fixed')}
                  aria-pressed={invoice.discountType === 'fixed'}
                  className={`rounded-md px-2 text-xs font-medium ${
                    invoice.discountType === 'fixed'
                      ? 'bg-[var(--builder-elevated)] text-[var(--builder-ink)] shadow-xs'
                      : 'text-[var(--builder-muted)]'
                  }`}
                >
                  {currencyInfo.symbol}
                </button>
              </div>
            </div>
          </div>

          {/* Shipping / Handling */}
          <div>
            <label
              htmlFor="invoice-shipping"
              className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
            >
              Shipping ({currencyInfo.symbol})
            </label>
            <input
              id="invoice-shipping"
              type="number"
              min="0"
              step="any"
              value={invoice.shippingAmount}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  shippingAmount: parseNonNegativeNumber(e.target.value),
                  updatedAt: new Date().toISOString(),
                }))
              }
              className={`${inputBaseClass} tabular-nums`}
            />
          </div>

          {/* Amount Paid */}
          <div>
            <label
              htmlFor="invoice-amount-paid"
              className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
            >
              Amount Paid ({currencyInfo.symbol})
            </label>
            <input
              id="invoice-amount-paid"
              type="number"
              min="0"
              step="any"
              value={invoice.amountPaid}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  amountPaid: parseNonNegativeNumber(e.target.value),
                  updatedAt: new Date().toISOString(),
                }))
              }
              className={`${inputBaseClass} tabular-nums`}
            />
          </div>
        </div>

        {/* Compact Live Summary Strip */}
        <div className="rounded-lg border border-[var(--builder-border)] bg-[var(--builder-canvas)]/70 px-3.5 py-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[var(--builder-muted)]">
            <span>
              Subtotal:{' '}
              <strong className="font-medium text-[var(--builder-ink)] tabular-nums">
                {formatCurrency(totals.subtotal, invoice.currency)}
              </strong>
            </span>
            {totals.discountAmount > 0 && (
              <span>
                Discount:{' '}
                <strong className="font-medium text-[var(--builder-ink)] tabular-nums">
                  -{formatCurrency(totals.discountAmount, invoice.currency)}
                </strong>
              </span>
            )}
            {totals.taxTotal > 0 && (
              <span>
                {invoice.taxLabel || 'Tax'}:{' '}
                <strong className="font-medium text-[var(--builder-ink)] tabular-nums">
                  {formatCurrency(totals.taxTotal, invoice.currency)}
                </strong>
              </span>
            )}
            {totals.shippingAmount > 0 && (
              <span>
                Shipping:{' '}
                <strong className="font-medium text-[var(--builder-ink)] tabular-nums">
                  {formatCurrency(totals.shippingAmount, invoice.currency)}
                </strong>
              </span>
            )}
            <span className="ml-auto text-sm font-semibold text-[var(--builder-ink)] tabular-nums">
              {totals.amountPaid > 0 ? 'Balance Due: ' : 'Total: '}
              {formatCurrency(
                totals.amountPaid > 0 ? totals.balanceDue : totals.total,
                invoice.currency,
              )}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
