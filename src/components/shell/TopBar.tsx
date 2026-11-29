import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  FileJson,
  FolderOpen,
  Moon,
  Plus,
  Printer,
  Sun,
  Upload,
} from 'lucide-react';
import type { BuilderTheme } from '../../types/invoice';

export interface TopBarProps {
  invoicesCount: number;
  theme: BuilderTheme;
  onOpenDrafts: () => void;
  onNewInvoice: () => void;
  onExportWorkspace: () => void;
  onExportCurrentInvoice: () => void;
  onImportJson: (rawJson: string) => void;
  onToggleTheme: () => void;
  onPrint: () => void;
}

export function TopBar({
  invoicesCount,
  theme,
  onOpenDrafts,
  onNewInvoice,
  onExportWorkspace,
  onExportCurrentInvoice,
  onImportJson,
  onToggleTheme,
  onPrint,
}: TopBarProps) {
  const [backupOpen, setBackupOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!backupOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setBackupOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setBackupOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [backupOpen]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset input so selecting the same file again still triggers onChange
    event.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJson(reader.result);
      }
    };
    reader.readAsText(file);
  };

  return (
    <header className="no-print sticky top-0 z-30 h-14 shrink-0 border-b border-[var(--builder-border)] bg-[var(--builder-surface)]/95 backdrop-blur">
      <div className="flex h-full items-center justify-between gap-2 px-3 sm:px-5">
        {/* Brand mark */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--builder-border-strong)] bg-[var(--builder-elevated)] shadow-xs"
          >
            <span className="font-serif text-base leading-none font-semibold text-[var(--builder-ink)]">
              A
            </span>
          </div>
          <div className="flex items-baseline gap-1.5 truncate">
            <span className="font-serif text-xl tracking-tight text-[var(--builder-ink)]">
              Alabaster
            </span>
            <span className="hidden sm:inline-block rounded-full border border-[var(--builder-border)] bg-[var(--builder-elevated)] px-2 py-0.5 text-[11px] font-medium tracking-wide uppercase text-[var(--builder-muted)]">
              Invoice
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Drafts button */}
          <button
            type="button"
            onClick={onOpenDrafts}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--builder-border)] bg-[var(--builder-elevated)] px-2.5 sm:px-3 text-xs sm:text-sm font-medium text-[var(--builder-ink)] transition-colors hover:border-[var(--builder-border-strong)] hover:bg-[var(--builder-canvas)]"
          >
            <FolderOpen className="h-4 w-4 text-[var(--builder-muted)]" />
            <span className="hidden sm:inline">Drafts</span>
            <span className="tabular-nums rounded-full bg-[var(--builder-canvas)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--builder-muted)] border border-[var(--builder-border)]">
              {invoicesCount}
            </span>
          </button>

          {/* New Invoice button */}
          <button
            type="button"
            onClick={onNewInvoice}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--builder-border)] bg-[var(--builder-elevated)] px-2.5 sm:px-3 text-xs sm:text-sm font-medium text-[var(--builder-ink)] transition-colors hover:border-[var(--builder-border-strong)] hover:bg-[var(--builder-canvas)]"
            title="Create a new blank invoice"
          >
            <Plus className="h-4 w-4 text-[var(--builder-muted)]" />
            <span className="hidden md:inline">New Invoice</span>
            <span className="sr-only md:hidden">New Invoice</span>
          </button>

          {/* Backup / Restore menu */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setBackupOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={backupOpen}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--builder-border)] bg-[var(--builder-elevated)] px-2.5 sm:px-3 text-xs sm:text-sm font-medium text-[var(--builder-ink)] transition-colors hover:border-[var(--builder-border-strong)] hover:bg-[var(--builder-canvas)]"
              title="Backup or restore JSON"
            >
              <FileJson className="h-4 w-4 text-[var(--builder-muted)]" />
              <span className="hidden md:inline">Backup</span>
              <ChevronDown className="h-3.5 w-3.5 text-[var(--builder-muted)]" />
            </button>

            {backupOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-1.5 w-60 rounded-xl border border-[var(--builder-border-strong)] bg-[var(--builder-elevated)] p-1.5 shadow-lg z-40"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setBackupOpen(false);
                    onExportWorkspace();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-[var(--builder-ink)] transition-colors hover:bg-[var(--builder-surface)]"
                >
                  <Download className="h-4 w-4 text-[var(--builder-muted)]" />
                  <div>
                    <div className="font-medium leading-tight">Export Workspace JSON</div>
                    <div className="text-[11px] text-[var(--builder-muted)]">
                      All drafts, profiles &amp; settings
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setBackupOpen(false);
                    onExportCurrentInvoice();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-[var(--builder-ink)] transition-colors hover:bg-[var(--builder-surface)]"
                >
                  <FileJson className="h-4 w-4 text-[var(--builder-muted)]" />
                  <div>
                    <div className="font-medium leading-tight">Export Current Invoice</div>
                    <div className="text-[11px] text-[var(--builder-muted)]">
                      Single invoice JSON file
                    </div>
                  </div>
                </button>

                <div className="my-1 border-t border-[var(--builder-border)]" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setBackupOpen(false);
                    fileInputRef.current?.click();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-[var(--builder-ink)] transition-colors hover:bg-[var(--builder-surface)]"
                >
                  <Upload className="h-4 w-4 text-[var(--builder-muted)]" />
                  <div>
                    <div className="font-medium leading-tight">Import JSON…</div>
                    <div className="text-[11px] text-[var(--builder-muted)]">
                      Restore workspace or merge invoice
                    </div>
                  </div>
                </button>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
              aria-hidden="true"
              tabIndex={-1}
            />
          </div>

          {/* Theme toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light builder chrome' : 'Switch to dark builder chrome'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--builder-border)] bg-[var(--builder-elevated)] text-[var(--builder-muted)] transition-colors hover:border-[var(--builder-border-strong)] hover:text-[var(--builder-ink)]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Primary Print / PDF button */}
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--builder-ink)] px-3 sm:px-3.5 text-xs sm:text-sm font-medium text-[var(--builder-canvas)] shadow-xs transition-opacity hover:opacity-90"
          >
            <Printer className="h-4 w-4" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>
    </header>
  );
}
