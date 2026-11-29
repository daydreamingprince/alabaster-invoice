import type {
  CurrencyCode,
  InvoiceDocument,
  LineItem,
  PartyInfo,
  PaymentInfo,
  SavedProfile,
  WorkspaceBackupV1,
  WorkspacePreferences,
  WorkspaceState,
} from '../types/invoice';
import { CURRENCIES } from './currencies';
import {
  ACCENT_PRESETS,
  createDefaultPreferences,
  createInitialWorkspaceState,
  generateId,
  todayIso,
  addDaysIso,
} from './defaults';

export const STORAGE_KEY = 'alabaster-invoice:workspace:v1';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asCurrency(value: unknown, fallback: CurrencyCode = 'USD'): CurrencyCode {
  if (typeof value === 'string' && value in CURRENCIES) {
    return value as CurrencyCode;
  }
  return fallback;
}

function normalizeParty(raw: unknown): PartyInfo {
  const obj = isRecord(raw) ? raw : {};
  return {
    name: asString(obj.name),
    email: asString(obj.email),
    phone: asString(obj.phone),
    address: asString(obj.address),
    taxId: asString(obj.taxId),
    website: typeof obj.website === 'string' ? obj.website : undefined,
  };
}

function normalizePayment(raw: unknown): PaymentInfo {
  const obj = isRecord(raw) ? raw : {};
  return {
    bankName: asString(obj.bankName),
    accountName: asString(obj.accountName),
    accountNumber: asString(obj.accountNumber),
    routingCode: asString(obj.routingCode),
    paymentLink: asString(obj.paymentLink),
    instructions: asString(obj.instructions),
  };
}

function normalizeLineItem(raw: unknown): LineItem | null {
  if (!isRecord(raw)) return null;
  return {
    id: asString(raw.id) || generateId(),
    description: asString(raw.description),
    details: typeof raw.details === 'string' ? raw.details : undefined,
    quantity: asNumber(raw.quantity, 1),
    unitPrice: asNumber(raw.unitPrice, 0),
    taxRate: asNumber(raw.taxRate, 0),
    unit: typeof raw.unit === 'string' ? raw.unit : undefined,
    discount: typeof raw.discount === 'number' && Number.isFinite(raw.discount) ? raw.discount : undefined,
    discountType:
      raw.discountType === 'fixed' || raw.discountType === 'percent'
        ? raw.discountType
        : undefined,
  };
}

function normalizeInvoice(raw: unknown): InvoiceDocument | null {
  if (!isRecord(raw)) return null;
  // Require at least an invoiceNumber or items array to distinguish from arbitrary JSON
  if (typeof raw.invoiceNumber !== 'string' && !Array.isArray(raw.items)) {
    return null;
  }

  const now = new Date().toISOString();
  const issueDate = asString(raw.issueDate) || todayIso();
  const dueDate = asString(raw.dueDate) || addDaysIso(issueDate, 14);
  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const items = rawItems
    .map(normalizeLineItem)
    .filter((item): item is LineItem => item !== null);

  return {
    id: asString(raw.id) || generateId(),
    invoiceNumber: asString(raw.invoiceNumber, 'INV-001'),
    title: asString(raw.title, 'INVOICE'),
    issueDate,
    dueDate,
    poNumber: typeof raw.poNumber === 'string' ? raw.poNumber : undefined,
    currency: asCurrency(raw.currency, 'USD'),
    logoDataUrl: typeof raw.logoDataUrl === 'string' ? raw.logoDataUrl : null,
    accentColor: asString(raw.accentColor, ACCENT_PRESETS[0].hex),
    layout: raw.layout === 'modern' ? 'modern' : 'classic',
    paperSize: raw.paperSize === 'letter' ? 'letter' : 'a4',
    sender: normalizeParty(raw.sender),
    recipient: normalizeParty(raw.recipient),
    shipToEnabled: typeof raw.shipToEnabled === 'boolean' ? raw.shipToEnabled : false,
    shipTo: typeof raw.shipTo === 'string' ? raw.shipTo : '',
    items,
    taxMode:
      raw.taxMode === 'per-item' || raw.taxMode === 'none' || raw.taxMode === 'global'
        ? raw.taxMode
        : 'global',
    globalTaxRate: asNumber(raw.globalTaxRate, 0),
    taxLabel: asString(raw.taxLabel, 'Tax'),
    discountType: raw.discountType === 'fixed' ? 'fixed' : 'percent',
    discountValue: asNumber(raw.discountValue, 0),
    shippingAmount: asNumber(raw.shippingAmount, 0),
    amountPaid: asNumber(raw.amountPaid, 0),
    notes: asString(raw.notes),
    terms: asString(raw.terms),
    payment: normalizePayment(raw.payment),
    createdAt: asString(raw.createdAt, now),
    updatedAt: asString(raw.updatedAt, now),
  };
}

function normalizeProfile(raw: unknown): SavedProfile | null {
  if (!isRecord(raw)) return null;
  const role = raw.role === 'sender' || raw.role === 'client' ? raw.role : null;
  if (!role) return null;
  return {
    id: asString(raw.id) || generateId(),
    role,
    label: asString(raw.label) || 'Untitled Profile',
    party: normalizeParty(raw.party),
    logoDataUrl: typeof raw.logoDataUrl === 'string' ? raw.logoDataUrl : undefined,
    shipTo: typeof raw.shipTo === 'string' ? raw.shipTo : undefined,
    updatedAt: asString(raw.updatedAt, new Date().toISOString()),
  };
}

function normalizePreferences(raw: unknown): WorkspacePreferences {
  const defaults = createDefaultPreferences();
  if (!isRecord(raw)) return defaults;

  return {
    theme: raw.theme === 'dark' ? 'dark' : 'light',
    defaultCurrency: asCurrency(raw.defaultCurrency, defaults.defaultCurrency),
    defaultPaperSize: raw.defaultPaperSize === 'letter' ? 'letter' : 'a4',
    defaultLayout: raw.defaultLayout === 'modern' ? 'modern' : 'classic',
    defaultTaxMode:
      raw.defaultTaxMode === 'per-item' ||
      raw.defaultTaxMode === 'none' ||
      raw.defaultTaxMode === 'global'
        ? raw.defaultTaxMode
        : defaults.defaultTaxMode,
    defaultTaxRate: asNumber(raw.defaultTaxRate, defaults.defaultTaxRate),
    defaultTaxLabel: asString(raw.defaultTaxLabel, defaults.defaultTaxLabel),
    invoicePrefix: asString(raw.invoicePrefix, defaults.invoicePrefix),
    nextInvoiceSequence: Math.max(
      1,
      Math.floor(asNumber(raw.nextInvoiceSequence, defaults.nextInvoiceSequence)),
    ),
  };
}

function normalizeWorkspaceState(raw: unknown): WorkspaceState | null {
  if (!isRecord(raw) || !Array.isArray(raw.invoices)) return null;

  const invoices = raw.invoices
    .map(normalizeInvoice)
    .filter((inv): inv is InvoiceDocument => inv !== null);

  if (invoices.length === 0) return null;

  const profiles = Array.isArray(raw.profiles)
    ? raw.profiles
        .map(normalizeProfile)
        .filter((p): p is SavedProfile => p !== null)
    : [];

  const requestedActiveId = asString(raw.activeInvoiceId);
  const activeInvoiceId = invoices.some((inv) => inv.id === requestedActiveId)
    ? requestedActiveId
    : invoices[0].id;

  return {
    activeInvoiceId,
    invoices,
    profiles,
    preferences: normalizePreferences(raw.preferences),
  };
}

export function loadWorkspaceState(): WorkspaceState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createInitialWorkspaceState();
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialWorkspaceState();

    const parsed: unknown = JSON.parse(raw);
    const normalized = normalizeWorkspaceState(parsed);
    return normalized ?? createInitialWorkspaceState();
  } catch {
    return createInitialWorkspaceState();
  }
}

export function saveWorkspaceState(state: WorkspaceState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function exportWorkspaceBackup(state: WorkspaceState): WorkspaceBackupV1 {
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    state,
  };
}

export type WorkspaceImportResult =
  | { ok: true; kind: 'workspace'; state: WorkspaceState }
  | { ok: true; kind: 'invoice'; invoice: InvoiceDocument }
  | { ok: false; error: string };

export function parseWorkspaceImport(rawJson: string): WorkspaceImportResult {
  if (typeof rawJson !== 'string' || !rawJson.trim()) {
    return { ok: false, error: 'Import file is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Expected a JSON object.' };
  }

  // Case 1: Versioned WorkspaceBackupV1 envelope
  if ('schemaVersion' in parsed) {
    if (parsed.schemaVersion !== 1) {
      return {
        ok: false,
        error: `Unsupported backup schema version: ${String(parsed.schemaVersion)}.`,
      };
    }
    const state = normalizeWorkspaceState(parsed.state);
    if (!state) {
      return { ok: false, error: 'Workspace backup contains no valid invoices.' };
    }
    return { ok: true, kind: 'workspace', state };
  }

  // Case 2: Bare WorkspaceState object
  if (Array.isArray(parsed.invoices)) {
    const state = normalizeWorkspaceState(parsed);
    if (!state) {
      return { ok: false, error: 'Workspace data contains no valid invoices.' };
    }
    return { ok: true, kind: 'workspace', state };
  }

  // Case 3: Single InvoiceDocument JSON
  const invoice = normalizeInvoice(parsed);
  if (invoice) {
    return { ok: true, kind: 'invoice', invoice };
  }

  return {
    ok: false,
    error: 'Unrecognized JSON format. Expected an Alabaster workspace backup or invoice file.',
  };
}

export function downloadJson(filename: string, payload: unknown): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename.endsWith('.json') ? filename : `${filename}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
