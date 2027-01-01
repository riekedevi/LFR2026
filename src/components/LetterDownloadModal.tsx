import React from 'react';
import { ChevronLeft, ChevronRight, Download, Loader2, X } from 'lucide-react';
import {
  EXPORT_DIMENSIONS,
  downloadCanvasAsImage,
  ensureExportFontsLoaded,
  renderLetterSlideToCanvas,
  renderLetterSlidesToCanvases,
  type ExportFormat,
  type ExportResolution,
  type ExportableLetter,
} from '../lib/letterImageExport';

interface LetterDownloadModalProps {
  letter: ExportableLetter;
  brandName: string;
  onClose: () => void;
}

export function LetterDownloadModal({
  letter,
  brandName,
  onClose,
}: LetterDownloadModalProps) {
  const previewCanvasRef = React.useRef<HTMLCanvasElement>(null);
  const [format, setFormat] = React.useState<ExportFormat>('png');
  const [resolution, setResolution] = React.useState<ExportResolution>('2k');
  const [slideIndex, setSlideIndex] = React.useState(0);
  const [totalSlides, setTotalSlides] = React.useState(1);
  const [rendering, setRendering] = React.useState(true);
  const [downloading, setDownloading] = React.useState(false);
  const [statusMsg, setStatusMsg] = React.useState('');

  React.useEffect(() => {
    let active = true;
    setRendering(true);
    (async () => {
      await ensureExportFontsLoaded();
      if (!active || !previewCanvasRef.current) return;
      // Preview renders smoothly at 2K ratio (scaled via CSS to fit cleanly)
      const { totalSlides: total } = renderLetterSlideToCanvas(
        previewCanvasRef.current,
        letter,
        brandName,
        slideIndex,
        '2k'
      );
      if (!active) return;
      setTotalSlides(total);
      if (slideIndex >= total) {
        setSlideIndex(total - 1);
      }
      setRendering(false);
    })();
    return () => {
      active = false;
    };
  }, [letter, brandName, slideIndex]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleDownloadCurrent = async () => {
    setDownloading(true);
    setStatusMsg('');
    try {
      const canvases = await renderLetterSlidesToCanvases(letter, brandName, resolution);
      const target = canvases[Math.min(slideIndex, canvases.length - 1)];
      await downloadCanvasAsImage(
        target,
        format,
        resolution,
        letter.recipientName,
        Math.min(slideIndex, canvases.length - 1),
        canvases.length
      );
      setStatusMsg(
        `Berhasil diunduh: ${format.toUpperCase()} ${EXPORT_DIMENSIONS[resolution].label}`
      );
    } catch {
      setStatusMsg('Gagal membuat gambar. Coba ulangi beberapa saat lagi.');
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadAll = async () => {
    setDownloading(true);
    setStatusMsg('');
    try {
      const canvases = await renderLetterSlidesToCanvases(letter, brandName, resolution);
      for (let i = 0; i < canvases.length; i++) {
        await downloadCanvasAsImage(
          canvases[i],
          format,
          resolution,
          letter.recipientName,
          i,
          canvases.length
        );
        if (i < canvases.length - 1) {
          await new Promise((r) => window.setTimeout(r, 320));
        }
      }
      setStatusMsg(
        `Semua ${canvases.length} slide berhasil diunduh (${format.toUpperCase()} ${resolution.toUpperCase()})!`
      );
    } catch {
      setStatusMsg('Gagal mengunduh semua slide. Coba download satu per satu.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#4A0D25]/60 backdrop-blur-sm overflow-y-auto px-4 py-6 sm:py-10 flex items-start sm:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Download letter image"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl bg-[#FFFFFF] border border-[#FFADC9] rounded-[2px] shadow-[0_28px_70px_-20px_rgba(74,13,37,0.4)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-7 py-4 border-b border-[#FFADC9] bg-[#FFE8F1]/80">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#4A0D25] leading-tight">
              Download Surat 9:16
            </h2>
            <p className="text-xs text-[#AD3865] mt-0.5">
              Siap untuk Instagram Story, WhatsApp Status, atau wallpaper.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close download dialog"
            onClick={onClose}
            className="p-2 text-[#872249] hover:text-[#4A0D25] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_320px]">
          {/* Live 9:16 Preview Pane */}
          <div className="bg-[#FFE8F1] p-5 sm:p-7 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-[#FFADC9]">
            <div className="relative w-full max-w-[280px] sm:max-w-[310px] aspect-[9/16] rounded-[4px] overflow-hidden shadow-[0_18px_45px_-18px_rgba(245,27,110,0.45)] bg-[#F51B6E]">
              <canvas
                ref={previewCanvasRef}
                className="w-full h-full block object-contain"
              />
              {rendering ? (
                <div className="absolute inset-0 bg-[#FFE8F1]/75 flex flex-col items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 text-[#F51B6E] animate-spin" />
                  <span className="text-xs text-[#872249]">Menyiapkan preview...</span>
                </div>
              ) : null}
            </div>

            {totalSlides > 1 ? (
              <div className="mt-4 inline-flex items-center gap-3 bg-[#FFFFFF] border border-[#FF8FB8] rounded-sm px-3 py-1.5">
                <button
                  type="button"
                  aria-label="Previous slide"
                  disabled={slideIndex <= 0}
                  onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                  className="p-1 text-[#872249] hover:text-[#4A0D25] disabled:opacity-35"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-medium text-[#4A0D25] tabular-nums">
                  Slide {slideIndex + 1} / {totalSlides}
                </span>
                <button
                  type="button"
                  aria-label="Next slide"
                  disabled={slideIndex >= totalSlides - 1}
                  onClick={() => setSlideIndex((i) => Math.min(totalSlides - 1, i + 1))}
                  className="p-1 text-[#872249] hover:text-[#4A0D25] disabled:opacity-35"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <p className="mt-3 text-[11px] text-[#AD3865]">
                Rasio 9:16 · 1 halaman penuh
              </p>
            )}
          </div>

          {/* Export Settings Controls */}
          <div className="p-5 sm:p-7 flex flex-col justify-between gap-6">
            <div className="space-y-6">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-[#872249] mb-2.5">
                  Format File
                </p>
                <div className="grid grid-cols-2 gap-2 p-1 bg-[#FFC4DC] rounded-sm">
                  {(['png', 'jpg'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setFormat(fmt)}
                      className={`py-2 text-xs font-semibold uppercase tracking-wide rounded-[2px] transition-colors ${
                        format === fmt
                          ? 'bg-[#FFFFFF] text-[#4A0D25] shadow-sm'
                          : 'text-[#872249] hover:text-[#4A0D25]'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#AD3865] mt-1.5">
                  {format === 'png'
                    ? 'PNG: paling tajam untuk teks & arsip.'
                    : 'JPG: ukuran file lebih ringan untuk langsung share.'}
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-[#872249] mb-2.5">
                  Resolusi (9:16)
                </p>
                <div className="space-y-2">
                  {(['2k', '4k'] as const).map((res) => {
                    const active = resolution === res;
                    return (
                      <button
                        key={res}
                        type="button"
                        onClick={() => setResolution(res)}
                        className={`w-full px-4 py-3 text-left border rounded-[2px] transition-colors ${
                          active
                            ? 'border-[#F51B6E] bg-[#FFD4E5]/70'
                            : 'border-[#FFADC9] hover:border-[#FF70A6]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#4A0D25] uppercase">
                            {res}
                          </span>
                          <span className="text-[11px] text-[#872249] tabular-nums">
                            {EXPORT_DIMENSIONS[res].width} × {EXPORT_DIMENSIONS[res].height}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#AD3865] mt-0.5">
                          {res === '2k'
                            ? 'Tajam & pas untuk IG Story / WA Status'
                            : 'Ultra tajam untuk cetak & wallpaper HD'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {statusMsg ? (
                <p className="text-xs text-[#3D6B52] bg-[#EEF4F0] border border-[#CFE0D4] rounded-[2px] px-3 py-2">
                  {statusMsg}
                </p>
              ) : null}

              <button
                type="button"
                disabled={downloading || rendering}
                onClick={() => void handleDownloadCurrent()}
                className="w-full py-3 px-4 text-sm font-medium bg-[#F51B6E] text-white rounded-sm hover:bg-[#D1125C] transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
              >
                {downloading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                {totalSlides > 1
                  ? `Download Slide ${slideIndex + 1} (${format.toUpperCase()} ${resolution.toUpperCase()})`
                  : `Download ${format.toUpperCase()} ${resolution.toUpperCase()}`}
              </button>

              {totalSlides > 1 ? (
                <button
                  type="button"
                  disabled={downloading || rendering}
                  onClick={() => void handleDownloadAll()}
                  className="w-full py-2.5 px-4 text-xs font-medium border border-[#FF70A6] text-[#4A0D25] rounded-sm hover:border-[#F51B6E] hover:text-[#F51B6E] transition-colors disabled:opacity-60"
                >
                  Download Semua {totalSlides} Slide
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
