# Alabaster Invoice

A fast, local-first web invoice maker crafted for freelancers, studios, and small businesses. Compose invoices in a calm split-screen workspace with real-time paper preview, accurate multi-currency math, and print-grade PDF export — with zero accounts, zero servers, and zero watermarks.

## Highlights

- **Instant Split-Screen Studio** — Edit invoice metadata, sender/client details, line items, and payment terms alongside a live, auto-scaled paper preview. Switches cleanly to a tabbed layout on mobile and tablet, with light and dark builder chrome.
- **Accurate Multi-Currency & Tax Engine** — Supports 22+ world currencies (including 0-decimal currencies like JPY and KRW), per-item or global tax rates with grouped tax breakdowns, per-item and global percent/fixed discounts, shipping, and partial payments / balance due.
- **Print-Grade PDF & Paper Fidelity** — Choose between **Classic Ledger** and **Modern Minimal** layouts, **A4** or **US Letter** paper sizes, custom brand accent colors, and logo upload. Printing dynamically sets `@page` size and document title and mounts an unscaled print-only sheet for crisp vector PDF output via your browser's Print / Save as PDF dialog (`Cmd/Ctrl + P`).
- **Local-First Workspace & Saved Profiles** — Every edit autosaves to `localStorage`. Manage multiple drafts from the Drafts Drawer (duplicate, delete, or load a sample invoice) and save reusable Sender and Client profiles (including logos and Ship-To addresses).
- **Portable JSON Backup & Restore** — Export your entire workspace (all drafts, profiles, and preferences) or a single invoice to JSON, and restore or merge JSON files at any time.

## Tech Stack

- **UI**: React 19, TypeScript (strict), Tailwind CSS v4, Lucide Icons
- **Build**: Vite
- **Testing**: Vitest, jsdom, Testing Library

## Quick Start

```bash
npm install
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start local Vite dev server |
| `npm run build` | Type-check (`tsc --noEmit`) and build production bundle |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run strict TypeScript type-checking |
| `npm test` | Run unit tests with Vitest |

## Architecture Overview

```text
src/
├── types/
│   └── invoice.ts                 # Canonical TypeScript data contracts
├── lib/
│   ├── currencies.ts              # 22+ currencies & locale-aware Intl formatting
│   ├── calc.ts                    # Pure rounding, discount, tax & totals engine
│   ├── defaults.ts                # Blank/sample invoices, accent presets, numbering
│   └── storage.ts                 # localStorage persistence & JSON backup/import
├── components/
│   ├── shell/
│   │   ├── TopBar.tsx             # Brand bar, drafts trigger, backup/import, theme, print
│   │   ├── DraftsDrawer.tsx       # Slide-over saved drafts manager
│   │   └── Toast.tsx              # Auto-dismissing status notifications
│   ├── editor/
│   │   ├── InvoiceEditor.tsx      # Editor composition & form rhythm
│   │   ├── StyleBar.tsx           # Layout preset, paper size, accent color swatches
│   │   ├── MetadataSection.tsx    # Title, invoice #, currency, dates, PO #
│   │   ├── PartySection.tsx       # Sender/Client details, logo upload, saved profiles
│   │   ├── LineItemsSection.tsx   # Line items, per-item/global tax, discounts, shipping
│   │   └── PaymentNotesSection.tsx# Bank details, payment link, terms & notes
│   └── preview/
│       ├── PreviewPane.tsx        # Auto-fit scaled paper canvas & quick preview bar
│       ├── InvoiceSheet.tsx       # Print-ready paper sheet wrapper (A4 / Letter)
│       ├── ClassicLedgerLayout.tsx# Editorial serif ledger template
│       └── ModernMinimalLayout.tsx# Clean geometric sans studio template
├── App.tsx                        # Workspace state orchestration & print-only mount
└── index.css                      # Tailwind v4 theme tokens & @media print rules
```

## License

MIT — see [LICENSE](./LICENSE).
