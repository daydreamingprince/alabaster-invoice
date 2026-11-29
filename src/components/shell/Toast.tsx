import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  message: string;
  variant?: ToastVariant;
}

export interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
  durationMs?: number;
}

export function Toast({ toast, onDismiss, durationMs = 3400 }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, durationMs);
    return () => window.clearTimeout(timer);
  }, [toast, durationMs, onDismiss]);

  if (!toast) return null;

  const variant: ToastVariant = toast.variant ?? 'info';

  const icon =
    variant === 'success' ? (
      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
    ) : variant === 'error' ? (
      <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
    ) : (
      <Info className="h-4 w-4 shrink-0 text-[var(--builder-muted)]" />
    );

  return (
    <div
      className="no-print fixed bottom-5 right-5 z-50 max-w-sm animate-[fadeIn_160ms_ease-out]"
      role={variant === 'error' ? 'alert' : 'status'}
      aria-live={variant === 'error' ? 'assertive' : 'polite'}
    >
      <div className="flex items-center gap-2.5 rounded-xl border border-[var(--builder-border-strong)] bg-[var(--builder-elevated)] px-3.5 py-2.5 text-sm text-[var(--builder-ink)] shadow-lg">
        {icon}
        <span className="leading-snug">{toast.message}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="ml-1 rounded-md p-1 text-[var(--builder-muted)] transition-colors hover:bg-[var(--builder-surface)] hover:text-[var(--builder-ink)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
