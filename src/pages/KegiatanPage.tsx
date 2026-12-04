import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clock,
  Compass,
  Flag,
  MapPin,
  Tent,
  Trees,
} from 'lucide-react';
import { useState } from 'react';
import { RichContentViewer } from '../components/RichContentViewer';
import { KegiatanItem, KegiatanStatus } from '../types/scout';
import { buildKegiatanDefaultHtml } from '../utils/richContent';

interface KegiatanPageProps {
  kegiatanList: KegiatanItem[];
  selectedKegiatanId: string | null;
  onSelectKegiatan: (id: string | null) => void;
  onToggleJoin: (id: string) => void;
}

const STATUS_FILTERS: Array<'Semua' | KegiatanStatus> = ['Semua', 'Wajib', 'Terjadwal', 'Selesai'];

function getKegiatanIcon(category: string) {
  const lower = category.toLowerCase();
  if (lower.includes('kemah') || lower.includes('persami')) return Tent;
  if (lower.includes('upacara')) return Flag;
  if (lower.includes('bakti') || lower.includes('sosial') || lower.includes('alam')) return Trees;
  if (lower.includes('teknis') || lower.includes('ujian')) return Compass;
  return CalendarDays;
}

export function KegiatanPage({
  kegiatanList,
  selectedKegiatanId,
  onSelectKegiatan,
  onToggleJoin,
}: KegiatanPageProps) {
  const [filterStatus, setFilterStatus] = useState<'Semua' | KegiatanStatus>('Semua');

  const selectedKegiatan = selectedKegiatanId
    ? kegiatanList.find((item) => item.id === selectedKegiatanId) || null
    : null;

  const filtered =
    filterStatus === 'Semua'
      ? kegiatanList
      : kegiatanList.filter((item) => item.status === filterStatus);

  // Halaman Detail Kegiatan Khusus
  if (selectedKegiatan) {
    const DetailIcon = getKegiatanIcon(selectedKegiatan.category);
    const isFinished = selectedKegiatan.status === 'Selesai';
    const fullHtml = buildKegiatanDefaultHtml(selectedKegiatan);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectKegiatan(null)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-cokelat dark:text-[#F5EFE8] text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Kembali ke Daftar Kegiatan</span>
          </button>

          <button
            type="button"
            disabled={isFinished}
            onClick={() => onToggleJoin(selectedKegiatan.id)}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60 ${
              selectedKegiatan.joined
                ? 'bg-hijau text-krem hover:bg-hijau/90'
                : 'bg-cokelat text-krem dark:bg-[#E8C597] dark:text-[#241712] hover:opacity-95'
            }`}
          >
            {selectedKegiatan.joined && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
            <span>
              {isFinished
                ? 'Kegiatan Selesai'
                : selectedKegiatan.joined
                ? 'Terdaftar Hadir'
                : 'Ikut Kegiatan'}
            </span>
          </button>
        </div>

        <article className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-5 sm:p-6 space-y-5">
          <header className="space-y-3 pb-4 border-b border-khaki/25 dark:border-[#3E2D26]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-cokelat/80 dark:text-[#E8C597]">
                <DetailIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{selectedKegiatan.category}</span>
              </span>

              <span
                className={`font-semibold ${
                  selectedKegiatan.status === 'Wajib'
                    ? 'text-merah dark:text-[#F28B82]'
                    : selectedKegiatan.status === 'Terjadwal'
                    ? 'text-hijau dark:text-[#81C784]'
                    : 'text-cokelat/60 dark:text-[#B8A39B]'
                }`}
              >
                Status: {selectedKegiatan.status}
              </span>
            </div>

            <h1 className="font-display text-xl sm:text-2xl font-bold text-cokelat dark:text-[#F5EFE8] leading-snug">
              {selectedKegiatan.title}
            </h1>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs sm:text-sm text-cokelat/85 dark:text-[#D7C4B8]">
              <p className="flex items-center gap-2 rounded-xl bg-krem dark:bg-[#1B1310] px-3 py-2 border border-khaki/25 dark:border-[#3E2D26]">
                <CalendarDays className="w-4 h-4 text-cokelat/70 dark:text-[#E8C597] shrink-0" aria-hidden="true" />
                <span>{selectedKegiatan.date}</span>
              </p>
              <p className="flex items-center gap-2 rounded-xl bg-krem dark:bg-[#1B1310] px-3 py-2 border border-khaki/25 dark:border-[#3E2D26]">
                <Clock className="w-4 h-4 text-cokelat/70 dark:text-[#E8C597] shrink-0" aria-hidden="true" />
                <span>{selectedKegiatan.time}</span>
              </p>
              <p className="flex items-center gap-2 rounded-xl bg-krem dark:bg-[#1B1310] px-3 py-2 border border-khaki/25 dark:border-[#3E2D26]">
                <MapPin className="w-4 h-4 text-cokelat/70 dark:text-[#E8C597] shrink-0" aria-hidden="true" />
                <span>{selectedKegiatan.location}</span>
              </p>
            </div>
          </header>

          <RichContentViewer html={fullHtml} />
        </article>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-merah dark:text-[#F28B82]">Kalender Gugus Depan</p>
          <h1 className="font-display text-2xl font-bold text-cokelat dark:text-[#F5EFE8]">
            Agenda Kegiatan Pramuka
          </h1>
          <p className="text-sm text-cokelat/80 dark:text-[#D7C4B8]">
            Ketuk ikon kegiatan untuk melihat rincian lengkap jadwal, lokasi, dan konfirmasi kehadiran.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-krem dark:bg-[#1B1310] rounded-xl border border-khaki/25 dark:border-[#3E2D26]">
          {STATUS_FILTERS.map((status) => {
            const active = filterStatus === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setFilterStatus(status)}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-cokelat text-krem dark:bg-[#E8C597] dark:text-[#241712]'
                    : 'text-cokelat/75 dark:text-[#D7C4B8] hover:text-cokelat dark:hover:text-[#FAF8F5] hover:bg-white/75 dark:hover:bg-[#2A201C]'
                }`}
              >
                {status}
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {filtered.map((item) => {
          const Icon = getKegiatanIcon(item.category);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectKegiatan(item.id)}
              className="group relative min-h-[146px] p-4 rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] hover:border-cokelat dark:hover:border-[#E8C597] hover:bg-[#FAF6F0] dark:hover:bg-[#2B201C] transition-colors flex flex-col items-center justify-center text-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cokelat"
            >
              {item.joined && (
                <span
                  title="Terdaftar Hadir"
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
                <p
                  className={`text-[11px] font-semibold truncate ${
                    item.status === 'Wajib'
                      ? 'text-merah dark:text-[#F28B82]'
                      : item.status === 'Terjadwal'
                      ? 'text-hijau dark:text-[#81C784]'
                      : 'text-cokelat/60 dark:text-[#B8A39B]'
                  }`}
                >
                  {item.status} · {item.date}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
