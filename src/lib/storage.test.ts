import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addDaysIso,
  createBlankInvoice,
  createDefaultPreferences,
  createInitialWorkspaceState,
  createSampleInvoice,
  formatInvoiceNumber,
} from './defaults';
import {
  exportWorkspaceBackup,
  loadWorkspaceState,
  parseWorkspaceImport,
  saveWorkspaceState,
  STORAGE_KEY,
} from './storage';

describe('defaults helpers', () => {
  it('formats invoice numbers with zero-padded sequence', () => {
    expect(formatInvoiceNumber('INV-2026-', 1)).toBe('INV-2026-001');
    expect(formatInvoiceNumber('INV-2026-', 42)).toBe('INV-2026-042');
    expect(formatInvoiceNumber('INV-2026-', 1024)).toBe('INV-2026-1024');
  });

  it('adds days to ISO dates accurately across month/year boundaries', () => {
    expect(addDaysIso('2026-01-25', 14)).toBe('2026-02-08');
    expect(addDaysIso('2026-12-20', 14)).toBe('2027-01-03');
  });

  it('creates initial workspace state with sample invoice and saved profiles', () => {
    const state = createInitialWorkspaceState();
    expect(state.invoices).toHaveLength(1);
    expect(state.activeInvoiceId).toBe(state.invoices[0].id);
    expect(state.profiles.some((p) => p.role === 'sender')).toBe(true);
    expect(state.profiles.some((p) => p.role === 'client')).toBe(true);
  });

  it('creates blank invoice honoring workspace preferences', () => {
    const prefs = {
      ...createDefaultPreferences(),
      defaultCurrency: 'EUR' as const,
      defaultPaperSize: 'letter' as const,
      defaultLayout: 'modern' as const,
      invoicePrefix: 'EST-',
      nextInvoiceSequence: 7,
    };
    const inv = createBlankInvoice(prefs);
    expect(inv.invoiceNumber).toBe('EST-007');
    expect(inv.currency).toBe('EUR');
    expect(inv.paperSize).toBe('letter');
    expect(inv.layout).toBe('modern');
    expect(inv.items).toHaveLength(1);
  });
});

describe('storage & backup/restore', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('falls back to initial workspace state when localStorage is empty or corrupted', () => {
    const fresh = loadWorkspaceState();
    expect(fresh.invoices).toHaveLength(1);

    window.localStorage.setItem(STORAGE_KEY, '{not-valid-json');
    const recovered = loadWorkspaceState();
    expect(recovered.invoices).toHaveLength(1);
  });

  it('persists and restores workspace state via localStorage', () => {
    const state = createInitialWorkspaceState();
    state.invoices[0].invoiceNumber = 'INV-CUSTOM-999';
    state.preferences.theme = 'dark';

    saveWorkspaceState(state);
    const loaded = loadWorkspaceState();

    expect(loaded.invoices[0].invoiceNumber).toBe('INV-CUSTOM-999');
    expect(loaded.preferences.theme).toBe('dark');
    expect(loaded.activeInvoiceId).toBe(state.activeInvoiceId);
  });

  it('swallows localStorage quota errors gracefully', () => {
    const spy = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      });

    expect(() => saveWorkspaceState(createInitialWorkspaceState())).not.toThrow();
    spy.mockRestore();
  });

  it('round-trips WorkspaceBackupV1 JSON cleanly', () => {
    const state = createInitialWorkspaceState();
    state.invoices[0].shipToEnabled = true;
    state.invoices[0].shipTo = 'Warehouse 4, Oakland CA';

    const backup = exportWorkspaceBackup(state);
    expect(backup.schemaVersion).toBe(1);

    const parsed = parseWorkspaceImport(JSON.stringify(backup));
    expect(parsed.ok).toBe(true);
    if (parsed.ok && parsed.kind === 'workspace') {
      expect(parsed.state.invoices).toHaveLength(1);
      expect(parsed.state.invoices[0].shipToEnabled).toBe(true);
      expect(parsed.state.invoices[0].shipTo).toBe('Warehouse 4, Oakland CA');
    } else {
      throw new Error('Expected workspace import result');
    }
  });

  it('imports a single InvoiceDocument JSON file', () => {
    const invoice = createSampleInvoice();
    invoice.invoiceNumber = 'INV-SINGLE-007';

    const parsed = parseWorkspaceImport(JSON.stringify(invoice));
    expect(parsed.ok).toBe(true);
    if (parsed.ok && parsed.kind === 'invoice') {
      expect(parsed.invoice.invoiceNumber).toBe('INV-SINGLE-007');
      expect(parsed.invoice.items.length).toBeGreaterThan(0);
    } else {
      throw new Error('Expected single invoice import result');
    }
  });

  it('rejects empty, malformed, unsupported schema, and unrecognized JSON', () => {
    expect(parseWorkspaceImport('').ok).toBe(false);
    expect(parseWorkspaceImport('{bad json').ok).toBe(false);
    expect(parseWorkspaceImport('[]').ok).toBe(false);
    expect(
      parseWorkspaceImport(JSON.stringify({ schemaVersion: 99, state: {} })).ok,
    ).toBe(false);
    expect(
      parseWorkspaceImport(JSON.stringify({ schemaVersion: 1, state: { invoices: [] } })).ok,
    ).toBe(false);
    expect(parseWorkspaceImport(JSON.stringify({ hello: 'world' })).ok).toBe(false);
  });
});
