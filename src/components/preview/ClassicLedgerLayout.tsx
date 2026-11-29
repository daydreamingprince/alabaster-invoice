import type { InvoiceDocument, InvoiceTotals, LineItem, PartyInfo } from '../../types/invoice';
import { calculateLineItemNet } from '../../lib/calc';
import { formatCurrency } from '../../lib/currencies';

export interface InvoiceLayoutProps {
  invoice: InvoiceDocument;
  totals: InvoiceTotals;
  decimals: number;
}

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

export function ClassicLedgerLayout({ invoice, totals, decimals }: InvoiceLayoutProps) {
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

  return (
    <div className="flex min-h-full flex-col px-12 py-11 text-[#1c1917]">
      {/* Top accent rule */}
      <div className="mb-8 h-[2px] w-full" style={{ backgroundColor: accent }} />

      {/* 2-Column Editorial Ledger Header */}
      <header className="grid grid-cols-12 items-start gap-6 pb-7 border-b border-[#d6d3d1]">
        {/* Sender Identity */}
        <div className="col-span-7 space-y-2.5">
          {invoice.logoDataUrl && (
            <img
              src={invoice.logoDataUrl}
              alt={invoice.sender.name ? `${invoice.sender.name} logo` : 'Company logo'}
              className="mb-3 max-h-14 max-w-[190px] object-contain object-left"
            />
          )}
          {invoice.sender.name.trim() && (
            <div className="text-[16px] font-semibold tracking-[-0.01em] text-[#1c1917]">
              {invoice.sender.name}
            </div>
          )}
          <div className="space-y-0.5 text-[11.5px] leading-[1.55] text-[#57534e]">
            {invoice.sender.address.trim() && (
              <div className="whitespace-pre-line">{invoice.sender.address}</div>
            )}
            <div className="flex flex-wrap gap-x-3 gap-y-0.5">
              {invoice.sender.email.trim() && <span>{invoice.sender.email}</span>}
              {invoice.sender.phone.trim() && <span>{invoice.sender.phone}</span>}
              {invoice.sender.website?.trim() && <span>{invoice.sender.website}</span>}
            </div>
            {invoice.sender.taxId.trim() && (
              <div className="pt-0.5 text-[11px] text-[#78716c]">
                Tax ID: <span className="font-mono text-[#44403c]">{invoice.sender.taxId}</span>
              </div>
            )}
          </div>
        </div>

        {/* Document Title & Structured Ledger Metadata */}
        <div className="col-span-5 text-right">
          <h1
            className="font-serif text-[40px] leading-[0.95] font-normal tracking-[-0.01em]"
            style={{ color: accent }}
          >
            {invoice.title.trim() || 'INVOICE'}
          </h1>

          <dl className="mt-4 divide-y divide-[#ece7e1] border-y border-[#d6d3d1] text-[11.5px]">
            <div className="flex items-center justify-between py-1.5">
              <dt className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#78716c]">
                Invoice No.
              </dt>
              <dd className="font-mono font-medium tabular-nums text-[#1c1917]">
                {invoice.invoiceNumber.trim() || '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <dt className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#78716c]">
                Issue Date
              </dt>
              <dd className="tabular-nums text-[#292524]">
                {formatDisplayDate(invoice.issueDate)}
              </dd>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <dt className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#78716c]">
                Due Date
              </dt>
              <dd className="font-medium tabular-nums text-[#1c1917]">
                {formatDisplayDate(invoice.dueDate)}
              </dd>
            </div>
            {invoice.poNumber?.trim() && (
              <div className="flex items-center justify-between py-1.5">
                <dt className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#78716c]">
                  PO Number
                </dt>
                <dd className="font-mono tabular-nums text-[#292524]">{invoice.poNumber}</dd>
              </div>
            )}
          </dl>
        </div>
      </header>

      {/* Bill To / Ship To Ledger Band */}
      <section
        className={`grid gap-8 py-6 border-b border-[#e7e2dc] ${
          hasShipTo ? 'grid-cols-12' : 'grid-cols-12'
        }`}
      >
        <div className={hasShipTo ? 'col-span-6' : 'col-span-7'}>
          <div className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.15em] text-[#78716c]">
            Bill To
          </div>
          {hasPartyContent(invoice.recipient) ? (
            <div className="space-y-0.5 text-[11.5px] leading-[1.55] text-[#57534e]">
              {invoice.recipient.name.trim() && (
                <div className="text-[13.5px] font-semibold text-[#1c1917]">
                  {invoice.recipient.name}
                </div>
              )}
              {invoice.recipient.address.trim() && (
                <div className="whitespace-pre-line">{invoice.recipient.address}</div>
              )}
              <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                {invoice.recipient.email.trim() && <span>{invoice.recipient.email}</span>}
                {invoice.recipient.phone.trim() && <span>{invoice.recipient.phone}</span>}
                {invoice.recipient.website?.trim() && <span>{invoice.recipient.website}</span>}
              </div>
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

        {hasShipTo && (
          <div className="col-span-6 border-l border-[#ece7e1] pl-6">
            <div className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.15em] text-[#78716c]">
              Ship To
            </div>
            <div className="whitespace-pre-line text-[11.5px] leading-[1.55] text-[#57534e]">
              {invoice.shipTo}
            </div>
          </div>
        )}
      </section>

      {/* Line Items Ledger Table */}
      <section className="mt-6 flex-1">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-y border-[#1c1917]/20 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#78716c]">
              <th className="py-2.5 pr-4 font-semibold">Description</th>
              <th className="w-[82px] py-2.5 px-2 text-right font-semibold">Qty</th>
              <th className="w-[104px] py-2.5 px-2 text-right font-semibold">Rate</th>
              {hasItemDiscounts && (
                <th className="w-[82px] py-2.5 px-2 text-right font-semibold">Disc.</th>
              )}
              {showPerItemTax && (
                <th className="w-[66px] py-2.5 px-2 text-right font-semibold">Tax</th>
              )}
              <th className="w-[112px] py-2.5 pl-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ece7e1] text-[12px]">
            {invoice.items.length === 0 ? (
              <tr>
                <td
                  colSpan={4 + (hasItemDiscounts ? 1 : 0) + (showPerItemTax ? 1 : 0)}
                  className="py-8 text-center text-[12px] italic text-[#a8a29e]"
                >
                  No line items
                </td>
              </tr>
            ) : (
              invoice.items.map((item) => {
                const lineNet = calculateLineItemNet(item, decimals);
                return (
                  <tr key={item.id} className="invoice-avoid-break align-top">
                    <td className="py-3 pr-4">
                      <div className="font-medium text-[#1c1917]">
                        {item.description.trim() || 'Untitled item'}
                      </div>
                      {item.details?.trim() && (
                        <div className="mt-0.5 whitespace-pre-line text-[11px] leading-[1.45] text-[#78716c]">
                          {item.details}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-2 text-right tabular-nums text-[#44403c]">
                      <span>{formatQuantity(item.quantity)}</span>
                      {item.unit?.trim() && (
                        <span className="ml-1 text-[10.5px] text-[#78716c]">{item.unit}</span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-right tabular-nums text-[#44403c]">
                      {formatCurrency(item.unitPrice, invoice.currency)}
                    </td>
                    {hasItemDiscounts && (
                      <td className="py-3 px-2 text-right tabular-nums text-[#78716c]">
                        {formatItemDiscount(item, invoice.currency)}
                      </td>
                    )}
                    {showPerItemTax && (
                      <td className="py-3 px-2 text-right tabular-nums text-[#78716c]">
                        {item.taxRate ? `${item.taxRate}%` : '0%'}
                      </td>
                    )}
                    <td className="py-3 pl-2 text-right font-medium tabular-nums text-[#1c1917]">
                      {formatCurrency(lineNet, invoice.currency)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {/* Totals Summary */}
        <div className="invoice-avoid-break mt-6 flex justify-end border-t border-[#d6d3d1] pt-5">
          <dl className="w-[290px] space-y-2 text-[12px]">
            <div className="flex items-center justify-between text-[#57534e]">
              <dt>Subtotal</dt>
              <dd className="tabular-nums text-[#1c1917]">
                {formatCurrency(totals.subtotal, invoice.currency)}
              </dd>
            </div>

            {totals.discountAmount > 0 && (
              <div className="flex items-center justify-between text-[#57534e]">
                <dt>
                  Discount
                  {invoice.discountType === 'percent' && invoice.discountValue > 0
                    ? ` (${invoice.discountValue}%)`
                    : ''}
                </dt>
                <dd className="tabular-nums text-[#1c1917]">
                  −{formatCurrency(totals.discountAmount, invoice.currency)}
                </dd>
              </div>
            )}

            {showTaxRows &&
              (totals.taxBreakdown.length > 0 ? (
                totals.taxBreakdown.map((row, idx) => (
                  <div
                    key={`${row.label}-${row.rate}-${idx}`}
                    className="flex items-center justify-between text-[#57534e]"
                  >
                    <dt>{row.label}</dt>
                    <dd className="tabular-nums text-[#1c1917]">
                      {formatCurrency(row.taxAmount, invoice.currency)}
                    </dd>
                  </div>
                ))
              ) : (
                <div className="flex items-center justify-between text-[#57534e]">
                  <dt>{invoice.taxLabel || 'Tax'}</dt>
                  <dd className="tabular-nums text-[#1c1917]">
                    {formatCurrency(totals.taxTotal, invoice.currency)}
                  </dd>
                </div>
              ))}

            {totals.shippingAmount > 0 && (
              <div className="flex items-center justify-between text-[#57534e]">
                <dt>Shipping</dt>
                <dd className="tabular-nums text-[#1c1917]">
                  {formatCurrency(totals.shippingAmount, invoice.currency)}
                </dd>
              </div>
            )}

            {/* Grand Total */}
            <div
              className="flex items-baseline justify-between border-t-2 pt-2.5"
              style={{ borderColor: accent }}
            >
              <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1c1917]">
                Total{' '}
                <span className="ml-1 font-mono text-[10px] font-normal text-[#78716c]">
                  {invoice.currency}
                </span>
              </dt>
              <dd
                className="text-[18px] font-semibold tabular-nums tracking-[-0.01em]"
                style={{ color: accent }}
              >
                {formatCurrency(totals.total, invoice.currency)}
              </dd>
            </div>

            {totals.amountPaid > 0 && (
              <>
                <div className="flex items-center justify-between pt-1 text-[#57534e]">
                  <dt>Amount Paid</dt>
                  <dd className="tabular-nums text-[#44403c]">
                    −{formatCurrency(totals.amountPaid, invoice.currency)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between border-t border-[#d6d3d1] pt-2">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1c1917]">
                    Balance Due
                  </dt>
                  <dd className="text-[16px] font-semibold tabular-nums text-[#1c1917]">
                    {formatCurrency(totals.balanceDue, invoice.currency)}
                  </dd>
                </div>
              </>
            )}
          </dl>
        </div>
      </section>

      {/* Footer: Payment Instructions, Notes & Terms */}
      {(hasPayment || hasNotes || hasTerms) && (
        <footer className="invoice-avoid-break mt-10 border-t border-[#d6d3d1] pt-6">
          <div className="grid grid-cols-12 gap-8">
            {hasPayment && (
              <div className={hasNotes || hasTerms ? 'col-span-6' : 'col-span-12'}>
                <div className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.15em] text-[#78716c]">
                  Payment Instructions
                </div>
                <dl className="space-y-1 text-[11px] leading-[1.5] text-[#44403c]">
                  {payment.bankName.trim() && (
                    <div className="flex gap-2">
                      <dt className="w-28 shrink-0 text-[#78716c]">Bank</dt>
                      <dd className="font-medium text-[#1c1917]">{payment.bankName}</dd>
                    </div>
                  )}
                  {payment.accountName.trim() && (
                    <div className="flex gap-2">
                      <dt className="w-28 shrink-0 text-[#78716c]">Account Name</dt>
                      <dd>{payment.accountName}</dd>
                    </div>
                  )}
                  {payment.accountNumber.trim() && (
                    <div className="flex gap-2">
                      <dt className="w-28 shrink-0 text-[#78716c]">Account No.</dt>
                      <dd className="font-mono text-[#1c1917]">{payment.accountNumber}</dd>
                    </div>
                  )}
                  {payment.routingCode.trim() && (
                    <div className="flex gap-2">
                      <dt className="w-28 shrink-0 text-[#78716c]">Routing / SWIFT</dt>
                      <dd className="font-mono text-[#1c1917]">{payment.routingCode}</dd>
                    </div>
                  )}
                  {payment.paymentLink.trim() && (
                    <div className="flex gap-2">
                      <dt className="w-28 shrink-0 text-[#78716c]">Payment Link</dt>
                      <dd className="break-all text-[#1c1917] underline decoration-[#d6d3d1] underline-offset-2">
                        {payment.paymentLink}
                      </dd>
                    </div>
                  )}
                  {payment.instructions.trim() && (
                    <div className="pt-1.5 whitespace-pre-line text-[#57534e]">
                      {payment.instructions}
                    </div>
                  )}
                </dl>
              </div>
            )}

            {(hasNotes || hasTerms) && (
              <div className={hasPayment ? 'col-span-6 space-y-4' : 'col-span-12 space-y-4'}>
                {hasNotes && (
                  <div>
                    <div className="mb-1.5 text-[9.5px] font-semibold uppercase tracking-[0.15em] text-[#78716c]">
                      Notes
                    </div>
                    <p className="whitespace-pre-line text-[11px] leading-[1.55] text-[#57534e]">
                      {invoice.notes}
                    </p>
                  </div>
                )}
                {hasTerms && (
                  <div>
                    <div className="mb-1.5 text-[9.5px] font-semibold uppercase tracking-[0.15em] text-[#78716c]">
                      Terms &amp; Conditions
                    </div>
                    <p className="whitespace-pre-line text-[11px] leading-[1.55] text-[#78716c]">
                      {invoice.terms}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </footer>
      )}
    </div>
  );
}
