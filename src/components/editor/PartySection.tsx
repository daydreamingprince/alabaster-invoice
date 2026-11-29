import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Building2,
  User,
  Upload,
  Trash2,
  Bookmark,
  ChevronDown,
  Check,
  X,
  Image as ImageIcon,
} from 'lucide-react';
import type { PartyInfo, SavedProfile } from '../../types/invoice';

export interface PartySectionProps {
  role: 'sender' | 'client';
  party: PartyInfo;
  logoDataUrl?: string | null;
  shipToEnabled?: boolean;
  shipTo?: string;
  profiles: SavedProfile[];
  onPartyChange: (updater: (prev: PartyInfo) => PartyInfo) => void;
  onLogoChange?: (logoDataUrl: string | null) => void;
  onShipToToggle?: (enabled: boolean) => void;
  onShipToChange?: (shipTo: string) => void;
  onSaveProfile: (
    role: 'sender' | 'client',
    label: string,
    party: PartyInfo,
    logoDataUrl?: string,
    shipTo?: string,
  ) => void;
  onDeleteProfile: (profileId: string) => void;
  onApplyProfile: (profile: SavedProfile) => void;
}

const MAX_LOGO_WIDTH = 400;
const MAX_SVG_BYTES = 512 * 1024;

const inputBaseClass =
  'w-full rounded-lg border border-[var(--builder-border)] bg-[var(--builder-elevated)] px-3 py-2 text-sm text-[var(--builder-ink)] placeholder:text-[var(--builder-muted)]/60 transition-colors focus:border-[var(--builder-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--builder-ink)]/10';

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

function resizeRasterLogo(dataUrl: string, mimeType: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const naturalW = img.naturalWidth || img.width;
      const naturalH = img.naturalHeight || img.height;
      if (!naturalW || !naturalH) {
        reject(new Error('Invalid image dimensions.'));
        return;
      }

      const scale = naturalW > MAX_LOGO_WIDTH ? MAX_LOGO_WIDTH / naturalW : 1;
      const targetW = Math.max(1, Math.round(naturalW * scale));
      const targetH = Math.max(1, Math.round(naturalH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }

      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const outputMime =
        mimeType === 'image/jpeg' ? 'image/jpeg' : 'image/png';
      const quality = outputMime === 'image/jpeg' ? 0.88 : undefined;
      resolve(canvas.toDataURL(outputMime, quality));
    };
    img.onerror = () => reject(new Error('Could not decode image file.'));
    img.src = dataUrl;
  });
}

export function PartySection({
  role,
  party,
  logoDataUrl,
  shipToEnabled = false,
  shipTo = '',
  profiles,
  onPartyChange,
  onLogoChange,
  onShipToToggle,
  onShipToChange,
  onSaveProfile,
  onDeleteProfile,
  onApplyProfile,
}: PartySectionProps) {
  const isSender = role === 'sender';
  const roleProfiles = profiles.filter((p) => p.role === role);
  const idPrefix = `party-${role}`;

  const [menuOpen, setMenuOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileLabel, setProfileLabel] = useState('');
  const [logoError, setLogoError] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [menuOpen]);

  const handleLogoFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !onLogoChange) return;

    setLogoError(null);

    const allowedTypes = [
      'image/png',
      'image/jpeg',
      'image/svg+xml',
      'image/webp',
    ];
    if (!allowedTypes.includes(file.type)) {
      setLogoError('Please upload a PNG, JPG, SVG, or WebP image.');
      return;
    }

    try {
      if (file.type === 'image/svg+xml') {
        if (file.size > MAX_SVG_BYTES) {
          setLogoError('SVG logo must be under 512 KB.');
          return;
        }
        const svgDataUrl = await readFileAsDataUrl(file);
        onLogoChange(svgDataUrl);
        return;
      }

      const rawDataUrl = await readFileAsDataUrl(file);
      const resized = await resizeRasterLogo(rawDataUrl, file.type);
      onLogoChange(resized);
    } catch (err) {
      setLogoError(
        err instanceof Error ? err.message : 'Failed to process logo image.',
      );
    }
  };

  const handleStartSaveProfile = () => {
    setProfileLabel(
      party.name.trim() || (isSender ? 'My Business' : 'Client Profile'),
    );
    setSavingProfile(true);
    setMenuOpen(false);
  };

  const handleConfirmSaveProfile = (event: FormEvent) => {
    event.preventDefault();
    const label =
      profileLabel.trim() ||
      party.name.trim() ||
      (isSender ? 'My Business' : 'Client Profile');
    onSaveProfile(
      role,
      label,
      { ...party },
      isSender ? (logoDataUrl ?? undefined) : undefined,
      !isSender && shipToEnabled && shipTo.trim() ? shipTo : undefined,
    );
    setSavingProfile(false);
    setProfileLabel('');
  };

  return (
    <section
      aria-labelledby={`${idPrefix}-heading`}
      className="rounded-xl border border-[var(--builder-border)] bg-[var(--builder-surface)] p-4 sm:p-5"
    >
      {/* Header + Saved Profiles Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {isSender ? (
            <Building2
              className="h-4 w-4 text-[var(--builder-muted)]"
              aria-hidden="true"
            />
          ) : (
            <User
              className="h-4 w-4 text-[var(--builder-muted)]"
              aria-hidden="true"
            />
          )}
          <h2
            id={`${idPrefix}-heading`}
            className="text-sm font-semibold tracking-tight text-[var(--builder-ink)]"
          >
            {isSender ? 'From (Sender)' : 'Bill To (Client)'}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Saved Profiles Dropdown */}
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              disabled={roleProfiles.length === 0}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--builder-border)] bg-[var(--builder-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--builder-ink)] transition-colors hover:border-[var(--builder-border-strong)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Bookmark className="h-3.5 w-3.5 text-[var(--builder-muted)]" aria-hidden="true" />
              <span>
                Profiles{roleProfiles.length > 0 ? ` (${roleProfiles.length})` : ''}
              </span>
              <ChevronDown className="h-3 w-3 text-[var(--builder-muted)]" aria-hidden="true" />
            </button>

            {menuOpen && roleProfiles.length > 0 && (
              <div
                role="menu"
                className="absolute right-0 z-20 mt-1.5 w-64 overflow-hidden rounded-xl border border-[var(--builder-border-strong)] bg-[var(--builder-elevated)] shadow-lg"
              >
                <div className="border-b border-[var(--builder-border)] px-3 py-2 text-[11px] font-medium tracking-wide text-[var(--builder-muted)] uppercase">
                  Saved {isSender ? 'Sender' : 'Client'} Profiles
                </div>
                <ul className="max-h-56 divide-y divide-[var(--builder-border)] overflow-y-auto">
                  {roleProfiles.map((profile) => (
                    <li
                      key={profile.id}
                      className="flex items-center justify-between gap-1 px-2 py-1.5 hover:bg-[var(--builder-canvas)]"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onApplyProfile(profile);
                          setMenuOpen(false);
                        }}
                        className="min-w-0 flex-1 rounded-md px-1.5 py-1 text-left"
                      >
                        <div className="truncate text-xs font-medium text-[var(--builder-ink)]">
                          {profile.label}
                        </div>
                        {profile.party.email && (
                          <div className="truncate text-[11px] text-[var(--builder-muted)]">
                            {profile.party.email}
                          </div>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteProfile(profile.id);
                          if (roleProfiles.length <= 1) {
                            setMenuOpen(false);
                          }
                        }}
                        aria-label={`Delete profile ${profile.label}`}
                        title="Delete saved profile"
                        className="shrink-0 rounded-md p-1.5 text-[var(--builder-muted)] transition-colors hover:bg-red-500/10 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Save Current Profile Button */}
          <button
            type="button"
            onClick={handleStartSaveProfile}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--builder-border)] bg-[var(--builder-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--builder-ink)] transition-colors hover:border-[var(--builder-border-strong)] hover:bg-[var(--builder-canvas)]"
          >
            Save Profile
          </button>
        </div>
      </div>

      {/* Inline Save Profile Bar */}
      {savingProfile && (
        <form
          onSubmit={handleConfirmSaveProfile}
          className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-[var(--builder-border-strong)] bg-[var(--builder-canvas)] p-2.5"
        >
          <label htmlFor={`${idPrefix}-profile-label`} className="sr-only">
            Profile name
          </label>
          <input
            id={`${idPrefix}-profile-label`}
            type="text"
            value={profileLabel}
            onChange={(e) => setProfileLabel(e.target.value)}
            placeholder="Profile name..."
            autoFocus
            className="min-w-0 flex-1 rounded-md border border-[var(--builder-border)] bg-[var(--builder-elevated)] px-2.5 py-1.5 text-xs text-[var(--builder-ink)] focus:border-[var(--builder-ink)] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-md bg-[var(--builder-ink)] px-2.5 py-1.5 text-xs font-medium text-[var(--builder-elevated)] transition-opacity hover:opacity-90"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Save
          </button>
          <button
            type="button"
            onClick={() => setSavingProfile(false)}
            aria-label="Cancel saving profile"
            className="rounded-md p-1.5 text-[var(--builder-muted)] hover:bg-[var(--builder-elevated)] hover:text-[var(--builder-ink)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </form>
      )}

      {/* Sender Logo Upload */}
      {isSender && onLogoChange && (
        <div className="mb-4">
          <span className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]">
            Brand Logo{' '}
            <span className="font-normal opacity-75">(PNG, JPG, SVG, WebP)</span>
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/svg+xml,image/webp"
            onChange={handleLogoFileChange}
            className="hidden"
            aria-label="Upload brand logo"
          />

          {logoDataUrl ? (
            <div className="flex items-center gap-3 rounded-lg border border-[var(--builder-border)] bg-[var(--builder-elevated)] p-2.5">
              <div className="flex h-12 w-24 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[var(--builder-border)] bg-white p-1.5">
                <img
                  src={logoDataUrl}
                  alt="Uploaded brand logo"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--builder-border)] bg-[var(--builder-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--builder-ink)] transition-colors hover:border-[var(--builder-border-strong)]"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Replace
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLogoChange(null);
                    setLogoError(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--builder-border)] bg-[var(--builder-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--builder-muted)] transition-colors hover:border-red-500/40 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--builder-border-strong)] bg-[var(--builder-elevated)]/60 px-4 py-3 text-xs font-medium text-[var(--builder-muted)] transition-colors hover:border-[var(--builder-ink)] hover:bg-[var(--builder-elevated)] hover:text-[var(--builder-ink)]"
            >
              <ImageIcon className="h-4 w-4" aria-hidden="true" />
              <span>Upload logo (auto-resized for fast local storage)</span>
            </button>
          )}

          {logoError && (
            <p role="alert" className="mt-1.5 text-xs text-red-600">
              {logoError}
            </p>
          )}
        </div>
      )}

      {/* Party Fields */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor={`${idPrefix}-name`}
            className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
          >
            Business / Full Name
          </label>
          <input
            id={`${idPrefix}-name`}
            type="text"
            value={party.name}
            onChange={(e) =>
              onPartyChange((prev) => ({ ...prev, name: e.target.value }))
            }
            placeholder={isSender ? 'Alabaster Studio LLC' : 'Acme Corp'}
            className={inputBaseClass}
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-email`}
            className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
          >
            Email
          </label>
          <input
            id={`${idPrefix}-email`}
            type="email"
            value={party.email}
            onChange={(e) =>
              onPartyChange((prev) => ({ ...prev, email: e.target.value }))
            }
            placeholder={isSender ? 'billing@studio.co' : 'ap@client.com'}
            className={inputBaseClass}
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-phone`}
            className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
          >
            Phone
          </label>
          <input
            id={`${idPrefix}-phone`}
            type="tel"
            value={party.phone}
            onChange={(e) =>
              onPartyChange((prev) => ({ ...prev, phone: e.target.value }))
            }
            placeholder="+1 (555) 234-5678"
            className={`${inputBaseClass} tabular-nums`}
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-website`}
            className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
          >
            Website <span className="font-normal opacity-75">(optional)</span>
          </label>
          <input
            id={`${idPrefix}-website`}
            type="text"
            value={party.website ?? ''}
            onChange={(e) =>
              onPartyChange((prev) => ({ ...prev, website: e.target.value }))
            }
            placeholder="studio.co"
            className={inputBaseClass}
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-tax-id`}
            className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
          >
            Tax / Registration ID
          </label>
          <input
            id={`${idPrefix}-tax-id`}
            type="text"
            value={party.taxId}
            onChange={(e) =>
              onPartyChange((prev) => ({ ...prev, taxId: e.target.value }))
            }
            placeholder="VAT / EIN / GST"
            className={`${inputBaseClass} font-mono tabular-nums`}
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor={`${idPrefix}-address`}
            className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
          >
            Address
          </label>
          <textarea
            id={`${idPrefix}-address`}
            rows={2}
            value={party.address}
            onChange={(e) =>
              onPartyChange((prev) => ({ ...prev, address: e.target.value }))
            }
            placeholder="Street address, city, postal code, country"
            className={`${inputBaseClass} resize-y`}
          />
        </div>

        {/* Client Ship-To Toggle & Address */}
        {!isSender && onShipToToggle && onShipToChange && (
          <div className="sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--builder-ink)]">
              <input
                type="checkbox"
                checked={shipToEnabled}
                onChange={(e) => onShipToToggle(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--builder-border-strong)] accent-[var(--builder-ink)]"
              />
              Add Ship-To Address
            </label>

            {shipToEnabled && (
              <div className="mt-2.5">
                <label
                  htmlFor={`${idPrefix}-ship-to`}
                  className="mb-1.5 block text-xs font-medium text-[var(--builder-muted)]"
                >
                  Ship-To Address
                </label>
                <textarea
                  id={`${idPrefix}-ship-to`}
                  rows={2}
                  value={shipTo}
                  onChange={(e) => onShipToChange(e.target.value)}
                  placeholder="Recipient name, delivery street, city, postal code"
                  className={`${inputBaseClass} resize-y`}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
