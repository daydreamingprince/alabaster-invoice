import type {
  InvoiceDocument,
  PartyInfo,
  PaymentInfo,
  SavedProfile,
  WorkspacePreferences,
  WorkspaceState,
} from '../types/invoice';

export const ACCENT_PRESETS: ReadonlyArray<{ name: string; hex: string }> = [
  { name: 'Obsidian', hex: '#1c1917' },
  { name: 'Slate', hex: '#334155' },
  { name: 'Forest', hex: '#1f4d3a' },
  { name: 'Cobalt', hex: '#1d4ed8' },
  { name: 'Terracotta', hex: '#9a3412' },
  { name: 'Plum', hex: '#581c87' },
] as const;

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  const base = match
    ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
    : new Date();
  base.setUTCDate(base.getUTCDate() + Math.trunc(days));
  const y = base.getUTCFullYear();
  const m = String(base.getUTCMonth() + 1).padStart(2, '0');
  const d = String(base.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatInvoiceNumber(prefix: string, sequence: number): string {
  const safeSeq = Math.max(1, Math.floor(Number.isFinite(sequence) ? sequence : 1));
  return `${prefix}${String(safeSeq).padStart(3, '0')}`;
}

function emptyParty(): PartyInfo {
  return {
    name: '',
    email: '',
    phone: '',
    address: '',
    taxId: '',
    website: '',
  };
}

function emptyPayment(): PaymentInfo {
  return {
    bankName: '',
    accountName: '',
    accountNumber: '',
    routingCode: '',
    paymentLink: '',
    instructions: '',
  };
}

export function createDefaultPreferences(): WorkspacePreferences {
  const year = new Date().getFullYear();
  return {
    theme: 'light',
    defaultCurrency: 'USD',
    defaultPaperSize: 'a4',
    defaultLayout: 'classic',
    defaultTaxMode: 'global',
    defaultTaxRate: 8.5,
    defaultTaxLabel: 'Tax',
    invoicePrefix: `INV-${year}-`,
    nextInvoiceSequence: 2,
  };
}

export function createBlankInvoice(
  prefs: WorkspacePreferences,
  sequenceOverride?: number,
): InvoiceDocument {
  const now = new Date().toISOString();
  const issueDate = todayIso();
  const dueDate = addDaysIso(issueDate, 14);
  const seq = sequenceOverride ?? prefs.nextInvoiceSequence;

  return {
    id: generateId(),
    invoiceNumber: formatInvoiceNumber(prefs.invoicePrefix, seq),
    title: 'INVOICE',
    issueDate,
    dueDate,
    poNumber: '',
    currency: prefs.defaultCurrency,
    logoDataUrl: null,
    accentColor: ACCENT_PRESETS[0].hex,
    layout: prefs.defaultLayout,
    paperSize: prefs.defaultPaperSize,
    sender: emptyParty(),
    recipient: emptyParty(),
    shipToEnabled: false,
    shipTo: '',
    items: [
      {
        id: generateId(),
        description: '',
        details: '',
        quantity: 1,
        unitPrice: 0,
        taxRate: prefs.defaultTaxRate,
        unit: '',
      },
    ],
    taxMode: prefs.defaultTaxMode,
    globalTaxRate: prefs.defaultTaxRate,
    taxLabel: prefs.defaultTaxLabel,
    discountType: 'percent',
    discountValue: 0,
    shippingAmount: 0,
    amountPaid: 0,
    notes: '',
    terms: 'Payment due within 14 days of issue date.',
    payment: emptyPayment(),
    createdAt: now,
    updatedAt: now,
  };
}

const SAMPLE_SENDER: PartyInfo = {
  name: 'Alabaster Design Studio',
  email: 'billing@alabasterstudio.co',
  phone: '+1 (415) 555-0194',
  address: '548 Market St, Suite 41200\nSan Francisco, CA 94104\nUnited States',
  taxId: 'EIN 84-3920145',
  website: 'alabasterstudio.co',
};

const SAMPLE_CLIENT: PartyInfo = {
  name: 'Northstar Labs Inc.',
  email: 'accounts@northstarlabs.io',
  phone: '+1 (212) 555-0148',
  address: '228 Park Ave S, Floor 9\nNew York, NY 10003\nUnited States',
  taxId: 'EIN 91-2048812',
  website: 'northstarlabs.io',
};

export function createSampleInvoice(): InvoiceDocument {
  const now = new Date().toISOString();
  const issueDate = todayIso();
  const dueDate = addDaysIso(issueDate, 14);
  const year = new Date().getFullYear();

  return {
    id: generateId(),
    invoiceNumber: formatInvoiceNumber(`INV-${year}-`, 1),
    title: 'INVOICE',
    issueDate,
    dueDate,
    poNumber: 'PO-4092',
    currency: 'USD',
    logoDataUrl: null,
    accentColor: ACCENT_PRESETS[0].hex,
    layout: 'classic',
    paperSize: 'a4',
    sender: { ...SAMPLE_SENDER },
    recipient: { ...SAMPLE_CLIENT },
    shipToEnabled: false,
    shipTo: '',
    items: [
      {
        id: generateId(),
        description: 'Brand Identity & Visual System',
        details: 'Typography scale, color architecture, and component tokens',
        quantity: 1,
        unitPrice: 2800,
        taxRate: 8.5,
        unit: 'project',
      },
      {
        id: generateId(),
        description: 'Web Application UI Design',
        details: 'Responsive editor, live preview workspace, and print stylesheets',
        quantity: 18,
        unitPrice: 145,
        taxRate: 8.5,
        unit: 'hrs',
      },
      {
        id: generateId(),
        description: 'Interactive Prototype & Design QA',
        details: 'Cross-browser fidelity review and accessibility pass',
        quantity: 6,
        unitPrice: 130,
        taxRate: 8.5,
        unit: 'hrs',
      },
    ],
    taxMode: 'global',
    globalTaxRate: 8.5,
    taxLabel: 'Sales Tax',
    discountType: 'percent',
    discountValue: 5,
    shippingAmount: 0,
    amountPaid: 1500,
    notes: 'Thank you for partnering with Alabaster Design Studio. Please reference the invoice number on your transfer.',
    terms: 'Net 14. Late balances accrue 1.5% monthly interest after 30 days.',
    payment: {
      bankName: 'Mercury Business Banking',
      accountName: 'Alabaster Design Studio LLC',
      accountNumber: '2024981104',
      routingCode: '021000021',
      paymentLink: 'https://pay.alabasterstudio.co/inv-001',
      instructions: 'ACH or wire transfer preferred.',
    },
    createdAt: now,
    updatedAt: now,
  };
}

export function createInitialWorkspaceState(): WorkspaceState {
  const now = new Date().toISOString();
  const sample = createSampleInvoice();
  const preferences = createDefaultPreferences();

  const profiles: SavedProfile[] = [
    {
      id: generateId(),
      role: 'sender',
      label: 'Alabaster Design Studio',
      party: { ...SAMPLE_SENDER },
      updatedAt: now,
    },
    {
      id: generateId(),
      role: 'client',
      label: 'Northstar Labs Inc.',
      party: { ...SAMPLE_CLIENT },
      updatedAt: now,
    },
  ];

  return {
    activeInvoiceId: sample.id,
    invoices: [sample],
    profiles,
    preferences,
  };
}
