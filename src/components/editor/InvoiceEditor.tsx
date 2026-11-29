import type { JSX } from 'react';
import type {
  InvoiceDocument,
  PartyInfo,
  SavedProfile,
} from '../../types/invoice';
import { StyleBar } from './StyleBar';
import { MetadataSection } from './MetadataSection';
import { PartySection } from './PartySection';
import { LineItemsSection } from './LineItemsSection';
import { PaymentNotesSection } from './PaymentNotesSection';

export interface InvoiceEditorProps {
  invoice: InvoiceDocument;
  profiles: SavedProfile[];
  onChange: (updater: (prev: InvoiceDocument) => InvoiceDocument) => void;
  onSaveProfile: (
    role: 'sender' | 'client',
    label: string,
    party: PartyInfo,
    logoDataUrl?: string,
    shipTo?: string,
  ) => void;
  onDeleteProfile: (profileId: string) => void;
  onNextInvoiceNumber: () => string;
  onResetInvoiceNumber: () => string;
}

export function InvoiceEditor({
  invoice,
  profiles,
  onChange,
  onSaveProfile,
  onDeleteProfile,
  onNextInvoiceNumber,
  onResetInvoiceNumber,
}: InvoiceEditorProps): JSX.Element {
  const handleApplyProfile = (profile: SavedProfile) => {
    onChange((prev) => {
      if (profile.role === 'sender') {
        return {
          ...prev,
          sender: { ...profile.party },
          logoDataUrl:
            profile.logoDataUrl !== undefined
              ? profile.logoDataUrl
              : prev.logoDataUrl,
          updatedAt: new Date().toISOString(),
        };
      }

      const hasShipTo = Boolean(profile.shipTo && profile.shipTo.trim());
      return {
        ...prev,
        recipient: { ...profile.party },
        shipToEnabled: hasShipTo ? true : prev.shipToEnabled,
        shipTo: hasShipTo ? profile.shipTo : prev.shipTo,
        updatedAt: new Date().toISOString(),
      };
    });
  };

  return (
    <div className="space-y-4 pb-8">
      <StyleBar
        layout={invoice.layout}
        paperSize={invoice.paperSize}
        accentColor={invoice.accentColor}
        onLayoutChange={(layout) =>
          onChange((prev) => ({
            ...prev,
            layout,
            updatedAt: new Date().toISOString(),
          }))
        }
        onPaperSizeChange={(paperSize) =>
          onChange((prev) => ({
            ...prev,
            paperSize,
            updatedAt: new Date().toISOString(),
          }))
        }
        onAccentColorChange={(accentColor) =>
          onChange((prev) => ({
            ...prev,
            accentColor,
            updatedAt: new Date().toISOString(),
          }))
        }
      />

      <MetadataSection
        invoice={invoice}
        onChange={onChange}
        onNextInvoiceNumber={onNextInvoiceNumber}
        onResetInvoiceNumber={onResetInvoiceNumber}
      />

      <PartySection
        role="sender"
        party={invoice.sender}
        logoDataUrl={invoice.logoDataUrl}
        profiles={profiles}
        onPartyChange={(updater) =>
          onChange((prev) => ({
            ...prev,
            sender: updater(prev.sender),
            updatedAt: new Date().toISOString(),
          }))
        }
        onLogoChange={(logoDataUrl) =>
          onChange((prev) => ({
            ...prev,
            logoDataUrl,
            updatedAt: new Date().toISOString(),
          }))
        }
        onSaveProfile={onSaveProfile}
        onDeleteProfile={onDeleteProfile}
        onApplyProfile={handleApplyProfile}
      />

      <PartySection
        role="client"
        party={invoice.recipient}
        shipToEnabled={invoice.shipToEnabled}
        shipTo={invoice.shipTo}
        profiles={profiles}
        onPartyChange={(updater) =>
          onChange((prev) => ({
            ...prev,
            recipient: updater(prev.recipient),
            updatedAt: new Date().toISOString(),
          }))
        }
        onShipToToggle={(shipToEnabled) =>
          onChange((prev) => ({
            ...prev,
            shipToEnabled,
            updatedAt: new Date().toISOString(),
          }))
        }
        onShipToChange={(shipTo) =>
          onChange((prev) => ({
            ...prev,
            shipTo,
            updatedAt: new Date().toISOString(),
          }))
        }
        onSaveProfile={onSaveProfile}
        onDeleteProfile={onDeleteProfile}
        onApplyProfile={handleApplyProfile}
      />

      <LineItemsSection invoice={invoice} onChange={onChange} />

      <PaymentNotesSection
        payment={invoice.payment}
        terms={invoice.terms}
        notes={invoice.notes}
        onPaymentChange={(updater) =>
          onChange((prev) => ({
            ...prev,
            payment: updater(prev.payment),
            updatedAt: new Date().toISOString(),
          }))
        }
        onTermsChange={(terms) =>
          onChange((prev) => ({
            ...prev,
            terms,
            updatedAt: new Date().toISOString(),
          }))
        }
        onNotesChange={(notes) =>
          onChange((prev) => ({
            ...prev,
            notes,
            updatedAt: new Date().toISOString(),
          }))
        }
      />
    </div>
  );
}
