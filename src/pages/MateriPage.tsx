import { BookOpen, Check, CheckSquare, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { MateriCategory, MateriItem, MateriSubTab, SkuItem } from '../types/scout';

interface MateriPageProps {
  activeSubTab: MateriSubTab;
  onSelectSubTab: (sub: MateriSubTab) => void;
  materiList: MateriItem[];
  skuList: SkuItem[];
  onToggleMateriComplete: (id: string) => void;
  onToggleSku: (id: string) => void;
}

const CATEGORIES: Array<'Semua' | MateriCategory> = [
  'Semua',
  'Kepramukaan',
  'Pioneering & Sandi',
  'Kesehatan & Survival',
];

export function MateriPage({
  activeSubTab,
  onSelectSubTab,
  materiList,
  skuList,
  onToggleMateriComplete,
  onToggleSku,
}: MateriPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | MateriCategory>('Semua');
  const [expandedId, setExpandedId] = useState<string>(materiList[0]?.id ?? '');

  const filtered =
    selectedCategory === 'Semua'
      ? materiList
      : materiList.filter((item) => item.category === selectedCategory);

  const materiCompletedCount = materiList.filter((m) => m.completed).length;
  const skuAchievedCount = skuList.filter((s) => s.achieved).length;
  const skuTotalCount = skuList.length;
  const skuPercent = skuTotalCount > 0 ? Math.round((skuAchievedCount / skuTotalCount) * 100) : 0;

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-white border border-khaki/30 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-medium text-hijau">Pustaka & Kecakapan Penggalang</p>
            <h1 className="font-display text-2xl font-bold text-cokelat">
              {activeSubTab === 'materi' ? 'Materi Kepramukaan' : 'Checklist SKU Tahap 1'}
            </h1>
            <p className="text-sm text-cokelat/80">
              {activeSubTab === 'materi'
                ? 'Pilih kategori dan tandai materi yang sudah selesai dipelajari.'
                : 'Tekan butir syarat kecakapan umum yang telah selesai diuji pembina.'}
            </p>
          </div>

          <div className="rounded-2xl bg-krem border border-khaki/30 px-4 py-2.5 text-left sm:text-right shrink-0">
            <p className="text-xs text-cokelat/70">
              {activeSubTab === 'materi' ? 'Progres Materi' : 'Capaian SKU'}
            </p>
            <p className="font-mono text-lg font-bold text-cokelat tabular-nums">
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
          className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-krem border border-khaki/25"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'materi'}
            onClick={() => onSelectSubTab('materi')}
            className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
              activeSubTab === 'materi'
                ? 'bg-cokelat text-krem'
                : 'text-cokelat/75 hover:text-cokelat hover:bg-white/75'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Materi ({materiList.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'sku'}
            onClick={() => onSelectSubTab('sku')}
            className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
              activeSubTab === 'sku'
                ? 'bg-hijau text-krem'
                : 'text-cokelat/75 hover:text-cokelat hover:bg-white/75'
            }`}
          >
            <CheckSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>SKU Tahap 1 ({skuAchievedCount}/{skuTotalCount})</span>
          </button>
        </div>

        {activeSubTab === 'materi' ? (
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-krem rounded-xl border border-khaki/25">
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-cokelat text-krem'
                      : 'text-cokelat/75 hover:text-cokelat hover:bg-white/75'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="h-2.5 w-full rounded-full bg-khaki/25 overflow-hidden">
            <div
              className="h-full rounded-full bg-hijau transition-all duration-300"
              style={{ width: `${skuPercent}%` }}
            />
          </div>
        )}
      </section>

      {activeSubTab === 'materi' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const isExpanded = expandedId === item.id;
            return (
              <article
                key={item.id}
                className="bg-white border border-khaki/30 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-cokelat/75">
                    <span className="flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-hijau shrink-0" aria-hidden="true" />
                      <span>{item.category}</span>
                    </span>
                    <span className="tabular-nums">{item.duration}</span>
                  </div>

                  <h2 className="font-display text-base sm:text-lg font-bold text-cokelat">
                    {item.title}
                  </h2>
                  <p className="text-sm text-cokelat/80 leading-relaxed">{item.summary}</p>

                  {isExpanded && (
                    <ul className="pt-3 mt-3 border-t border-khaki/25 space-y-2 text-sm text-cokelat/85 list-disc pl-4">
                      {item.points.map((point, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {point}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="pt-3 border-t border-khaki/25 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleMateriComplete(item.id)}
                    aria-pressed={item.completed}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                      item.completed
                        ? 'bg-hijau text-krem hover:bg-hijau/90'
                        : 'bg-krem text-cokelat border border-khaki/35 hover:bg-khaki/20'
                    }`}
                  >
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.completed ? 'Selesai Dipelajari' : 'Tandai Selesai'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? '' : item.id)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-krem hover:bg-khaki/20 text-cokelat text-xs font-semibold transition-colors flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>{isExpanded ? 'Tutup' : 'Ringkasan'}</span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-khaki/30 rounded-2xl divide-y divide-khaki/25 overflow-hidden">
          {skuList.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onToggleSku(item.id)}
              aria-pressed={item.achieved}
              className="w-full min-h-[64px] p-4 sm:p-5 text-left flex items-start gap-4 hover:bg-krem/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hijau"
            >
              <span
                className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                  item.achieved
                    ? 'bg-hijau border-hijau text-krem'
                    : 'bg-white border-khaki/60 text-transparent'
                }`}
                aria-hidden="true"
              >
                <Check className="w-4 h-4 stroke-[2.5]" />
              </span>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-cokelat/75">
                  <span className="font-mono font-semibold tabular-nums">Butir {item.number}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className={item.achieved ? 'font-semibold text-hijau' : 'text-cokelat/70'}>
                    {item.achieved ? 'Tercapai' : 'Belum Tercapai'}
                  </span>
                </div>
                <p className="font-display font-semibold text-base text-cokelat">{item.title}</p>
                <p className="text-sm text-cokelat/80 leading-relaxed">{item.requirement}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
