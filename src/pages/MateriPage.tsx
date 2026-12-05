import {
  ArrowDownUp,
  ArrowLeft,
  BookOpen,
  Calendar,
  Check,
  CheckSquare,
  Clock,
  Compass,
  Folder,
  FolderOpen,
  HeartPulse,
  Link2,
  Pencil,
  ShieldCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  DocumentPreviewViewer,
  getDocumentTypeVisual,
} from '../components/DocumentPreviewViewer';
import { RichContentViewer } from '../components/RichContentViewer';
import {
  MateriCategory,
  MateriFolder,
  MateriItem,
  MateriSourceType,
  MateriSubTab,
  SkuItem,
} from '../types/scout';
import { formatFileSize } from '../utils/fileStorage';
import { buildMateriDefaultHtml, stripHtmlToText } from '../utils/richContent';

type MateriSortBy = 'terbaru' | 'terlama' | 'kategori';

interface MateriPageProps {
  activeSubTab: MateriSubTab;
  onSelectSubTab: (sub: MateriSubTab) => void;
  materiList: MateriItem[];
  folders?: MateriFolder[];
  skuList: SkuItem[];
  selectedMateriId: string | null;
  onSelectMateri: (id: string | null) => void;
  onToggleMateriComplete: (id: string) => void;
  onToggleSku: (id: string) => void;
}

const BASE_CATEGORIES: Array<'Semua' | MateriCategory> = [
  'Semua',
  'Kepramukaan',
  'Pioneering & Sandi',
  'Kesehatan & Survival',
];

function getMateriIcon(item: MateriItem) {
  const source: MateriSourceType = item.sourceType || 'manual';
  if (source !== 'manual') {
    return getDocumentTypeVisual(source).icon;
  }
  const lower = item.category.toLowerCase();
  if (lower.includes('pioneer') || lower.includes('sandi')) return Link2;
  if (lower.includes('kesehatan') || lower.includes('survival')) return HeartPulse;
  if (lower.includes('navigasi') || lower.includes('kompas')) return Compass;
  if (lower.includes('adat') || lower.includes('tata')) return ShieldCheck;
  return BookOpen;
}

function getSourceMeta(item: MateriItem) {
  const source: MateriSourceType = item.sourceType || 'manual';
  if (source === 'manual') {
    return {
      source,
      shortLabel: 'Ditulis Pembina',
      detailLabel: 'Ditulis langsung oleh Pembina',
      icon: Pencil,
      badgeTone:
        'bg-cokelat/10 dark:bg-[#E8C597]/15 text-cokelat dark:text-[#E8C597]',
    };
  }
  const vis = getDocumentTypeVisual(source);
  return {
    source,
    shortLabel:
      source === 'word' ? 'Word' : source === 'excel' ? 'Excel' : 'PDF',
    detailLabel: `${vis.label}${
      item.fileMeta ? ` · ${formatFileSize(item.fileMeta.fileSize)}` : ''
    }`,
    icon: vis.icon,
    badgeTone: `${vis.bgTone} ${vis.iconColor}`,
  };
}

function formatMateriDate(iso?: string): string {
  if (!iso) return '';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  return new Date(ts).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function MateriPage({
  activeSubTab,
  onSelectSubTab,
  materiList,
  folders = [],
  skuList,
  selectedMateriId,
  onSelectMateri,
  onToggleMateriComplete,
  onToggleSku,
}: MateriPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [sortBy, setSortBy] = useState<MateriSortBy>('terbaru');
  const [openFolderId, setOpenFolderId] = useState<string | null>(null);

  // Hanya materi yang sudah diterbitkan yang ditampilkan ke anggota
  const publishedMateri = useMemo(
    () => materiList.filter((item) => item.isPublished !== false),
    [materiList]
  );

  const categories = useMemo(() => {
    const extra = publishedMateri
      .map((m) => m.category)
      .filter((c) => c && !BASE_CATEGORIES.includes(c as MateriCategory));
    return Array.from(new Set([...BASE_CATEGORIES, ...extra]));
  }, [publishedMateri]);

  const selectedMateri =
    activeSubTab === 'materi' && selectedMateriId
      ? publishedMateri.find((item) => item.id === selectedMateriId) || null
      : null;

  const filteredAndSorted = useMemo(() => {
    let base =
      selectedCategory === 'Semua'
        ? publishedMateri
        : publishedMateri.filter((item) => item.category === selectedCategory);

    if (openFolderId) {
      base = base.filter((item) => item.folderId === openFolderId);
    }

    const withOrder = base.map((item, idx) => ({
      item,
      idx,
      ts: Date.parse(item.updatedAt || item.createdAt || '') || 0,
    }));

    withOrder.sort((a, b) => {
      if (sortBy === 'kategori') {
        const catCmp = a.item.category.localeCompare(b.item.category, 'id');
        if (catCmp !== 0) return catCmp;
        return a.item.title.localeCompare(b.item.title, 'id');
      }
      if (sortBy === 'terlama') {
        if (a.ts !== b.ts) return a.ts - b.ts;
        return b.idx - a.idx;
      }
      // terbaru
      if (a.ts !== b.ts) return b.ts - a.ts;
      return a.idx - b.idx;
    });

    return withOrder.map((entry) => entry.item);
  }, [publishedMateri, selectedCategory, openFolderId, sortBy]);

  const materiCompletedCount = publishedMateri.filter((m) => m.completed).length;
  const skuAchievedCount = skuList.filter((s) => s.achieved).length;
  const skuTotalCount = skuList.length;
  const skuPercent =
    skuTotalCount > 0 ? Math.round((skuAchievedCount / skuTotalCount) * 100) : 0;

  // Halaman Detail Materi Khusus
  if (selectedMateri) {
    const sourceMeta = getSourceMeta(selectedMateri);
    const SourceIcon = sourceMeta.icon;
    const isUploadedDoc =
      selectedMateri.sourceType &&
      selectedMateri.sourceType !== 'manual' &&
      Boolean(selectedMateri.fileMeta);
    const fullHtml = buildMateriDefaultHtml(selectedMateri);
    const dateLabel = formatMateriDate(
      selectedMateri.updatedAt || selectedMateri.createdAt
    );

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectMateri(null)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-cokelat dark:text-[#F5EFE8] text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Kembali ke Daftar Materi</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleMateriComplete(selectedMateri.id)}
            aria-pressed={selectedMateri.completed}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              selectedMateri.completed
                ? 'bg-hijau text-krem hover:bg-hijau/90'
                : 'bg-cokelat text-krem dark:bg-[#E8C597] dark:text-[#241712] hover:opacity-95'
            }`}
          >
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {selectedMateri.completed ? 'Selesai Dipelajari' : 'Tandai Selesai'}
            </span>
          </button>
        </div>

        <article className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-5 sm:p-6 space-y-5">
          <header className="space-y-3 pb-4 border-b border-khaki/25 dark:border-[#3E2D26]">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold ${sourceMeta.badgeTone}`}
              >
                <SourceIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{sourceMeta.detailLabel}</span>
              </span>
              <span className="text-cokelat/40 dark:text-[#5D4339]">·</span>
              <span className="font-semibold text-hijau dark:text-[#81C784]">
                {selectedMateri.category}
              </span>
              <span className="text-cokelat/40 dark:text-[#5D4339]">·</span>
              <span className="inline-flex items-center gap-1 text-cokelat/75 dark:text-[#B8A39B] tabular-nums">
                <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{selectedMateri.duration}</span>
              </span>
              {dateLabel && (
                <>
                  <span className="text-cokelat/40 dark:text-[#5D4339]">·</span>
                  <span className="inline-flex items-center gap-1 text-cokelat/75 dark:text-[#B8A39B]">
                    <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{dateLabel}</span>
                  </span>
                </>
              )}
            </div>

            <h1 className="font-display text-xl sm:text-2xl font-bold text-cokelat dark:text-[#F5EFE8] leading-snug">
              {selectedMateri.title}
            </h1>
          </header>

          {isUploadedDoc && selectedMateri.fileMeta && selectedMateri.sourceType && selectedMateri.sourceType !== 'manual' ? (
            <DocumentPreviewViewer
              sourceType={selectedMateri.sourceType}
              fileMeta={selectedMateri.fileMeta}
              contentHtml={selectedMateri.contentHtml || fullHtml}
              showDownloadButton={true}
            />
          ) : (
            <RichContentViewer html={fullHtml} />
          )}
        </article>
      </div>
    );
  }

  const activeFolder = openFolderId
    ? folders.find((f) => f.id === openFolderId) || null
    : null;

  const activeFolderItems = activeFolder
    ? publishedMateri.filter((m) => m.folderId === activeFolder.id)
    : [];

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-medium text-hijau dark:text-[#81C784]">
              Pustaka & Kecakapan Pramuka
            </p>
            <h1 className="font-display text-2xl font-bold text-cokelat dark:text-[#F5EFE8]">
              {activeSubTab === 'materi'
                ? 'Materi Kepramukaan'
                : 'Checklist SKU Tahap 1'}
            </h1>
            <p className="text-sm text-cokelat/80 dark:text-[#D7C4B8]">
              {activeSubTab === 'materi'
                ? 'Ketuk folder atau ikon materi untuk membaca isi dan mengunduh dokumen asli.'
                : 'Tekan butir syarat kecakapan umum yang telah selesai diuji pembina.'}
            </p>
          </div>

          <div className="rounded-2xl bg-krem dark:bg-[#1B1310] border border-khaki/30 dark:border-[#3E2D26] px-4 py-2.5 text-left sm:text-right shrink-0">
            <p className="text-xs text-cokelat/70 dark:text-[#B8A39B]">
              {activeSubTab === 'materi' ? 'Progres Materi' : 'Capaian SKU'}
            </p>
            <p className="font-mono text-lg font-bold text-cokelat dark:text-[#F5EFE8] tabular-nums">
              {activeSubTab === 'materi'
                ? `${materiCompletedCount}/${publishedMateri.length} Selesai`
                : `${skuAchievedCount}/${skuTotalCount} (${skuPercent}%)`}
            </p>
          </div>
        </div>

        {/* Sub-tab switcher: Materi vs SKU terintegrasi */}
        <div
          role="tablist"
          aria-label="Bagian Materi dan SKU"
          className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/25 dark:border-[#3E2D26]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'materi'}
            onClick={() => onSelectSubTab('materi')}
            className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
              activeSubTab === 'materi'
                ? 'bg-cokelat text-krem dark:bg-[#E8C597] dark:text-[#241712]'
                : 'text-cokelat/75 dark:text-[#D7C4B8] hover:text-cokelat dark:hover:text-[#FAF8F5] hover:bg-white/75 dark:hover:bg-[#2A201C]'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Materi ({publishedMateri.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'sku'}
            onClick={() => {
              onSelectMateri(null);
              onSelectSubTab('sku');
            }}
            className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
              activeSubTab === 'sku'
                ? 'bg-hijau text-krem'
                : 'text-cokelat/75 dark:text-[#D7C4B8] hover:text-cokelat dark:hover:text-[#FAF8F5] hover:bg-white/75 dark:hover:bg-[#2A201C]'
            }`}
          >
            <CheckSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              SKU Tahap 1 ({skuAchievedCount}/{skuTotalCount})
            </span>
          </button>
        </div>

        {activeSubTab === 'materi' ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-krem dark:bg-[#1B1310] rounded-xl border border-khaki/25 dark:border-[#3E2D26]">
              {categories.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-cokelat text-krem dark:bg-[#E8C597] dark:text-[#241712]'
                        : 'text-cokelat/75 dark:text-[#D7C4B8] hover:text-cokelat dark:hover:text-[#FAF8F5] hover:bg-white/75 dark:hover:bg-[#2A201C]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label
                htmlFor="materi-sort-select"
                className="text-xs font-medium text-cokelat/70 dark:text-[#B8A39B] inline-flex items-center gap-1"
              >
                <ArrowDownUp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Urutkan:</span>
              </label>
              <select
                id="materi-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as MateriSortBy)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-xs font-semibold text-cokelat dark:text-[#F5EFE8]"
              >
                <option value="terbaru">Tanggal Terbaru</option>
                <option value="terlama">Tanggal Terlama</option>
                <option value="kategori">Kategori (A-Z)</option>
              </select>
            </div>
          </div>
        ) : (
          <div className="h-2.5 w-full rounded-full bg-khaki/25 dark:bg-[#3E2D26] overflow-hidden">
            <div
              className="h-full rounded-full bg-hijau transition-all duration-300"
              style={{ width: `${skuPercent}%` }}
            />
          </div>
        )}
      </section>

      {/* Folder Materi dengan Indikasi Jenis File & Pratinjau Kecil Saat Dibuka */}
      {activeSubTab === 'materi' && folders.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-cokelat dark:text-[#F5EFE8]">
              Folder Materi Pembina
            </h2>
            {openFolderId && (
              <button
                type="button"
                onClick={() => setOpenFolderId(null)}
                className="text-xs font-semibold text-cokelat dark:text-[#E8C597] underline"
              >
                Tampilkan Semua Folder
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {folders.map((folder) => {
              const itemsInFolder = publishedMateri.filter(
                (m) => m.folderId === folder.id
              );
              const isOpened = openFolderId === folder.id;
              const types = Array.from(
                new Set(itemsInFolder.map((m) => m.sourceType || 'manual'))
              );
              return (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => setOpenFolderId(isOpened ? null : folder.id)}
                  className={`text-left rounded-xl border p-3 transition-colors space-y-1.5 ${
                    isOpened
                      ? 'bg-[#FAF3E8] dark:bg-[#2D211B] border-cokelat dark:border-[#E8C597]'
                      : 'bg-krem dark:bg-[#1B1310] border-khaki/30 dark:border-[#3E2D26] hover:border-cokelat'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-display font-bold text-xs sm:text-sm text-cokelat dark:text-[#F5EFE8] min-w-0">
                      {isOpened ? (
                        <FolderOpen className="w-4 h-4 shrink-0 text-cokelat dark:text-[#E8C597]" />
                      ) : (
                        <Folder className="w-4 h-4 shrink-0 text-cokelat dark:text-[#E8C597]" />
                      )}
                      <span className="truncate">{folder.name}</span>
                    </span>
                    <span className="text-[11px] font-mono font-semibold text-hijau dark:text-[#81C784] shrink-0">
                      {itemsInFolder.length}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    {types.length === 0 ? (
                      <span className="text-[11px] text-cokelat/60 dark:text-[#B8A39B]">
                        Belum ada materi
                      </span>
                    ) : (
                      types.map((t) => {
                        const vis = getDocumentTypeVisual(t);
                        const TypeIcon = t === 'manual' ? Pencil : vis.icon;
                        return (
                          <span
                            key={t}
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold ${vis.bgTone} ${vis.iconColor}`}
                          >
                            <TypeIcon className="w-3 h-3" aria-hidden="true" />
                            <span>
                              {t === 'manual'
                                ? 'Manual'
                                : t === 'word'
                                ? 'Word'
                                : t === 'excel'
                                ? 'Excel'
                                : 'PDF'}
                            </span>
                          </span>
                        );
                      })
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {activeFolder && (
            <div className="rounded-xl bg-krem/75 dark:bg-[#1B1310] border border-cokelat/25 dark:border-[#3E2D26] p-3.5 space-y-2.5">
              <p className="text-xs font-bold text-cokelat dark:text-[#F5EFE8]">
                Pratinjau Isi Folder: {activeFolder.name}
              </p>
              {activeFolderItems.length === 0 ? (
                <p className="text-xs text-cokelat/65 dark:text-[#B8A39B]">
                  Belum ada materi terbit di folder ini.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeFolderItems.map((item) => {
                    const sm = getSourceMeta(item);
                    const SIcon = sm.icon;
                    const snippet =
                      stripHtmlToText(item.contentHtml || '') || item.summary;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectMateri(item.id)}
                        className="text-left rounded-xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] hover:border-cokelat p-3 space-y-1.5 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px]">
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-semibold ${sm.badgeTone}`}
                          >
                            <SIcon className="w-3 h-3" />
                            <span>{sm.shortLabel}</span>
                          </span>
                          <span className="text-cokelat/65 dark:text-[#B8A39B]">
                            Buka →
                          </span>
                        </div>
                        <p className="font-display font-bold text-xs text-cokelat dark:text-[#F5EFE8] line-clamp-1">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-cokelat/75 dark:text-[#D7C4B8] line-clamp-2">
                          {snippet}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {activeSubTab === 'materi' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {filteredAndSorted.map((item) => {
            const Icon = getMateriIcon(item);
            const sourceMeta = getSourceMeta(item);
            const SourceIcon = sourceMeta.icon;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMateri(item.id)}
                className="group relative min-h-[158px] p-4 rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] hover:border-cokelat dark:hover:border-[#E8C597] hover:bg-[#FAF6F0] dark:hover:bg-[#2B201C] transition-colors flex flex-col items-center justify-center text-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cokelat"
              >
                {item.completed && (
                  <span
                    title="Selesai dipelajari"
                    className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-hijau text-krem flex items-center justify-center"
                  >
                    <Check className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
                  </span>
                )}

                <span className="w-12 h-12 rounded-2xl bg-cokelat/10 dark:bg-[#E8C597]/12 text-cokelat dark:text-[#E8C597] group-hover:bg-cokelat group-hover:text-krem dark:group-hover:bg-[#E8C597] dark:group-hover:text-[#241712] flex items-center justify-center transition-colors shrink-0">
                  <Icon className="w-6 h-6" aria-hidden="true" />
                </span>

                <div className="space-y-1 min-w-0 w-full">
                  <h2 className="font-display font-bold text-xs sm:text-sm text-cokelat dark:text-[#F5EFE8] line-clamp-2 leading-snug">
                    {item.title}
                  </h2>
                  <p className="text-[11px] text-cokelat/65 dark:text-[#B8A39B] truncate">
                    {item.category}
                  </p>
                  <div className="pt-0.5 flex justify-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${sourceMeta.badgeTone}`}
                    >
                      <SourceIcon className="w-2.5 h-2.5" aria-hidden="true" />
                      <span>{sourceMeta.shortLabel}</span>
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] rounded-2xl divide-y divide-khaki/25 dark:divide-[#3E2D26] overflow-hidden">
          {skuList.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onToggleSku(item.id)}
              aria-pressed={item.achieved}
              className="w-full min-h-[64px] p-4 sm:p-5 text-left flex items-start gap-4 hover:bg-krem/70 dark:hover:bg-[#2C211D] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hijau"
            >
              <span
                className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                  item.achieved
                    ? 'bg-hijau border-hijau text-krem'
                    : 'bg-white dark:bg-[#1B1310] border-khaki/60 dark:border-[#4A372F] text-transparent'
                }`}
                aria-hidden="true"
              >
                <Check className="w-4 h-4 stroke-[2.5]" />
              </span>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-cokelat/75 dark:text-[#B8A39B]">
                  <span className="font-mono font-semibold tabular-nums">
                    Butir {item.number}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      item.achieved
                        ? 'font-semibold text-hijau dark:text-[#81C784]'
                        : 'text-cokelat/70 dark:text-[#B8A39B]'
                    }
                  >
                    {item.achieved ? 'Tercapai' : 'Belum Tercapai'}
                  </span>
                </div>
                <p className="font-display font-semibold text-base text-cokelat dark:text-[#F5EFE8]">
                  {item.title}
                </p>
                <p className="text-sm text-cokelat/80 dark:text-[#D7C4B8] leading-relaxed">
                  {item.requirement}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
