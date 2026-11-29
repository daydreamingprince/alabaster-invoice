export type CurrencyCode =
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'CAD'
  | 'AUD'
  | 'JPY'
  | 'CHF'
  | 'SGD'
  | 'INR'
  | 'NZD'
  | 'HKD'
  | 'SEK'
  | 'NOK'
  | 'DKK'
  | 'MXN'
  | 'BRL'
  | 'ZAR'
  | 'AED'
  | 'MYR'
  | 'PHP'
  | 'KRW'
  | 'CNY';

export interface CurrencyInfo {
  code: CurrencyCode;
  symbol: string;
  name: string;
  locale: string;
  decimals: number;
}

export type PaperSize = 'a4' | 'letter';

export type LayoutPreset = 'classic' | 'modern';

export type BuilderTheme = 'light' | 'dark';

export type DiscountType = 'percent' | 'fixed';

export type TaxMode = 'global' | 'per-item' | 'none';

export interface PartyInfo {
  name: string;
  email: string;
  phone: string;
  address: string;
  taxId: string;
  website?: string;
}

export interface SavedProfile {
  id: string;
  role: 'sender' | 'client';
  label: string;
  party: PartyInfo;
  logoDataUrl?: string;
  shipTo?: string;
  updatedAt: string;
}

export interface LineItem {
  id: string;
  description: string;
  details?: string;
  quantity: number;
  unitPrice: number;
  /** Percentage tax rate (e.g. 8.5 for 8.5%); applied when taxMode is 'per-item'. */
  taxRate: number;
  unit?: string;
  discount?: number;
  discountType?: DiscountType;
}

export interface PaymentInfo {
  bankName: string;
  accountName: string;
  accountNumber: string;
  /** Routing number, IBAN, SWIFT/BIC, or sort code. */
  routingCode: string;
  paymentLink: string;
  instructions: string;
}

export interface InvoiceDocument {
  id: string;
  invoiceNumber: string;
  title: string;
  /** ISO date string (YYYY-MM-DD). */
  issueDate: string;
  /** ISO date string (YYYY-MM-DD). */
  dueDate: string;
  poNumber?: string;
  currency: CurrencyCode;
  logoDataUrl: string | null;
  accentColor: string;
  layout: LayoutPreset;
  paperSize: PaperSize;
  sender: PartyInfo;
  recipient: PartyInfo;
  shipToEnabled?: boolean;
  shipTo?: string;
  items: LineItem[];
  taxMode: TaxMode;
  /** Percentage tax rate (e.g. 10 for 10%); applied when taxMode is 'global'. */
  globalTaxRate: number;
  taxLabel: string;
  discountType: DiscountType;
  /** Percentage (0–100) when discountType is 'percent', or fixed amount when 'fixed'. */
  discountValue: number;
  shippingAmount: number;
  amountPaid: number;
  notes: string;
  terms: string;
  payment: PaymentInfo;
  /** ISO timestamp. */
  createdAt: string;
  /** ISO timestamp. */
  updatedAt: string;
}

export interface TaxBreakdownItem {
  rate: number;
  label: string;
  taxableAmount: number;
  taxAmount: number;
}

export interface InvoiceTotals {
  subtotal: number;
  itemDiscountsTotal: number;
  discountAmount: number;
  taxableSubtotal: number;
  taxTotal: number;
  taxBreakdown: TaxBreakdownItem[];
  shippingAmount: number;
  total: number;
  amountPaid: number;
  balanceDue: number;
}

export interface WorkspacePreferences {
  theme: BuilderTheme;
  defaultCurrency: CurrencyCode;
  defaultPaperSize: PaperSize;
  defaultLayout: LayoutPreset;
  defaultTaxMode: TaxMode;
  defaultTaxRate: number;
  defaultTaxLabel: string;
  invoicePrefix: string;
  nextInvoiceSequence: number;
}

export interface WorkspaceState {
  activeInvoiceId: string;
  invoices: InvoiceDocument[];
  profiles: SavedProfile[];
  preferences: WorkspacePreferences;
}

export interface WorkspaceBackupV1 {
  schemaVersion: 1;
  exportedAt: string;
  state: WorkspaceState;
}
