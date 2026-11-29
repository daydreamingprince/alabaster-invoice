import { Palette, LayoutTemplate, FileSpreadsheet } from 'lucide-react';
import type { LayoutPreset, PaperSize } from '../../types/invoice';
import { ACCENT_PRESETS } from '../../lib/defaults';

export interface StyleBarProps {
  layout: LayoutPreset;
  paperSize: PaperSize;
  accentColor: string;
  onLayoutChange: (layout: LayoutPreset) => void;
  onPaperSizeChange: (paperSize: PaperSize) => void;
  onAccentColorChange: (color: string) => void;
}

export function StyleBar({
  layout,
  paperSize,
  accentColor,
  onLayoutChange,
  onPaperSizeChange,
  onAccentColorChange,
}: StyleBarProps) {
  const isPresetColor = ACCENT_PRESETS.some(
    (preset) => preset.hex.toLowerCase() === accentColor.toLowerCase(),
  );

  return (
    <section
      aria-label="Invoice appearance"
      className="rounded-xl border border-[var(--builder-border)] bg-[var(--builder-surface)] p-4 sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        {/* Layout Preset */}
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wide text-[var(--builder-muted)] uppercase">
            <LayoutTemplate className="h-3.5 w-3.5" aria-hidden="true" />
            Layout
          </span>
          <div
            role="group"
            aria-label="Layout preset"
            className="inline-flex rounded-lg border border-[var(--builder-border)] bg-[var(--builder-canvas)] p-0.5"
          >
            {(
              [
                { value: 'classic', label: 'Classic Ledger' },
                { value: 'modern', label: 'Modern Minimal' },
              ] as const
            ).map((opt) => {
              const active = layout === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onLayoutChange(opt.value)}
                  aria-pressed={active}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[var(--builder-elevated)] text-[var(--builder-ink)] shadow-xs'
                      : 'text-[var(--builder-muted)] hover:text-[var(--builder-ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Paper Size */}
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wide text-[var(--builder-muted)] uppercase">
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            Paper
          </span>
          <div
            role="group"
            aria-label="Paper size"
            className="inline-flex rounded-lg border border-[var(--builder-border)] bg-[var(--builder-canvas)] p-0.5"
          >
            {(
              [
                { value: 'a4', label: 'A4' },
                { value: 'letter', label: 'US Letter' },
              ] as const
            ).map((opt) => {
              const active = paperSize === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onPaperSizeChange(opt.value)}
                  aria-pressed={active}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[var(--builder-elevated)] text-[var(--builder-ink)] shadow-xs'
                      : 'text-[var(--builder-muted)] hover:text-[var(--builder-ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Accent Color */}
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wide text-[var(--builder-muted)] uppercase">
            <Palette className="h-3.5 w-3.5" aria-hidden="true" />
            Accent
          </span>
          <div className="flex items-center gap-2">
            {ACCENT_PRESETS.map((preset) => {
              const active =
                accentColor.toLowerCase() === preset.hex.toLowerCase();
              return (
                <button
                  key={preset.hex}
                  type="button"
                  title={preset.name}
                  aria-label={`Accent color ${preset.name}`}
                  aria-pressed={active}
                  onClick={() => onAccentColorChange(preset.hex)}
                  className={`h-6 w-6 rounded-full border transition-transform hover:scale-110 ${
                    active
                      ? 'scale-110 border-[var(--builder-ink)] ring-2 ring-[var(--builder-ink)]/25 ring-offset-2 ring-offset-[var(--builder-surface)]'
                      : 'border-black/15'
                  }`}
                  style={{ backgroundColor: preset.hex }}
                />
              );
            })}

            <label
              title="Custom accent color"
              className={`relative flex h-6 w-6 cursor-pointer items-center justify-center overflow-hidden rounded-full border transition-transform hover:scale-110 ${
                !isPresetColor
                  ? 'scale-110 border-[var(--builder-ink)] ring-2 ring-[var(--builder-ink)]/25 ring-offset-2 ring-offset-[var(--builder-surface)]'
                  : 'border-[var(--builder-border-strong)] bg-[var(--builder-elevated)]'
              }`}
              style={!isPresetColor ? { backgroundColor: accentColor } : undefined}
            >
              <span className="sr-only">Custom accent color</span>
              {isPresetColor && (
                <span
                  aria-hidden="true"
                  className="h-3 w-3 rounded-full"
                  style={{
                    background:
                      'conic-gradient(#ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ef4444)',
                  }}
                />
              )}
              <input
                type="color"
                value={accentColor}
                onChange={(e) => onAccentColorChange(e.target.value)}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                aria-label="Pick custom accent color"
              />
            </label>
          </div>
        </div>
      </div>
    </section>
  );
}
