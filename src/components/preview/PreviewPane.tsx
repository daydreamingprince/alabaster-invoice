import { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Printer } from 'lucide-react';
import type { InvoiceDocument, LayoutPreset, PaperSize } from '../../types/invoice';
import { InvoiceSheet, PAPER_DIMENSIONS_PX } from './InvoiceSheet';

export interface PreviewPaneProps {
  invoice: InvoiceDocument;
  onUpdateInvoice: (patch: Partial<InvoiceDocument>) => void;
  onPrint: () => void;
}

type ZoomMode = 'fit' | 'actual';

export function PreviewPane({ invoice, onUpdateInvoice, onPrint }: PreviewPaneProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const sheetMeasureRef = useRef<HTMLDivElement>(null);

  const dims = PAPER_DIMENSIONS_PX[invoice.paperSize] ?? PAPER_DIMENSIONS_PX.a4;

  const [zoomMode, setZoomMode] = useState<ZoomMode>('fit');
  const [stageWidth, setStageWidth] = useState<number>(0);
  const [sheetHeight, setSheetHeight] = useState<number>(dims.height);

  useEffect(() => {
    setSheetHeight(dims.height);
  }, [dims.height]);

  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl || typeof ResizeObserver === 'undefined') return;

    const updateStageWidth = () => {
      setStageWidth(stageEl.clientWidth);
    };

    updateStageWidth();
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setStageWidth(entry.contentRect.width);
      }
    });
    observer.observe(stageEl);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const sheetEl = sheetMeasureRef.current;
    if (!sheetEl || typeof ResizeObserver === 'undefined') return;

    const updateHeight = () => {
      const measured = sheetEl.offsetHeight;
      if (measured > 0) {
        setSheetHeight(measured);
      }
    };

    updateHeight();
    const observer = new ResizeObserver(() => {
      updateHeight();
    });
    observer.observe(sheetEl);
    return () => observer.disconnect();
  }, [invoice.paperSize, invoice.layout]);

  const horizontalPadding = stageWidth > 640 ? 56 : 24;
  const availableWidth = Math.max(240, stageWidth - horizontalPadding);
  const fitScale =
    stageWidth > 0 ? Math.min(1, Math.max(0.32, availableWidth / dims.width)) : 0.75;
  const scale = zoomMode === 'fit' ? fitScale : 1;
  const zoomPercent = Math.round(scale * 100);

  const scaledWidth = Math.round(dims.width * scale);
  const scaledHeight = Math.round(Math.max(dims.height, sheetHeight) * scale);

  const handleLayoutChange = (layout: LayoutPreset) => {
    if (invoice.layout !== layout) {
      onUpdateInvoice({ layout });
    }
  };

  const handlePaperSizeChange = (paperSize: PaperSize) => {
    if (invoice.paperSize !== paperSize) {
      onUpdateInvoice({ paperSize });
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--builder-canvas)]">
      {/* Preview Toolbar */}
      <div className="no-print flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[var(--builder-border)] bg-[var(--builder-surface)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Layout Preset Toggle */}
          <div
            role="group"
            aria-label="Invoice layout"
            className="inline-flex items-center rounded-lg border border-[var(--builder-border)] bg-[var(--builder-canvas)] p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => handleLayoutChange('classic')}
              aria-pressed={invoice.layout === 'classic'}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                invoice.layout === 'classic'
                  ? 'bg-[var(--builder-elevated)] text-[var(--builder-ink)] shadow-xs'
                  : 'text-[var(--builder-muted)] hover:text-[var(--builder-ink)]'
              }`}
            >
              Classic
            </button>
            <button
              type="button"
              onClick={() => handleLayoutChange('modern')}
              aria-pressed={invoice.layout === 'modern'}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                invoice.layout === 'modern'
                  ? 'bg-[var(--builder-elevated)] text-[var(--builder-ink)] shadow-xs'
                  : 'text-[var(--builder-muted)] hover:text-[var(--builder-ink)]'
              }`}
            >
              Modern
            </button>
          </div>

          {/* Paper Size Toggle */}
          <div
            role="group"
            aria-label="Paper size"
            className="inline-flex items-center rounded-lg border border-[var(--builder-border)] bg-[var(--builder-canvas)] p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => handlePaperSizeChange('a4')}
              aria-pressed={invoice.paperSize === 'a4'}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                invoice.paperSize === 'a4'
                  ? 'bg-[var(--builder-elevated)] text-[var(--builder-ink)] shadow-xs'
                  : 'text-[var(--builder-muted)] hover:text-[var(--builder-ink)]'
              }`}
            >
              A4
            </button>
            <button
              type="button"
              onClick={() => handlePaperSizeChange('letter')}
              aria-pressed={invoice.paperSize === 'letter'}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                invoice.paperSize === 'letter'
                  ? 'bg-[var(--builder-elevated)] text-[var(--builder-ink)] shadow-xs'
                  : 'text-[var(--builder-muted)] hover:text-[var(--builder-ink)]'
              }`}
            >
              Letter
            </button>
          </div>

          {/* Zoom Controls */}
          <div
            role="group"
            aria-label="Preview zoom"
            className="inline-flex items-center rounded-lg border border-[var(--builder-border)] bg-[var(--builder-canvas)] p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => setZoomMode('fit')}
              aria-pressed={zoomMode === 'fit'}
              title="Fit sheet to preview width"
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition-colors cursor-pointer ${
                zoomMode === 'fit'
                  ? 'bg-[var(--builder-elevated)] text-[var(--builder-ink)] shadow-xs'
                  : 'text-[var(--builder-muted)] hover:text-[var(--builder-ink)]'
              }`}
            >
              <Minimize2 className="h-3 w-3" aria-hidden="true" />
              <span>Fit</span>
            </button>
            <button
              type="button"
              onClick={() => setZoomMode('actual')}
              aria-pressed={zoomMode === 'actual'}
              title="Actual size (100%)"
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition-colors cursor-pointer ${
                zoomMode === 'actual'
                  ? 'bg-[var(--builder-elevated)] text-[var(--builder-ink)] shadow-xs'
                  : 'text-[var(--builder-muted)] hover:text-[var(--builder-ink)]'
              }`}
            >
              <Maximize2 className="h-3 w-3" aria-hidden="true" />
              <span>100%</span>
            </button>
          </div>

          <span className="hidden font-mono text-[11px] tabular-nums text-[var(--builder-muted)] xl:inline">
            {zoomPercent}% · {dims.physical}
          </span>
        </div>

        {/* Primary Print / Save PDF Action */}
        <button
          type="button"
          onClick={onPrint}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--builder-ink)] px-3.5 py-1.5 text-xs font-medium text-[var(--builder-canvas)] transition-opacity hover:opacity-90 active:opacity-80 cursor-pointer"
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Print / Save PDF</span>
        </button>
      </div>

      {/* Live Scaled Paper Canvas */}
      <div
        ref={stageRef}
        className="preview-canvas-stage flex-1 overflow-auto px-3 py-6 sm:px-7 sm:py-8"
      >
        <div
          className="mx-auto transition-[width,height] duration-150 ease-out"
          style={{
            width: `${scaledWidth}px`,
            height: `${scaledHeight}px`,
          }}
        >
          <div
            ref={sheetMeasureRef}
            className="origin-top-left transition-transform duration-150 ease-out"
            style={{
              width: `${dims.width}px`,
              transform: `scale(${scale})`,
            }}
          >
            <InvoiceSheet
              invoice={invoice}
              className="invoice-paper-shadow ring-1 ring-black/[0.06]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
