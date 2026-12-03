import { CalendarDays, Check, MapPin } from 'lucide-react';
import { useState } from 'react';
import { KegiatanItem, KegiatanStatus } from '../types/scout';

interface KegiatanPageProps {
  kegiatanList: KegiatanItem[];
  onToggleJoin: (id: string) => void;
}

const STATUS_FILTERS: Array<'Semua' | KegiatanStatus> = ['Semua', 'Wajib', 'Terjadwal', 'Selesai'];

export function KegiatanPage({ kegiatanList, onToggleJoin }: KegiatanPageProps) {
  const [filterStatus, setFilterStatus] = useState<'Semua' | KegiatanStatus>('Semua');

  const filtered =
    filterStatus === 'Semua'
      ? kegiatanList
      : kegiatanList.filter((item) => item.status === filterStatus);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-merah dark:text-[#F28B82]">Kalender Gugus Depan</p>
          <h1 className="font-display text-2xl font-bold text-cokelat dark:text-[#F5EFE8]">Agenda Kegiatan Pramuka</h1>
          <p className="text-sm text-cokelat/80 dark:text-[#D7C4B8]">
            Informasi lengkap tanggal, lokasi, status pelaksanaan, dan konfirmasi kehadiran regu.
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((item) => {
          const isFinished = item.status === 'Selesai';
          return (
            <article
              key={item.id}
              className="bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-cokelat/75 dark:text-[#B8A39B] font-medium">{item.category}</span>
                  <span
                    className={`font-semibold ${
                      item.status === 'Wajib'
                        ? 'text-merah dark:text-[#F28B82]'
                        : item.status === 'Terjadwal'
                        ? 'text-hijau dark:text-[#81C784]'
                        : 'text-cokelat/60 dark:text-[#B8A39B]'
                    }`}
                  >
                    Status: {item.status}
                  </span>
                </div>

                <h2 className="font-display text-base sm:text-lg font-bold text-cokelat dark:text-[#F5EFE8]">
                  {item.title}
                </h2>

                <div className="space-y-1.5 text-sm text-cokelat/80 dark:text-[#D7C4B8]">
                  <p className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-cokelat/65 dark:text-[#B8A39B] shrink-0" aria-hidden="true" />
                    <span>
                      {item.date} · {item.time}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-cokelat/65 dark:text-[#B8A39B] shrink-0" aria-hidden="true" />
                    <span>{item.location}</span>
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-khaki/25 dark:border-[#3E2D26] flex items-center justify-between gap-3">
                <span className={`text-xs font-medium ${item.joined ? 'text-hijau dark:text-[#81C784]' : 'text-cokelat/70 dark:text-[#B8A39B]'}`}>
                  {item.joined ? 'Kehadiran tercatat' : 'Belum konfirmasi'}
                </span>

                <button
                  type="button"
                  disabled={isFinished}
                  onClick={() => onToggleJoin(item.id)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60 ${
                    item.joined
                      ? 'bg-hijau text-krem hover:bg-hijau/90'
                      : 'bg-krem dark:bg-[#1B1310] text-cokelat dark:text-[#F5EFE8] hover:bg-khaki/20 border border-khaki/35 dark:border-[#3E2D26]'
                  }`}
                >
                  {item.joined && <Check className="w-4 h-4" aria-hidden="true" />}
                  <span>
                    {isFinished
                      ? 'Kegiatan Selesai'
                      : item.joined
                      ? 'Terdaftar Hadir'
                      : 'Ikut Kegiatan'}
                  </span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
