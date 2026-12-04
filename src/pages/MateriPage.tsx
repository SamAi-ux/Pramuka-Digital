import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckSquare,
  Clock,
  Compass,
  HeartPulse,
  Link2,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { RichContentViewer } from '../components/RichContentViewer';
import { MateriCategory, MateriItem, MateriSubTab, SkuItem } from '../types/scout';
import { buildMateriDefaultHtml } from '../utils/richContent';

interface MateriPageProps {
  activeSubTab: MateriSubTab;
  onSelectSubTab: (sub: MateriSubTab) => void;
  materiList: MateriItem[];
  skuList: SkuItem[];
  selectedMateriId: string | null;
  onSelectMateri: (id: string | null) => void;
  onToggleMateriComplete: (id: string) => void;
  onToggleSku: (id: string) => void;
}

const CATEGORIES: Array<'Semua' | MateriCategory> = [
  'Semua',
  'Kepramukaan',
  'Pioneering & Sandi',
  'Kesehatan & Survival',
];

function getMateriIcon(category: string) {
  const lower = category.toLowerCase();
  if (lower.includes('pioneer') || lower.includes('sandi')) return Link2;
  if (lower.includes('kesehatan') || lower.includes('survival')) return HeartPulse;
  if (lower.includes('navigasi') || lower.includes('kompas')) return Compass;
  if (lower.includes('adat') || lower.includes('tata')) return ShieldCheck;
  return BookOpen;
}

export function MateriPage({
  activeSubTab,
  onSelectSubTab,
  materiList,
  skuList,
  selectedMateriId,
  onSelectMateri,
  onToggleMateriComplete,
  onToggleSku,
}: MateriPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | MateriCategory>('Semua');

  const selectedMateri =
    activeSubTab === 'materi' && selectedMateriId
      ? materiList.find((item) => item.id === selectedMateriId) || null
      : null;

  const filtered =
    selectedCategory === 'Semua'
      ? materiList
      : materiList.filter((item) => item.category === selectedCategory);

  const materiCompletedCount = materiList.filter((m) => m.completed).length;
  const skuAchievedCount = skuList.filter((s) => s.achieved).length;
  const skuTotalCount = skuList.length;
  const skuPercent = skuTotalCount > 0 ? Math.round((skuAchievedCount / skuTotalCount) * 100) : 0;

  // Halaman Detail Materi Khusus
  if (selectedMateri) {
    const DetailIcon = getMateriIcon(selectedMateri.category);
    const fullHtml = buildMateriDefaultHtml(selectedMateri);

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
            <span>{selectedMateri.completed ? 'Selesai Dipelajari' : 'Tandai Selesai'}</span>
          </button>
        </div>

        <article className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-5 sm:p-6 space-y-5">
          <header className="space-y-3 pb-4 border-b border-khaki/25 dark:border-[#3E2D26]">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-hijau dark:text-[#81C784]">
                <DetailIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{selectedMateri.category}</span>
              </span>
              <span className="text-cokelat/40 dark:text-[#5D4339]">·</span>
              <span className="inline-flex items-center gap-1 text-cokelat/75 dark:text-[#B8A39B] tabular-nums">
                <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{selectedMateri.duration}</span>
              </span>
            </div>

            <h1 className="font-display text-xl sm:text-2xl font-bold text-cokelat dark:text-[#F5EFE8] leading-snug">
              {selectedMateri.title}
            </h1>
          </header>

          <RichContentViewer html={fullHtml} />
        </article>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-medium text-hijau dark:text-[#81C784]">
              Pustaka & Kecakapan Pramuka
            </p>
            <h1 className="font-display text-2xl font-bold text-cokelat dark:text-[#F5EFE8]">
              {activeSubTab === 'materi' ? 'Materi Kepramukaan' : 'Checklist SKU Tahap 1'}
            </h1>
            <p className="text-sm text-cokelat/80 dark:text-[#D7C4B8]">
              {activeSubTab === 'materi'
                ? 'Ketuk ikon materi untuk membuka halaman penjelasan lengkap.'
                : 'Tekan butir syarat kecakapan umum yang telah selesai diuji pembina.'}
            </p>
          </div>

          <div className="rounded-2xl bg-krem dark:bg-[#1B1310] border border-khaki/30 dark:border-[#3E2D26] px-4 py-2.5 text-left sm:text-right shrink-0">
            <p className="text-xs text-cokelat/70 dark:text-[#B8A39B]">
              {activeSubTab === 'materi' ? 'Progres Materi' : 'Capaian SKU'}
            </p>
            <p className="font-mono text-lg font-bold text-cokelat dark:text-[#F5EFE8] tabular-nums">
              {activeSubTab === 'materi'
                ? `${materiCompletedCount}/${materiList.length} Selesai`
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
            <span>Materi ({materiList.length})</span>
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
            <span>SKU Tahap 1 ({skuAchievedCount}/{skuTotalCount})</span>
          </button>
        </div>

        {activeSubTab === 'materi' ? (
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-krem dark:bg-[#1B1310] rounded-xl border border-khaki/25 dark:border-[#3E2D26]">
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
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
        ) : (
          <div className="h-2.5 w-full rounded-full bg-khaki/25 dark:bg-[#3E2D26] overflow-hidden">
            <div
              className="h-full rounded-full bg-hijau transition-all duration-300"
              style={{ width: `${skuPercent}%` }}
            />
          </div>
        )}
      </section>

      {activeSubTab === 'materi' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {filtered.map((item) => {
            const Icon = getMateriIcon(item.category);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMateri(item.id)}
                className="group relative min-h-[146px] p-4 rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] hover:border-cokelat dark:hover:border-[#E8C597] hover:bg-[#FAF6F0] dark:hover:bg-[#2B201C] transition-colors flex flex-col items-center justify-center text-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cokelat"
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
                  <span className="font-mono font-semibold tabular-nums">Butir {item.number}</span>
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
