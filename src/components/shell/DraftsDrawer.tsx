import { useEffect } from 'react';
import { Copy, FileText, Plus, Sparkles, Trash2, X } from 'lucide-react';
import type { InvoiceDocument } from '../../types/invoice';
import { calculateInvoiceTotals } from '../../lib/calc';
import { formatCurrency } from '../../lib/currencies';

export interface DraftsDrawerProps {
  open: boolean;
  invoices: InvoiceDocument[];
  activeInvoiceId: string;
  onClose: () => void;
  onSelect: (invoiceId: string) => void;
  onDuplicate: (invoiceId: string) => void;
  onDelete: (invoiceId: string) => void;
  onNewInvoice: () => void;
  onLoadSample: () => void;
}

function formatUpdatedDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function DraftsDrawer({
  open,
  invoices,
  activeInvoiceId,
  onClose,
  onSelect,
  onDuplicate,
  onDelete,
  onNewInvoice,
  onLoadSample,
}: DraftsDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const sortedInvoices = [...invoices].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );

  return (
    <div
      className="no-print fixed inset-0 z-40 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Saved invoice drafts"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--builder-border-strong)] bg-[var(--builder-surface)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--builder-border)] px-5 py-4">
          <div>
            <h2 className="font-serif text-xl tracking-tight text-[var(--builder-ink)]">
              Saved Drafts
            </h2>
            <p className="text-xs text-[var(--builder-muted)]">
              Stored locally in your browser &middot; {invoices.length}{' '}
              {invoices.length === 1 ? 'invoice' : 'invoices'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drafts drawer"
            className="rounded-lg p-1.5 text-[var(--builder-muted)] transition-colors hover:bg-[var(--builder-canvas)] hover:text-[var(--builder-ink)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Quick actions */}
        <div className="flex items-center gap-2 border-b border-[var(--builder-border)] bg-[var(--builder-canvas)]/60 px-5 py-3">
          <button
            type="button"
            onClick={onNewInvoice}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--builder-ink)] px-3 py-2 text-xs font-medium text-[var(--builder-canvas)] transition-opacity hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Invoice</span>
          </button>
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--builder-border-strong)] bg-[var(--builder-elevated)] px-3 py-2 text-xs font-medium text-[var(--builder-ink)] transition-colors hover:bg-[var(--builder-canvas)]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--builder-muted)]" />
            <span>Load Sample Invoice</span>
          </button>
        </div>

        {/* Invoice list */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
          {sortedInvoices.map((invoice) => {
            const isActive = invoice.id === activeInvoiceId;
            const totals = calculateInvoiceTotals(invoice);
            const formattedTotal = formatCurrency(totals.total, invoice.currency);
            const updatedLabel = formatUpdatedDate(invoice.updatedAt);

            return (
              <div
                key={invoice.id}
                className={`group rounded-xl border transition-colors ${
                  isActive
                    ? 'border-[var(--builder-ink)] bg-[var(--builder-elevated)] shadow-xs'
                    : 'border-[var(--builder-border)] bg-[var(--builder-elevated)]/70 hover:border-[var(--builder-border-strong)] hover:bg-[var(--builder-elevated)]'
                }`}
              >
                <div className="flex items-start gap-2 p-3.5">
                  <button
                    type="button"
                    onClick={() => onSelect(invoice.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 shrink-0 text-[var(--builder-muted)]" />
                      <span className="truncate font-mono text-xs font-semibold text-[var(--builder-ink)]">
                        {invoice.invoiceNumber || 'Untitled'}
                      </span>
                      {isActive && (
                        <span className="rounded-full bg-[var(--builder-ink)] px-2 py-0.5 text-[10px] font-medium text-[var(--builder-canvas)]">
                          Active
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 flex items-baseline justify-between gap-2">
                      <p className="truncate text-sm font-medium text-[var(--builder-ink)]">
                        {invoice.recipient.name || 'No client specified'}
                      </p>
                      <span className="tabular-nums shrink-0 text-sm font-semibold text-[var(--builder-ink)]">
                        {formattedTotal}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--builder-muted)]">
                      <span className="truncate">
                        {invoice.title || 'Invoice'} &middot; {invoice.items.length}{' '}
                        {invoice.items.length === 1 ? 'item' : 'items'}
                      </span>
                      {updatedLabel && <span className="shrink-0">Updated {updatedLabel}</span>}
                    </div>
                  </button>

                  {/* Row actions */}
                  <div className="flex shrink-0 flex-col gap-1 pl-1">
                    <button
                      type="button"
                      onClick={() => onDuplicate(invoice.id)}
                      title="Duplicate invoice"
                      aria-label={`Duplicate ${invoice.invoiceNumber || 'invoice'}`}
                      className="rounded-md p-1.5 text-[var(--builder-muted)] transition-colors hover:bg-[var(--builder-canvas)] hover:text-[var(--builder-ink)]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(invoice.id)}
                      title={
                        invoices.length <= 1
                          ? 'Clear and start a blank invoice'
                          : 'Delete invoice'
                      }
                      aria-label={`Delete ${invoice.invoiceNumber || 'invoice'}`}
                      className="rounded-md p-1.5 text-[var(--builder-muted)] transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
