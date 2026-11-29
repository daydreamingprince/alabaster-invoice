import { Landmark, Link as LinkIcon } from 'lucide-react';
import type { PaymentInfo } from '../../types/invoice';

export interface PaymentNotesSectionProps {
  payment: PaymentInfo;
  terms: string;
  notes: string;
  onPaymentChange: (updater: (prev: PaymentInfo) => PaymentInfo) => void;
  onTermsChange: (terms: string) => void;
  onNotesChange: (notes: string) => void;
}

const inputBaseClass =
  'w-full rounded-lg border border-[var(--builder-border)] bg-[var(--builder-elevated)] px-3 py-2 text-sm text-[var(--builder-ink)] placeholder:text-[var(--builder-muted)]/60 transition-colors focus:border-[var(--builder-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--builder-ink)]/10';

export function PaymentNotesSection({
  payment,
  terms,
  notes,
  onPaymentChange,
  onTermsChange,
  onNotesChange,
}: PaymentNotesSectionProps) {
  return (
    <section
      aria-labelledby="payment-notes-heading"
      className="rounded-xl border border-[var(--builder-border)] bg-[var(--builder-surface)] p-4 sm:p-5"
    >
      <div className="mb-4 flex items-center gap-2">
        <Landmark
          className="h-4 w-4 text-[var(--builder-muted)]"
          aria-hidden="true"
        />
        <h2
          id="payment-notes-heading"
          className="text-sm font-semibold tracking-tight text-[var(--builder-ink)]"
        >
          Payment Details & Notes
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="payment-bank-name"
            className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
          >
            Bank Name
          </label>
          <input
            id="payment-bank-name"
            type="text"
            value={payment.bankName}
            onChange={(e) =>
              onPaymentChange((prev) => ({ ...prev, bankName: e.target.value }))
            }
            placeholder="e.g. Mercury / Wise / Chase"
            className={inputBaseClass}
          />
        </div>

        <div>
          <label
            htmlFor="payment-account-name"
            className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
          >
            Account Name
          </label>
          <input
            id="payment-account-name"
            type="text"
            value={payment.accountName}
            onChange={(e) =>
              onPaymentChange((prev) => ({
                ...prev,
                accountName: e.target.value,
              }))
            }
            placeholder="Account holder name"
            className={inputBaseClass}
          />
        </div>

        <div>
          <label
            htmlFor="payment-account-number"
            className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
          >
            Account Number
          </label>
          <input
            id="payment-account-number"
            type="text"
            value={payment.accountNumber}
            onChange={(e) =>
              onPaymentChange((prev) => ({
                ...prev,
                accountNumber: e.target.value,
              }))
            }
            placeholder="000123456789"
            className={`${inputBaseClass} font-mono tabular-nums`}
          />
        </div>

        <div>
          <label
            htmlFor="payment-routing-code"
            className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
          >
            Routing / IBAN / SWIFT
          </label>
          <input
            id="payment-routing-code"
            type="text"
            value={payment.routingCode}
            onChange={(e) =>
              onPaymentChange((prev) => ({
                ...prev,
                routingCode: e.target.value,
              }))
            }
            placeholder="ACH routing, IBAN, or SWIFT/BIC"
            className={`${inputBaseClass} font-mono tabular-nums`}
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="payment-link"
            className="mb-1.5 flex items-center gap-1 text-xs font-medium text-[var(--builder-muted)]"
          >
            <LinkIcon className="h-3 w-3" aria-hidden="true" />
            Payment Link{' '}
            <span className="font-normal opacity-75">(optional)</span>
          </label>
          <input
            id="payment-link"
            type="url"
            value={payment.paymentLink}
            onChange={(e) =>
              onPaymentChange((prev) => ({
                ...prev,
                paymentLink: e.target.value,
              }))
            }
            placeholder="https://buy.stripe.com/..."
            className={inputBaseClass}
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="payment-instructions"
            className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
          >
            Payment Instructions
          </label>
          <textarea
            id="payment-instructions"
            rows={2}
            value={payment.instructions}
            onChange={(e) =>
              onPaymentChange((prev) => ({
                ...prev,
                instructions: e.target.value,
              }))
            }
            placeholder="e.g. Please include the invoice number as payment reference."
            className={`${inputBaseClass} resize-y`}
          />
        </div>
      </div>

      <hr className="my-5 border-[var(--builder-border)]" />

      <div className="grid grid-cols-1 gap-3.5">
        <div>
          <label
            htmlFor="invoice-terms"
            className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
          >
            Payment Terms
          </label>
          <textarea
            id="invoice-terms"
            rows={2}
            value={terms}
            onChange={(e) => onTermsChange(e.target.value)}
            placeholder="e.g. Net 15. Late payments may incur a 1.5% monthly fee."
            className={`${inputBaseClass} resize-y`}
          />
        </div>

        <div>
          <label
            htmlFor="invoice-notes"
            className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
          >
            Footer / Notes
          </label>
          <textarea
            id="invoice-notes"
            rows={2}
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder="e.g. Thank you for working with us."
            className={`${inputBaseClass} resize-y`}
          />
        </div>
      </div>
    </section>
  );
}
