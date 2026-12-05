import {
  Download,
  FileSpreadsheet,
  FileText,
  FileType,
  Loader2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { MateriFileMeta, MateriSourceType } from '../types/scout';
import {
  dataUrlToUint8Array,
  formatFileSize,
  loadStoredFile,
  triggerFileDownload,
} from '../utils/fileStorage';
import { RichContentViewer } from './RichContentViewer';

interface DocumentPreviewViewerProps {
  sourceType: Exclude<MateriSourceType, 'manual'>;
  fileMeta: MateriFileMeta;
  contentHtml: string;
  inlineDataUrl?: string;
  showDownloadButton?: boolean;
  compact?: boolean;
}

export function getDocumentTypeVisual(sourceType: MateriSourceType) {
  if (sourceType === 'word') {
    return {
      label: 'Dokumen Word',
      icon: FileText,
      iconColor: 'text-[#1565C0] dark:text-[#64B5F6]',
      bgTone: 'bg-[#1565C0]/10 dark:bg-[#1565C0]/20',
    };
  }
  if (sourceType === 'excel') {
    return {
      label: 'Dokumen Excel',
      icon: FileSpreadsheet,
      iconColor: 'text-[#2E7D32] dark:text-[#81C784]',
      bgTone: 'bg-[#2E7D32]/10 dark:bg-[#2E7D32]/20',
    };
  }
  if (sourceType === 'pdf') {
    return {
      label: 'Dokumen PDF',
      icon: FileType,
      iconColor: 'text-[#C62828] dark:text-[#F28B82]',
      bgTone: 'bg-[#C62828]/10 dark:bg-[#C62828]/20',
    };
  }
  return {
    label: 'Ditulis langsung oleh Pembina',
    icon: FileText,
    iconColor: 'text-cokelat dark:text-[#E8C597]',
    bgTone: 'bg-cokelat/10 dark:bg-[#E8C597]/15',
  };
}

function PdfCanvasViewer({
  dataUrl,
  compact = false,
}: {
  dataUrl: string;
  compact?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [pageCount, setPageCount] = useState(0);
  const [scale, setScale] = useState(compact ? 0.75 : 1.15);

  useEffect(() => {
    let cancelled = false;
    const renderPages = async () => {
      if (!dataUrl || !containerRef.current) return;
      setLoading(true);
      setErrorMsg('');

      try {
        const pdfjs = await import('pdfjs-dist');
        const workerUrl = (
          await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
        ).default;
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

        const bytes = dataUrlToUint8Array(dataUrl);
        const doc = await pdfjs.getDocument({ data: bytes }).promise;
        if (cancelled || !containerRef.current) return;

        setPageCount(doc.numPages);
        const container = containerRef.current;
        container.innerHTML = '';

        const maxPagesToRender = compact ? Math.min(2, doc.numPages) : doc.numPages;
        for (let pageNum = 1; pageNum <= maxPagesToRender; pageNum++) {
          const page = await doc.getPage(pageNum);
          if (cancelled) return;
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.className =
            'w-full h-auto rounded-lg border border-khaki/30 dark:border-[#3E2D26] bg-white shadow-sm';

          const ctx = canvas.getContext('2d');
          if (ctx) {
            await page.render({ canvasContext: ctx, viewport, canvas }).promise;
          }

          const pageWrap = document.createElement('div');
          pageWrap.className = 'space-y-1.5';
          const pageCaption = document.createElement('p');
          pageCaption.className =
            'text-[11px] font-mono text-cokelat/65 dark:text-[#B8A39B] text-right';
          pageCaption.textContent = `Halaman ${pageNum} / ${doc.numPages}`;
          pageWrap.appendChild(canvas);
          pageWrap.appendChild(pageCaption);
          container.appendChild(pageWrap);
        }
      } catch {
        if (!cancelled) {
          setErrorMsg(
            'Halaman PDF belum dapat dirender di pratinjau. Anda tetap bisa mengunduh file aslinya.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    renderPages();
    return () => {
      cancelled = true;
    };
  }, [dataUrl, scale, compact]);

  return (
    <div className="space-y-3">
      {!compact && pageCount > 0 && (
        <div className="flex items-center justify-between gap-2 text-xs text-cokelat/75 dark:text-[#B8A39B]">
          <span className="font-mono">{pageCount} halaman dokumen</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setScale((s) => Math.max(0.7, Number((s - 0.15).toFixed(2))))}
              aria-label="Perkecil tampilan PDF"
              className="min-h-[34px] min-w-[34px] rounded-lg bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] flex items-center justify-center"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono w-12 text-center">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setScale((s) => Math.min(2, Number((s + 0.15).toFixed(2))))}
              aria-label="Perbesar tampilan PDF"
              className="min-h-[34px] min-w-[34px] rounded-lg bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] flex items-center justify-center"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {loading && (
        <div className="py-8 flex items-center justify-center gap-2 text-xs text-cokelat/70 dark:text-[#B8A39B]">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Memuat halaman PDF...</span>
        </div>
      )}

      {errorMsg && (
        <p className="text-xs text-merah dark:text-[#F28B82]">{errorMsg}</p>
      )}

      <div ref={containerRef} className="space-y-4" />
    </div>
  );
}

export function DocumentPreviewViewer({
  sourceType,
  fileMeta,
  contentHtml,
  inlineDataUrl,
  showDownloadButton = true,
  compact = false,
}: DocumentPreviewViewerProps) {
  const [resolvedDataUrl, setResolvedDataUrl] = useState<string>(inlineDataUrl || '');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    if (inlineDataUrl) {
      setResolvedDataUrl(inlineDataUrl);
      return;
    }
    if (fileMeta.storageKey) {
      loadStoredFile(fileMeta.storageKey).then((rec) => {
        if (active && rec?.dataUrl) {
          setResolvedDataUrl(rec.dataUrl);
        }
      });
    }
    return () => {
      active = false;
    };
  }, [inlineDataUrl, fileMeta.storageKey]);

  const visual = getDocumentTypeVisual(sourceType);
  const TypeIcon = visual.icon;

  const handleDownloadOriginal = async () => {
    setDownloading(true);
    try {
      let urlToDownload = resolvedDataUrl;
      if (!urlToDownload && fileMeta.storageKey) {
        const rec = await loadStoredFile(fileMeta.storageKey);
        if (rec?.dataUrl) urlToDownload = rec.dataUrl;
      }
      if (urlToDownload) {
        triggerFileDownload(urlToDownload, fileMeta.fileName);
      }
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Info File di Atas Pratinjau: Nama File + Ikon Jenis + Ukuran File */}
      <div className="rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`w-10 h-10 rounded-xl ${visual.bgTone} ${visual.iconColor} flex items-center justify-center shrink-0`}
          >
            <TypeIcon className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-display font-bold text-xs sm:text-sm text-cokelat dark:text-[#F5EFE8] truncate">
              {fileMeta.fileName}
            </p>
            <p className="text-[11px] text-cokelat/75 dark:text-[#B8A39B]">
              {visual.label} (.{fileMeta.fileExt}) · {formatFileSize(fileMeta.fileSize)}
              {fileMeta.pageCount ? ` · ${fileMeta.pageCount} halaman` : ''}
              {fileMeta.sheetNames?.length
                ? ` · ${fileMeta.sheetNames.length} sheet`
                : ''}
            </p>
          </div>
        </div>

        {showDownloadButton && (
          <button
            type="button"
            disabled={!resolvedDataUrl || downloading}
            onClick={handleDownloadOriginal}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-cokelat hover:bg-[#3B231B] dark:bg-[#E8C597] dark:text-[#241712] text-krem disabled:opacity-50 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{downloading ? 'Mengunduh...' : 'Unduh File Asli'}</span>
          </button>
        )}
      </div>

      {/* Area Pratinjau Dokumen Langsung */}
      <div
        className={`rounded-2xl bg-white dark:bg-[#1F1714] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-5 ${
          compact ? 'max-h-72 overflow-y-auto' : ''
        }`}
      >
        {sourceType === 'pdf' && resolvedDataUrl ? (
          <PdfCanvasViewer dataUrl={resolvedDataUrl} compact={compact} />
        ) : (
          <div className="overflow-x-auto [&_table]:w-full [&_table]:text-xs [&_table]:border-collapse [&_th]:bg-krem [&_th]:dark:bg-[#2B201C] [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-semibold [&_th]:border [&_th]:border-khaki/30 [&_th]:dark:border-[#3E2D26] [&_td]:px-3 [&_td]:py-2 [&_td]:border [&_td]:border-khaki/25 [&_td]:dark:border-[#3E2D26]">
            <RichContentViewer html={contentHtml} />
          </div>
        )}
      </div>
    </div>
  );
}
