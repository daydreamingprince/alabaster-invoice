import { FileText, Sparkles, Calendar, RotateCcw } from 'lucide-react';
import type { CurrencyCode, InvoiceDocument } from '../../types/invoice';
import { CURRENCY_LIST } from '../../lib/currencies';
import { addDaysIso } from '../../lib/defaults';

export interface MetadataSectionProps {
  invoice: InvoiceDocument;
  onChange: (updater: (prev: InvoiceDocument) => InvoiceDocument) => void;
  onNextInvoiceNumber: () => string;
  onResetInvoiceNumber: () => string;
}

const TITLE_PRESETS = ['Invoice', 'Quote', 'Receipt'] as const;

const DUE_DATE_PRESETS = [
  { label: 'Due on Receipt', days: 0 },
  { label: 'Net 7', days: 7 },
  { label: 'Net 15', days: 15 },
  { label: 'Net 30', days: 30 },
] as const;

const inputBaseClass =
  'w-full rounded-lg border border-[var(--builder-border)] bg-[var(--builder-elevated)] px-3 py-2 text-sm text-[var(--builder-ink)] placeholder:text-[var(--builder-muted)]/60 transition-colors focus:border-[var(--builder-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--builder-ink)]/10';

export function MetadataSection({
  invoice,
  onChange,
  onNextInvoiceNumber,
  onResetInvoiceNumber,
}: MetadataSectionProps) {
  const handleAutoNumber = () => {
    const next = onNextInvoiceNumber();
    onChange((prev) => ({
      ...prev,
      invoiceNumber: next,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleResetNumber = () => {
    const reset = onResetInvoiceNumber();
    onChange((prev) => ({
      ...prev,
      invoiceNumber: reset,
      updatedAt: new Date().toISOString(),
    }));
  };

  return (
    <section
      aria-labelledby="metadata-section-heading"
      className="rounded-xl border border-[var(--builder-border)] bg-[var(--builder-surface)] p-4 sm:p-5"
    >
      <div className="mb-4 flex items-center gap-2">
        <FileText
          className="h-4 w-4 text-[var(--builder-muted)]"
          aria-hidden="true"
        />
        <h2
          id="metadata-section-heading"
          className="text-sm font-semibold tracking-tight text-[var(--builder-ink)]"
        >
          Document Details
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Document Title */}
        <div className="sm:col-span-2">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="invoice-title"
              className="text-xs font-medium text-[var(--builder-muted)]"
            >
              Document Title
            </label>
            <div className="flex items-center gap-1">
              {TITLE_PRESETS.map((preset) => {
                const active =
                  invoice.title.trim().toLowerCase() === preset.toLowerCase();
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        title: preset,
                        updatedAt: new Date().toISOString(),
                      }))
                    }
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                      active
                        ? 'border-[var(--builder-ink)] bg-[var(--builder-ink)] text-[var(--builder-elevated)]'
                        : 'border-[var(--builder-border)] bg-[var(--builder-elevated)] text-[var(--builder-muted)] hover:border-[var(--builder-border-strong)] hover:text-[var(--builder-ink)]'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>
          <input
            id="invoice-title"
            type="text"
            value={invoice.title}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                title: e.target.value,
                updatedAt: new Date().toISOString(),
              }))
            }
            placeholder="Invoice"
            className={inputBaseClass}
          />
        </div>

        {/* Invoice Number + Auto */}
        <div>
          <label
            htmlFor="invoice-number"
            className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
          >
            Invoice Number
          </label>
          <div className="flex gap-1.5">
            <input
              id="invoice-number"
              type="text"
              value={invoice.invoiceNumber}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  invoiceNumber: e.target.value,
                  updatedAt: new Date().toISOString(),
                }))
              }
              placeholder="INV-0001"
              className={`${inputBaseClass} font-mono tabular-nums`}
            />
            <button
              type="button"
              onClick={handleAutoNumber}
              title="Generate next sequential invoice number"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--builder-border)] bg-[var(--builder-elevated)] px-2.5 py-2 text-xs font-medium text-[var(--builder-ink)] transition-colors hover:border-[var(--builder-border-strong)] hover:bg-[var(--builder-canvas)]"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Auto
            </button>
            <button
              type="button"
              onClick={handleResetNumber}
              title="Reset sequence to 001"
              aria-label="Reset invoice number sequence"
              className="inline-flex shrink-0 items-center justify-center rounded-lg border border-[var(--builder-border)] bg-[var(--builder-elevated)] px-2 py-2 text-xs font-medium text-[var(--builder-muted)] transition-colors hover:border-[var(--builder-border-strong)] hover:bg-[var(--builder-canvas)] hover:text-[var(--builder-ink)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Currency */}
        <div>
          <label
            htmlFor="invoice-currency"
            className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
          >
            Currency
          </label>
          <select
            id="invoice-currency"
            value={invoice.currency}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                currency: e.target.value as CurrencyCode,
                updatedAt: new Date().toISOString(),
              }))
            }
            className={inputBaseClass}
          >
            {CURRENCY_LIST.map((curr) => (
              <option key={curr.code} value={curr.code}>
                {curr.code} ({curr.symbol}) — {curr.name}
              </option>
            ))}
          </select>
        </div>

        {/* Issue Date */}
        <div>
          <label
            htmlFor="invoice-issue-date"
            className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
          >
            Issue Date
          </label>
          <input
            id="invoice-issue-date"
            type="date"
            value={invoice.issueDate}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                issueDate: e.target.value,
                updatedAt: new Date().toISOString(),
              }))
            }
            className={`${inputBaseClass} tabular-nums`}
          />
        </div>

        {/* Due Date */}
        <div>
          <label
            htmlFor="invoice-due-date"
            className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
          >
            Due Date
          </label>
          <input
            id="invoice-due-date"
            type="date"
            value={invoice.dueDate}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                dueDate: e.target.value,
                updatedAt: new Date().toISOString(),
              }))
            }
            className={`${inputBaseClass} tabular-nums`}
          />
        </div>

        {/* Quick Due-Date Pills */}
        <div className="sm:col-span-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--builder-muted)]">
              <Calendar className="h-3 w-3" aria-hidden="true" />
              Quick terms:
            </span>
            {DUE_DATE_PRESETS.map((preset) => {
              const targetDate = invoice.issueDate
                ? addDaysIso(invoice.issueDate, preset.days)
                : '';
              const active = Boolean(targetDate) && invoice.dueDate === targetDate;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    if (!invoice.issueDate) return;
                    onChange((prev) => ({
                      ...prev,
                      dueDate: addDaysIso(prev.issueDate, preset.days),
                      updatedAt: new Date().toISOString(),
                    }));
                  }}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-[var(--builder-ink)] bg-[var(--builder-ink)] text-[var(--builder-elevated)]'
                      : 'border-[var(--builder-border)] bg-[var(--builder-elevated)] text-[var(--builder-muted)] hover:border-[var(--builder-border-strong)] hover:text-[var(--builder-ink)]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* PO / Reference Number */}
        <div className="sm:col-span-2">
          <label
            htmlFor="invoice-po-number"
            className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
          >
            PO / Reference Number{' '}
            <span className="font-normal opacity-75">(optional)</span>
          </label>
          <input
            id="invoice-po-number"
            type="text"
            value={invoice.poNumber ?? ''}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                poNumber: e.target.value,
                updatedAt: new Date().toISOString(),
              }))
            }
            placeholder="e.g. PO-2026-884"
            className={`${inputBaseClass} tabular-nums`}
          />
        </div>
      </div>
    </section>
  );
}
