import { useMemo } from 'react';
import type { InvoiceDocument, PaperSize } from '../../types/invoice';
import { calculateInvoiceTotals } from '../../lib/calc';
import { getCurrencyInfo } from '../../lib/currencies';
import { ClassicLedgerLayout } from './ClassicLedgerLayout';
import { ModernMinimalLayout } from './ModernMinimalLayout';

export const PAPER_DIMENSIONS_PX: Record<
  PaperSize,
  { width: number; height: number; label: string; physical: string }
> = {
  a4: {
    width: 794,
    height: 1123,
    label: 'A4',
    physical: '210 × 297 mm',
  },
  letter: {
    width: 816,
    height: 1056,
    label: 'US Letter',
    physical: '8.5 × 11 in',
  },
};

export interface InvoiceSheetProps {
  invoice: InvoiceDocument;
  className?: string;
}

export function InvoiceSheet({ invoice, className = '' }: InvoiceSheetProps) {
  const totals = useMemo(() => calculateInvoiceTotals(invoice), [invoice]);
  const { decimals } = useMemo(
    () => getCurrencyInfo(invoice.currency),
    [invoice.currency],
  );
  const dims = PAPER_DIMENSIONS_PX[invoice.paperSize] ?? PAPER_DIMENSIONS_PX.a4;

  return (
    <article
      data-paper-size={invoice.paperSize}
      data-layout={invoice.layout}
      aria-label={`Invoice ${invoice.invoiceNumber || 'preview'}`}
      className={`invoice-print-sheet relative flex flex-col bg-white text-[#1c1917] antialiased selection:bg-[#1c1917] selection:text-white ${className}`}
      style={{
        width: `${dims.width}px`,
        minHeight: `${dims.height}px`,
        backgroundColor: '#ffffff',
        color: '#1c1917',
        colorScheme: 'light',
      }}
    >
      {invoice.layout === 'modern' ? (
        <ModernMinimalLayout invoice={invoice} totals={totals} decimals={decimals} />
      ) : (
        <ClassicLedgerLayout invoice={invoice} totals={totals} decimals={decimals} />
      )}
    </article>
  );
}
