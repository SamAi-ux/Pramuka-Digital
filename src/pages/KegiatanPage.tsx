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
      <section className="rounded-2xl bg-white border border-khaki/30 p-4 sm:p-5 space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-merah">Kalender Gugus Depan</p>
          <h1 className="font-display text-2xl font-bold text-cokelat">Agenda Kegiatan Pramuka</h1>
          <p className="text-sm text-cokelat/80">
            Informasi lengkap tanggal, lokasi, status pelaksanaan, dan konfirmasi kehadiran regu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-krem rounded-xl border border-khaki/25">
          {STATUS_FILTERS.map((status) => {
            const active = filterStatus === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setFilterStatus(status)}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-cokelat text-krem'
                    : 'text-cokelat/75 hover:text-cokelat hover:bg-white/75'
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
              className="bg-white border border-khaki/30 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-cokelat/75 font-medium">{item.category}</span>
                  <span
                    className={`font-semibold ${
                      item.status === 'Wajib'
                        ? 'text-merah'
                        : item.status === 'Terjadwal'
                        ? 'text-hijau'
                        : 'text-cokelat/60'
                    }`}
                  >
                    Status: {item.status}
                  </span>
                </div>

                <h2 className="font-display text-base sm:text-lg font-bold text-cokelat">
                  {item.title}
                </h2>

                <div className="space-y-1.5 text-sm text-cokelat/80">
                  <p className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-cokelat/65 shrink-0" aria-hidden="true" />
                    <span>
                      {item.date} · {item.time}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-cokelat/65 shrink-0" aria-hidden="true" />
                    <span>{item.location}</span>
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-khaki/25 flex items-center justify-between gap-3">
                <span className={`text-xs font-medium ${item.joined ? 'text-hijau' : 'text-cokelat/70'}`}>
                  {item.joined ? 'Kehadiran tercatat' : 'Belum konfirmasi'}
                </span>

                <button
                  type="button"
                  disabled={isFinished}
                  onClick={() => onToggleJoin(item.id)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60 ${
                    item.joined
                      ? 'bg-hijau text-krem hover:bg-hijau/90'
                      : 'bg-krem text-cokelat hover:bg-khaki/20 border border-khaki/35'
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
