import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, PenLine } from 'lucide-react';
import type {
  InvoiceDocument,
  PaperSize,
  PartyInfo,
  SavedProfile,
  WorkspaceState,
} from './types/invoice';
import {
  downloadJson,
  exportWorkspaceBackup,
  loadWorkspaceState,
  parseWorkspaceImport,
  saveWorkspaceState,
} from './lib/storage';
import {
  createBlankInvoice,
  createSampleInvoice,
  formatInvoiceNumber,
  generateId,
} from './lib/defaults';
import { InvoiceEditor } from './components/editor/InvoiceEditor';
import { PreviewPane } from './components/preview/PreviewPane';
import { InvoiceSheet } from './components/preview/InvoiceSheet';
import { TopBar } from './components/shell/TopBar';
import { DraftsDrawer } from './components/shell/DraftsDrawer';
import { Toast, type ToastMessage, type ToastVariant } from './components/shell/Toast';

const PAGE_STYLE_ID = 'alabaster-page-size';

function syncPageSizeStyle(paperSize: PaperSize): void {
  let styleEl = document.getElementById(PAGE_STYLE_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = PAGE_STYLE_ID;
    document.head.appendChild(styleEl);
  }
  const pageSize = paperSize === 'a4' ? 'A4' : 'letter';
  styleEl.textContent = `@page { size: ${pageSize}; margin: 0; }`;
}

function buildPrintTitle(invoice: InvoiceDocument): string {
  const num = invoice.invoiceNumber.trim() || 'Invoice';
  const sender = invoice.sender.name.trim() || 'Alabaster Invoice';
  return `${num} — ${sender}`;
}

function sanitizeFilename(raw: string): string {
  return (
    raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'invoice'
  );
}

export function App() {
  const [workspace, setWorkspace] = useState<WorkspaceState>(() => loadWorkspaceState());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const savedTitleRef = useRef<string | null>(null);

  const showToast = useCallback((message: string, variant: ToastVariant = 'info') => {
    setToast({ id: generateId(), message, variant });
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  // Derive active invoice safely (always falls back to first invoice)
  const activeInvoice = useMemo<InvoiceDocument>(() => {
    const found = workspace.invoices.find((inv) => inv.id === workspace.activeInvoiceId);
    if (found) return found;
    if (workspace.invoices.length > 0) return workspace.invoices[0];
    return createBlankInvoice(workspace.preferences);
  }, [workspace.invoices, workspace.activeInvoiceId, workspace.preferences]);

  // Persist workspace to localStorage whenever state changes
  useEffect(() => {
    saveWorkspaceState(workspace);
  }, [workspace]);

  // Sync light/dark builder chrome theme on <html>
  useEffect(() => {
    document.documentElement.dataset.theme = workspace.preferences.theme;
  }, [workspace.preferences.theme]);

  // Keep @page size in sync so Cmd/Ctrl+P always matches the selected paper size
  useEffect(() => {
    syncPageSizeStyle(activeInvoice.paperSize);
  }, [activeInvoice.paperSize]);

  // Support native Cmd/Ctrl + P with clean PDF filename via beforeprint/afterprint
  useEffect(() => {
    const handleBeforePrint = () => {
      syncPageSizeStyle(activeInvoice.paperSize);
      if (savedTitleRef.current === null) {
        savedTitleRef.current = document.title;
      }
      document.title = buildPrintTitle(activeInvoice);
    };

    const handleAfterPrint = () => {
      if (savedTitleRef.current !== null) {
        document.title = savedTitleRef.current;
        savedTitleRef.current = null;
      }
    };

    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, [activeInvoice]);

  const handleUpdateActiveInvoice = useCallback(
    (updater: (prev: InvoiceDocument) => InvoiceDocument) => {
      setWorkspace((prev) => {
        const targetId = prev.invoices.some((inv) => inv.id === prev.activeInvoiceId)
          ? prev.activeInvoiceId
          : prev.invoices[0]?.id;

        if (!targetId) return prev;

        const now = new Date().toISOString();
        const nextInvoices = prev.invoices.map((inv) => {
          if (inv.id !== targetId) return inv;
          const updated = updater(inv);
          return { ...updated, updatedAt: now };
        });

        return {
          ...prev,
          activeInvoiceId: targetId,
          invoices: nextInvoices,
        };
      });
    },
    [],
  );

  const handlePatchActiveInvoice = useCallback(
    (patch: Partial<InvoiceDocument>) => {
      handleUpdateActiveInvoice((prev) => ({ ...prev, ...patch }));
    },
    [handleUpdateActiveInvoice],
  );

  const handleNewInvoice = useCallback(() => {
    setWorkspace((prev) => {
      const fresh = createBlankInvoice(prev.preferences);
      return {
        ...prev,
        activeInvoiceId: fresh.id,
        invoices: [fresh, ...prev.invoices],
        preferences: {
          ...prev.preferences,
          nextInvoiceSequence: prev.preferences.nextInvoiceSequence + 1,
        },
      };
    });
    setDrawerOpen(false);
    setMobileTab('edit');
    showToast('Started a new blank invoice', 'success');
  }, [showToast]);

  const handleLoadSample = useCallback(() => {
    const sample = createSampleInvoice();
    const now = new Date().toISOString();
    const freshSample: InvoiceDocument = {
      ...sample,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };

    setWorkspace((prev) => ({
      ...prev,
      activeInvoiceId: freshSample.id,
      invoices: [freshSample, ...prev.invoices],
    }));
    setDrawerOpen(false);
    showToast('Loaded sample studio invoice', 'info');
  }, [showToast]);

  const handleSelectInvoice = useCallback((invoiceId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      activeInvoiceId: invoiceId,
    }));
    setDrawerOpen(false);
  }, []);

  const handleDuplicateInvoice = useCallback(
    (invoiceId: string) => {
      setWorkspace((prev) => {
        const source = prev.invoices.find((inv) => inv.id === invoiceId);
        if (!source) return prev;

        const now = new Date().toISOString();
        const nextNumber = formatInvoiceNumber(
          prev.preferences.invoicePrefix,
          prev.preferences.nextInvoiceSequence,
        );

        const duplicated: InvoiceDocument = {
          ...source,
          id: generateId(),
          invoiceNumber: nextNumber,
          items: source.items.map((item) => ({ ...item, id: generateId() })),
          sender: { ...source.sender },
          recipient: { ...source.recipient },
          payment: { ...source.payment },
          createdAt: now,
          updatedAt: now,
        };

        return {
          ...prev,
          activeInvoiceId: duplicated.id,
          invoices: [duplicated, ...prev.invoices],
          preferences: {
            ...prev.preferences,
            nextInvoiceSequence: prev.preferences.nextInvoiceSequence + 1,
          },
        };
      });
      showToast('Invoice duplicated', 'success');
    },
    [showToast],
  );

  const handleDeleteInvoice = useCallback(
    (invoiceId: string) => {
      let replacedWithBlank = false;

      setWorkspace((prev) => {
        const remaining = prev.invoices.filter((inv) => inv.id !== invoiceId);
        if (remaining.length === 0) {
          replacedWithBlank = true;
          const fresh = createBlankInvoice(prev.preferences);
          return {
            ...prev,
            activeInvoiceId: fresh.id,
            invoices: [fresh],
            preferences: {
              ...prev.preferences,
              nextInvoiceSequence: prev.preferences.nextInvoiceSequence + 1,
            },
          };
        }

        const nextActiveId =
          prev.activeInvoiceId === invoiceId ? remaining[0].id : prev.activeInvoiceId;

        return {
          ...prev,
          activeInvoiceId: nextActiveId,
          invoices: remaining,
        };
      });

      showToast(
        replacedWithBlank
          ? 'Last draft cleared — started a fresh blank invoice'
          : 'Draft deleted',
        'info',
      );
    },
    [showToast],
  );

  const handleSaveProfile = useCallback(
    (
      role: 'sender' | 'client',
      label: string,
      party: PartyInfo,
      logoDataUrl?: string,
      shipTo?: string,
    ) => {
      const trimmedLabel = label.trim() || party.name.trim() || (role === 'sender' ? 'My Business' : 'Client');
      const now = new Date().toISOString();

      setWorkspace((prev) => {
        const normalized = trimmedLabel.toLowerCase();
        const existingIndex = prev.profiles.findIndex(
          (p) => p.role === role && p.label.trim().toLowerCase() === normalized,
        );

        const nextProfile: SavedProfile = {
          id: existingIndex >= 0 ? prev.profiles[existingIndex].id : generateId(),
          role,
          label: trimmedLabel,
          party: { ...party },
          ...(role === 'sender' && logoDataUrl ? { logoDataUrl } : {}),
          ...(role === 'client' && shipTo ? { shipTo } : {}),
          updatedAt: now,
        };

        const nextProfiles =
          existingIndex >= 0
            ? prev.profiles.map((p, idx) => (idx === existingIndex ? nextProfile : p))
            : [nextProfile, ...prev.profiles];

        return {
          ...prev,
          profiles: nextProfiles,
        };
      });

      showToast(`Saved ${role} profile "${trimmedLabel}"`, 'success');
    },
    [showToast],
  );

  const handleDeleteProfile = useCallback(
    (profileId: string) => {
      setWorkspace((prev) => ({
        ...prev,
        profiles: prev.profiles.filter((p) => p.id !== profileId),
      }));
      showToast('Profile removed', 'info');
    },
    [showToast],
  );

  const handleNextInvoiceNumber = useCallback((): string => {
    const nextNumber = formatInvoiceNumber(
      workspace.preferences.invoicePrefix,
      workspace.preferences.nextInvoiceSequence,
    );
    setWorkspace((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        nextInvoiceSequence: prev.preferences.nextInvoiceSequence + 1,
      },
    }));
    return nextNumber;
  }, [workspace.preferences.invoicePrefix, workspace.preferences.nextInvoiceSequence]);

  const handleResetInvoiceNumber = useCallback((): string => {
    const resetNumber = formatInvoiceNumber(workspace.preferences.invoicePrefix, 1);
    setWorkspace((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        nextInvoiceSequence: 2,
      },
    }));
    showToast('Invoice sequence reset to 001', 'info');
    return resetNumber;
  }, [workspace.preferences.invoicePrefix, showToast]);

  const handleToggleTheme = useCallback(() => {
    setWorkspace((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        theme: prev.preferences.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }, []);

  const handleExportWorkspace = useCallback(() => {
    const backup = exportWorkspaceBackup(workspace);
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadJson(`alabaster-workspace-${dateStamp}.json`, backup);
    showToast(
      `Exported workspace (${workspace.invoices.length} drafts, ${workspace.profiles.length} profiles)`,
      'success',
    );
  }, [workspace, showToast]);

  const handleExportCurrentInvoice = useCallback(() => {
    const filename = `${sanitizeFilename(activeInvoice.invoiceNumber || activeInvoice.title)}.json`;
    downloadJson(filename, activeInvoice);
    showToast(`Exported ${activeInvoice.invoiceNumber || 'invoice'} as JSON`, 'success');
  }, [activeInvoice, showToast]);

  const handleImportJson = useCallback(
    (rawJson: string) => {
      const result = parseWorkspaceImport(rawJson);
      if (!result.ok) {
        showToast(result.error || 'Could not import JSON file', 'error');
        return;
      }

      if (result.kind === 'workspace') {
        const count = result.state.invoices.length;
        const profilesCount = result.state.profiles.length;
        const confirmed = window.confirm(
          `Replace your current workspace with this backup (${count} ${
            count === 1 ? 'invoice' : 'invoices'
          }, ${profilesCount} ${profilesCount === 1 ? 'profile' : 'profiles'})?`,
        );
        if (!confirmed) return;

        setWorkspace(result.state);
        setDrawerOpen(false);
        showToast(`Workspace restored (${count} invoices)`, 'success');
        return;
      }

      // Single invoice import: merge into workspace
      const now = new Date().toISOString();
      setWorkspace((prev) => {
        const exists = prev.invoices.some((inv) => inv.id === result.invoice.id);
        const imported: InvoiceDocument = {
          ...result.invoice,
          id: exists ? generateId() : result.invoice.id,
          updatedAt: now,
        };
        return {
          ...prev,
          activeInvoiceId: imported.id,
          invoices: [imported, ...prev.invoices],
        };
      });
      setDrawerOpen(false);
      showToast(
        `Imported invoice ${result.invoice.invoiceNumber || result.invoice.title}`,
        'success',
      );
    },
    [showToast],
  );

  const handlePrint = useCallback(() => {
    syncPageSizeStyle(activeInvoice.paperSize);
    const previousTitle = document.title;
    savedTitleRef.current = previousTitle;
    document.title = buildPrintTitle(activeInvoice);

    window.print();

    // Restore title synchronously after print dialog closes (afterprint also handles async browsers)
    document.title = previousTitle;
    savedTitleRef.current = null;
  }, [activeInvoice]);

  return (
    <>
      {/* Interactive Builder Shell (hidden during @media print) */}
      <div className="no-print min-h-screen flex flex-col bg-[var(--builder-canvas)] text-[var(--builder-ink)]">
        <TopBar
          invoicesCount={workspace.invoices.length}
          theme={workspace.preferences.theme}
          onOpenDrafts={() => setDrawerOpen(true)}
          onNewInvoice={handleNewInvoice}
          onExportWorkspace={handleExportWorkspace}
          onExportCurrentInvoice={handleExportCurrentInvoice}
          onImportJson={handleImportJson}
          onToggleTheme={handleToggleTheme}
          onPrint={handlePrint}
        />

        {/* Mobile / Tablet Edit vs Preview tab bar */}
        <div className="lg:hidden sticky top-14 z-20 border-b border-[var(--builder-border)] bg-[var(--builder-surface)]/95 px-3 py-2 backdrop-blur">
          <div className="mx-auto grid max-w-md grid-cols-2 gap-1 rounded-xl border border-[var(--builder-border)] bg-[var(--builder-canvas)] p-1">
            <button
              type="button"
              onClick={() => setMobileTab('edit')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors ${
                mobileTab === 'edit'
                  ? 'bg-[var(--builder-elevated)] text-[var(--builder-ink)] shadow-xs'
                  : 'text-[var(--builder-muted)] hover:text-[var(--builder-ink)]'
              }`}
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('preview')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors ${
                mobileTab === 'preview'
                  ? 'bg-[var(--builder-elevated)] text-[var(--builder-ink)] shadow-xs'
                  : 'text-[var(--builder-muted)] hover:text-[var(--builder-ink)]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Preview</span>
            </button>
          </div>
        </div>

        {/* Main Split Workspace */}
        <main className="flex-1 flex flex-col lg:flex-row lg:h-[calc(100vh-3.5rem)] lg:overflow-hidden">
          {/* Left Pane: Scrollable Editor */}
          <section
            aria-label="Invoice editor"
            className={`${
              mobileTab === 'edit' ? 'block' : 'hidden'
            } lg:block w-full lg:w-[48%] xl:w-[47%] lg:h-full lg:overflow-y-auto lg:border-r border-[var(--builder-border)]`}
          >
            <div className="mx-auto max-w-2xl px-4 py-5 sm:px-6 lg:px-6 lg:py-6">
              <InvoiceEditor
                invoice={activeInvoice}
                profiles={workspace.profiles}
                onChange={handleUpdateActiveInvoice}
                onSaveProfile={handleSaveProfile}
                onDeleteProfile={handleDeleteProfile}
                onNextInvoiceNumber={handleNextInvoiceNumber}
                onResetInvoiceNumber={handleResetInvoiceNumber}
              />
            </div>
          </section>

          {/* Right Pane: Sticky Live Document Preview */}
          <section
            aria-label="Live invoice preview"
            className={`${
              mobileTab === 'preview' ? 'flex' : 'hidden'
            } lg:flex flex-1 w-full lg:w-[52%] xl:w-[53%] lg:h-full lg:overflow-hidden flex-col`}
          >
            <PreviewPane
              invoice={activeInvoice}
              onUpdateInvoice={handlePatchActiveInvoice}
              onPrint={handlePrint}
            />
          </section>
        </main>

        <DraftsDrawer
          open={drawerOpen}
          invoices={workspace.invoices}
          activeInvoiceId={activeInvoice.id}
          onClose={() => setDrawerOpen(false)}
          onSelect={handleSelectInvoice}
          onDuplicate={handleDuplicateInvoice}
          onDelete={handleDeleteInvoice}
          onNewInvoice={handleNewInvoice}
          onLoadSample={handleLoadSample}
        />

        <Toast toast={toast} onDismiss={dismissToast} />
      </div>

      {/* Dedicated Print-Only Mount: unscaled, pristine single sheet for @media print */}
      <div className="hidden print:block bg-white">
        <InvoiceSheet invoice={activeInvoice} />
      </div>
    </>
  );
}

export default App;
