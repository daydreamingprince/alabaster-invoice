import type { InvoiceDocument, LineItem, PartyInfo } from '../../types/invoice';
import type { InvoiceLayoutProps } from './ClassicLedgerLayout';
import { calculateLineItemNet } from '../../lib/calc';
import { formatCurrency } from '../../lib/currencies';

function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return dateStr;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month, day));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function formatQuantity(qty: number): string {
  if (!Number.isFinite(qty)) return '0';
  return Number.isInteger(qty) ? String(qty) : String(Number(qty.toFixed(4)));
}

function hasPartyContent(party: PartyInfo): boolean {
  return Boolean(
    party.name.trim() ||
      party.address.trim() ||
      party.email.trim() ||
      party.phone.trim() ||
      party.website?.trim() ||
      party.taxId.trim(),
  );
}

function formatItemDiscount(item: LineItem, currency: InvoiceDocument['currency']): string {
  const val = item.discount ?? 0;
  if (val <= 0) return '—';
  if (item.discountType === 'fixed') {
    return `−${formatCurrency(val, currency)}`;
  }
  return `−${val}%`;
}

export function ModernMinimalLayout({ invoice, totals, decimals }: InvoiceLayoutProps) {
  const accent = invoice.accentColor || '#1c1917';
  const hasShipTo = Boolean(invoice.shipToEnabled && invoice.shipTo?.trim());
  const hasItemDiscounts = invoice.items.some((item) => (item.discount ?? 0) > 0);
  const showPerItemTax = invoice.taxMode === 'per-item';

  const { payment } = invoice;
  const hasPayment = Boolean(
    payment.bankName.trim() ||
      payment.accountName.trim() ||
      payment.accountNumber.trim() ||
      payment.routingCode.trim() ||
      payment.paymentLink.trim() ||
      payment.instructions.trim(),
  );
  const hasNotes = Boolean(invoice.notes.trim());
  const hasTerms = Boolean(invoice.terms.trim());

  const showTaxRows =
    invoice.taxMode !== 'none' &&
    (totals.taxBreakdown.length > 0 || totals.taxTotal > 0);

  const highlightLabel = totals.amountPaid > 0 ? 'Balance Due' : 'Total Due';
  const highlightValue = totals.amountPaid > 0 ? totals.balanceDue : totals.total;

  return (
    <div className="flex min-h-full flex-col font-sans text-[#1c1917]">
      {/* Crisp full-bleed top accent bar */}
      <div className="h-[6px] w-full shrink-0" style={{ backgroundColor: accent }} />

      <div className="flex flex-1 flex-col px-12 py-10">
        {/* Top Header: Title + Logo */}
        <header className="flex items-start justify-between gap-6">
          <div>
            <h1 className="text-[28px] font-semibold leading-none tracking-[-0.03em] text-[#1c1917]">
              {invoice.title.trim() || 'INVOICE'}
            </h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {invoice.invoiceNumber.trim() && (
                <span
                  className="inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[11.5px] font-medium tabular-nums"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${accent} 10%, #ffffff)`,
                    color: accent,
                  }}
                >
                  {invoice.invoiceNumber}
                </span>
              )}
              {invoice.poNumber?.trim() && (
                <span className="inline-flex items-center rounded-md bg-[#f5f3ef] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#57534e]">
                  PO {invoice.poNumber}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col items-end text-right">
            {invoice.logoDataUrl && (
              <img
                src={invoice.logoDataUrl}
                alt={invoice.sender.name ? `${invoice.sender.name} logo` : 'Company logo'}
                className="mb-2 max-h-12 max-w-[180px] object-contain object-right"
              />
            )}
            <div className="flex gap-6 text-[11.5px]">
              <div>
                <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#78716c]">
                  Issued
                </div>
                <div className="mt-0.5 font-medium tabular-nums text-[#1c1917]">
                  {formatDisplayDate(invoice.issueDate)}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#78716c]">
                  Due
                </div>
                <div className="mt-0.5 font-semibold tabular-nums text-[#1c1917]">
                  {formatDisplayDate(invoice.dueDate)}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Parties Grid: From / Bill To / optional Ship To */}
        <section
          className={`mt-9 grid gap-7 ${hasShipTo ? 'grid-cols-3' : 'grid-cols-2'}`}
        >
          {/* From */}
          <div>
            <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#78716c]">
              From
            </div>
            {hasPartyContent(invoice.sender) ? (
              <div className="space-y-0.5 text-[11.5px] leading-[1.55] text-[#57534e]">
                {invoice.sender.name.trim() && (
                  <div className="text-[13px] font-semibold text-[#1c1917]">
                    {invoice.sender.name}
                  </div>
                )}
                {invoice.sender.address.trim() && (
                  <div className="whitespace-pre-line">{invoice.sender.address}</div>
                )}
                {invoice.sender.email.trim() && <div>{invoice.sender.email}</div>}
                {invoice.sender.phone.trim() && <div>{invoice.sender.phone}</div>}
                {invoice.sender.website?.trim() && <div>{invoice.sender.website}</div>}
                {invoice.sender.taxId.trim() && (
                  <div className="pt-0.5 text-[11px] text-[#78716c]">
                    Tax ID: <span className="font-mono text-[#44403c]">{invoice.sender.taxId}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-[12px] text-[#a8a29e]">—</div>
            )}
          </div>

          {/* Bill To */}
          <div>
            <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#78716c]">
              Bill To
            </div>
            {hasPartyContent(invoice.recipient) ? (
              <div className="space-y-0.5 text-[11.5px] leading-[1.55] text-[#57534e]">
                {invoice.recipient.name.trim() && (
                  <div className="text-[13px] font-semibold text-[#1c1917]">
                    {invoice.recipient.name}
                  </div>
                )}
                {invoice.recipient.address.trim() && (
                  <div className="whitespace-pre-line">{invoice.recipient.address}</div>
                )}
                {invoice.recipient.email.trim() && <div>{invoice.recipient.email}</div>}
                {invoice.recipient.phone.trim() && <div>{invoice.recipient.phone}</div>}
                {invoice.recipient.website?.trim() && <div>{invoice.recipient.website}</div>}
                {invoice.recipient.taxId.trim() && (
                  <div className="pt-0.5 text-[11px] text-[#78716c]">
                    Tax ID:{' '}
                    <span className="font-mono text-[#44403c]">{invoice.recipient.taxId}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-[12px] text-[#a8a29e]">—</div>
            )}
          </div>

          {/* Optional Ship To */}
          {hasShipTo && (
            <div>
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#78716c]">
                Ship To
              </div>
              <div className="whitespace-pre-line text-[11.5px] leading-[1.55] text-[#57534e]">
                {invoice.shipTo}
              </div>
            </div>
          )}
        </section>

        {/* Line Items Table */}
        <section className="mt-9 flex-1">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[#faf8f5] text-[10px] font-semibold uppercase tracking-[0.09em] text-[#78716c]">
                <th className="rounded-l-md py-2.5 pl-3 pr-4 font-semibold">Item</th>
                <th className="w-[82px] py-2.5 px-2 text-right font-semibold">Qty</th>
                <th className="w-[104px] py-2.5 px-2 text-right font-semibold">Unit Price</th>
                {hasItemDiscounts && (
                  <th className="w-[82px] py-2.5 px-2 text-right font-semibold">Discount</th>
                )}
                {showPerItemTax && (
                  <th className="w-[66px] py-2.5 px-2 text-right font-semibold">Tax</th>
                )}
                <th className="w-[114px] rounded-r-md py-2.5 pl-2 pr-3 text-right font-semibold">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0ece6] text-[12px]">
              {invoice.items.length === 0 ? (
                <tr>
                  <td
                    colSpan={4 + (hasItemDiscounts ? 1 : 0) + (showPerItemTax ? 1 : 0)}
                    className="py-10 text-center text-[12px] text-[#a8a29e]"
                  >
                    No line items
                  </td>
                </tr>
              ) : (
                invoice.items.map((item) => {
                  const lineNet = calculateLineItemNet(item, decimals);
                  return (
                    <tr key={item.id} className="invoice-avoid-break align-top">
                      <td className="py-3.5 pl-3 pr-4">
                        <div className="font-medium text-[#1c1917]">
                          {item.description.trim() || 'Untitled item'}
                        </div>
                        {item.details?.trim() && (
                          <div className="mt-0.5 whitespace-pre-line text-[11px] leading-[1.45] text-[#78716c]">
                            {item.details}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-2 text-right tabular-nums text-[#44403c]">
                        <span>{formatQuantity(item.quantity)}</span>
                        {item.unit?.trim() && (
                          <span className="ml-1 text-[10.5px] text-[#78716c]">{item.unit}</span>
                        )}
                      </td>
                      <td className="py-3.5 px-2 text-right tabular-nums text-[#44403c]">
                        {formatCurrency(item.unitPrice, invoice.currency)}
                      </td>
                      {hasItemDiscounts && (
                        <td className="py-3.5 px-2 text-right tabular-nums text-[#78716c]">
                          {formatItemDiscount(item, invoice.currency)}
                        </td>
                      )}
                      {showPerItemTax && (
                        <td className="py-3.5 px-2 text-right tabular-nums text-[#78716c]">
                          {item.taxRate ? `${item.taxRate}%` : '0%'}
                        </td>
                      )}
                      <td className="py-3.5 pl-2 pr-3 text-right font-medium tabular-nums text-[#1c1917]">
                        {formatCurrency(lineNet, invoice.currency)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {/* Totals & Subtle Tinted Highlight Box */}
          <div className="invoice-avoid-break mt-7 flex justify-end">
            <div className="w-[310px] space-y-2 text-[12px]">
              <div className="flex items-center justify-between px-3 text-[#57534e]">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#1c1917]">
                  {formatCurrency(totals.subtotal, invoice.currency)}
                </span>
              </div>

              {totals.discountAmount > 0 && (
                <div className="flex items-center justify-between px-3 text-[#57534e]">
                  <span>
                    Discount
                    {invoice.discountType === 'percent' && invoice.discountValue > 0
                      ? ` (${invoice.discountValue}%)`
                      : ''}
                  </span>
                  <span className="tabular-nums text-[#1c1917]">
                    −{formatCurrency(totals.discountAmount, invoice.currency)}
                  </span>
                </div>
              )}

              {showTaxRows &&
                (totals.taxBreakdown.length > 0 ? (
                  totals.taxBreakdown.map((row, idx) => (
                    <div
                      key={`${row.label}-${row.rate}-${idx}`}
                      className="flex items-center justify-between px-3 text-[#57534e]"
                    >
                      <span>{row.label}</span>
                      <span className="tabular-nums text-[#1c1917]">
                        {formatCurrency(row.taxAmount, invoice.currency)}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="flex items-center justify-between px-3 text-[#57534e]">
                    <span>{invoice.taxLabel || 'Tax'}</span>
                    <span className="tabular-nums text-[#1c1917]">
                      {formatCurrency(totals.taxTotal, invoice.currency)}
                    </span>
                  </div>
                ))}

              {totals.shippingAmount > 0 && (
                <div className="flex items-center justify-between px-3 text-[#57534e]">
                  <span>Shipping</span>
                  <span className="tabular-nums text-[#1c1917]">
                    {formatCurrency(totals.shippingAmount, invoice.currency)}
                  </span>
                </div>
              )}

              {totals.amountPaid > 0 && (
                <>
                  <div className="flex items-center justify-between border-t border-[#ece7e1] px-3 pt-2 font-medium text-[#1c1917]">
                    <span>Total</span>
                    <span className="tabular-nums">
                      {formatCurrency(totals.total, invoice.currency)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-3 text-[#57534e]">
                    <span>Amount Paid</span>
                    <span className="tabular-nums text-[#44403c]">
                      −{formatCurrency(totals.amountPaid, invoice.currency)}
                    </span>
                  </div>
                </>
              )}

              {/* Tinted Total Highlight Box */}
              <div
                className="mt-2 flex items-baseline justify-between rounded-lg px-3.5 py-3"
                style={{
                  backgroundColor: `color-mix(in srgb, ${accent} 8%, #ffffff)`,
                  borderLeft: `3px solid ${accent}`,
                }}
              >
                <div>
                  <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#57534e]">
                    {highlightLabel}
                  </div>
                  <div className="font-mono text-[10px] text-[#78716c]">{invoice.currency}</div>
                </div>
                <div
                  className="text-[20px] font-semibold tabular-nums tracking-[-0.02em]"
                  style={{ color: accent }}
                >
                  {formatCurrency(highlightValue, invoice.currency)}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Payment Instructions, Notes & Terms */}
        {(hasPayment || hasNotes || hasTerms) && (
          <footer className="invoice-avoid-break mt-10 space-y-5">
            {hasPayment && (
              <div className="rounded-lg border border-[#ece7e1] bg-[#faf8f5] p-4">
                <div className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#78716c]">
                  Payment Details
                </div>
                <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-[11px] text-[#44403c]">
                  {payment.bankName.trim() && (
                    <div>
                      <span className="block text-[10px] text-[#78716c]">Bank</span>
                      <span className="font-medium text-[#1c1917]">{payment.bankName}</span>
                    </div>
                  )}
                  {payment.accountName.trim() && (
                    <div>
                      <span className="block text-[10px] text-[#78716c]">Account Name</span>
                      <span className="font-medium text-[#1c1917]">{payment.accountName}</span>
                    </div>
                  )}
                  {payment.accountNumber.trim() && (
                    <div>
                      <span className="block text-[10px] text-[#78716c]">Account Number</span>
                      <span className="font-mono text-[#1c1917]">{payment.accountNumber}</span>
                    </div>
                  )}
                  {payment.routingCode.trim() && (
                    <div>
                      <span className="block text-[10px] text-[#78716c]">
                        Routing / IBAN / SWIFT
                      </span>
                      <span className="font-mono text-[#1c1917]">{payment.routingCode}</span>
                    </div>
                  )}
                  {payment.paymentLink.trim() && (
                    <div className="col-span-2">
                      <span className="block text-[10px] text-[#78716c]">Payment Link</span>
                      <span className="break-all font-medium text-[#1c1917] underline decoration-[#d6d3d1] underline-offset-2">
                        {payment.paymentLink}
                      </span>
                    </div>
                  )}
                </div>
                {payment.instructions.trim() && (
                  <p className="mt-2.5 border-t border-[#e7e2dc] pt-2.5 whitespace-pre-line text-[11px] leading-[1.5] text-[#57534e]">
                    {payment.instructions}
                  </p>
                )}
              </div>
            )}

            {(hasNotes || hasTerms) && (
              <div className="grid grid-cols-2 gap-6 border-t border-[#ece7e1] pt-4">
                {hasNotes && (
                  <div className={hasTerms ? '' : 'col-span-2'}>
                    <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#78716c]">
                      Notes
                    </div>
                    <p className="whitespace-pre-line text-[11px] leading-[1.55] text-[#57534e]">
                      {invoice.notes}
                    </p>
                  </div>
                )}
                {hasTerms && (
                  <div className={hasNotes ? '' : 'col-span-2'}>
                    <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#78716c]">
                      Terms &amp; Conditions
                    </div>
                    <p className="whitespace-pre-line text-[11px] leading-[1.55] text-[#78716c]">
                      {invoice.terms}
                    </p>
                  </div>
                )}
              </div>
            )}
          </footer>
        )}
      </div>
    </div>
  );
}
