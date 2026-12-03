import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ClipboardCheck,
  Clock,
  Compass,
  ExternalLink,
  Flame,
  HeartPulse,
  KeyRound,
  Megaphone,
  Newspaper,
  Radio,
} from 'lucide-react';
import { ComponentType, useMemo } from 'react';
import {
  getCurrentWeekDays,
  getLocalDateKey,
  isPembinaTingkatan,
  NATIONAL_SCOUT_NEWS_URL,
} from '../data/initialData';
import {
  DailyCheckinState,
  GudepProfile,
  InstitutionConfig,
  KegiatanItem,
  LabToolKey,
  SkuItem,
  TabKey,
  UserProfile,
} from '../types/scout';

interface BerandaPageProps {
  user: UserProfile;
  gudep: GudepProfile;
  institution: InstitutionConfig;
  isInstitutionMode: boolean;
  remainingSeconds: number | null;
  checkin: DailyCheckinState;
  skuList: SkuItem[];
  kegiatanList: KegiatanItem[];
  onNavigate: (tab: TabKey) => void;
  onOpenLabTool: (tool: LabToolKey) => void;
  onOpenSkuInMateri: () => void;
  onClaimDailyCheckin: () => void;
  onExitInstitution: () => void;
}

interface ToolboxShortcut {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  action: () => void;
}

function formatRemainingDuration(totalSeconds: number | null): string {
  if (totalSeconds === null || totalSeconds <= 0) return 'Berakhir sebentar lagi';
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return `${days}h ${remHours}j tersisa`;
  }
  if (hours > 0) {
    return `${hours}j ${String(minutes).padStart(2, '0')}m tersisa`;
  }
  return `${minutes}m ${String(seconds).padStart(2, '0')}d tersisa`;
}

export function BerandaPage({
  user,
  gudep,
  institution,
  isInstitutionMode,
  remainingSeconds,
  checkin,
  skuList,
  kegiatanList,
  onNavigate,
  onOpenLabTool,
  onOpenSkuInMateri,
  onClaimDailyCheckin,
  onExitInstitution,
}: BerandaPageProps) {
  const todayKey = getLocalDateKey();
  const hasCheckedInToday = checkin.lastCheckinDate === todayKey;
  const weekDays = useMemo(() => getCurrentWeekDays(), []);

  const skuAchieved = skuList.filter((s) => s.achieved).length;
  const skuTotal = skuList.length;
  const nextKegiatan = kegiatanList.find((k) => k.status !== 'Selesai');

  const isPembina = isPembinaTingkatan(user.tingkatan);
  const displayName =
    isPembina && user.usernameKakak ? user.usernameKakak : user.name;
  const activeNomorGudep = isInstitutionMode
    ? institution.nomorGudep
    : user.nomorGudep || gudep.nomorGudep;
  const activeSekolah = isInstitutionMode
    ? institution.namaGudep
    : user.asalSekolah || gudep.namaPangkalan;

  // Pesan selamat datang dinamis mengikuti peran, mode, check-in, dan agenda
  const dynamicGreetingLine = useMemo(() => {
    if (isInstitutionMode) {
      return `Anda berada di mode khusus ${institution.namaPramukaKhusus}. Ikuti arahan Pembina dan agenda Gugus Depan ${institution.nomorGudep}.`;
    }
    if (isPembina) {
      return nextKegiatan
        ? `Agenda terdekat "${nextKegiatan.title}" dijadwalkan pada ${nextKegiatan.date}.`
        : `Pantau capaian SKU peserta didik dan kelola jadwal latihan pangkalan ${activeSekolah}.`;
    }
    if (hasCheckedInToday) {
      return nextKegiatan
        ? `Check-in hari ini tuntas. Persiapkan diri untuk agenda "${nextKegiatan.title}".`
        : `Check-in hari ini tuntas. Progres SKU Anda saat ini ${skuAchieved} dari ${skuTotal} butir.`;
    }
    return nextKegiatan
      ? `Hari ini ada agenda "${nextKegiatan.title}". Jangan lupa klaim check-in latihan harian.`
      : `Lanjutkan latihan sandi, kompas, atau penuhi target SKU ${user.tahap}.`;
  }, [
    isInstitutionMode,
    institution.namaPramukaKhusus,
    institution.nomorGudep,
    isPembina,
    nextKegiatan,
    activeSekolah,
    hasCheckedInToday,
    skuAchieved,
    skuTotal,
    user.tahap,
  ]);

  const toolboxShortcuts: ToolboxShortcut[] = [
    {
      id: 'uji-morse',
      label: 'Uji Morse',
      icon: Radio,
      action: () => onOpenLabTool('morse'),
    },
    {
      id: 'tes-sandi',
      label: 'Tes Sandi',
      icon: KeyRound,
      action: () => onOpenLabTool('sandi'),
    },
    {
      id: 'tugas-p3k',
      label: 'Tugas P3K',
      icon: HeartPulse,
      action: () => onOpenLabTool('p3k'),
    },
    {
      id: 'kuis-sku',
      label: 'Kuis SKU',
      icon: ClipboardCheck,
      action: onOpenSkuInMateri,
    },
    {
      id: 'navigasi',
      label: 'Navigasi',
      icon: Compass,
      action: () => onOpenLabTool('kompas'),
    },
  ];

  return (
    <div className="space-y-4">
      {/* 1. Kartu Pengumuman Khusus Pembina (Hanya muncul pada Tampilan Khusus & belum kadaluarsa) */}
      {isInstitutionMode && (
        <section
          aria-labelledby="pembina-announcement-title"
          className="rounded-2xl bg-[#3B231B] dark:bg-[#2C1912] text-[#FAF8F5] border border-[#5E3B2E] p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#E8C597]">
              <Megaphone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{institution.pengumumanJudul || 'Pengumuman Khusus Pembina'}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#FAF8F5]/85 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-[#E8C597]" aria-hidden="true" />
                <span>{formatRemainingDuration(remainingSeconds)}</span>
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <h2
              id="pembina-announcement-title"
              className="font-display text-base sm:text-lg font-bold text-[#FAF8F5] leading-snug"
            >
              {institution.namaPramukaKhusus} · Gudep {institution.nomorGudep}
            </h2>
            <p className="text-sm text-[#FAF8F5]/90 leading-relaxed">
              {institution.pengumumanIsi}
            </p>
          </div>

          <div className="pt-2 border-t border-[#FAF8F5]/15 flex flex-wrap items-center justify-between gap-2 text-xs text-[#FAF8F5]/75">
            <span>Otomatis kembali ke tampilan umum setelah batas waktu</span>
            <button
              type="button"
              onClick={onExitInstitution}
              className="min-h-[36px] px-3 py-1 rounded-xl bg-[#FAF8F5]/12 hover:bg-[#FAF8F5]/20 text-[#FAF8F5] font-semibold transition-colors whitespace-nowrap"
            >
              Tutup Mode Khusus
            </button>
          </div>
        </section>
      )}

      {/* 2. Kartu Selamat Datang Dinamis */}
      <section
        aria-labelledby="welcome-card-title"
        className={`rounded-2xl border p-4 sm:p-5 space-y-4 transition-colors ${
          isInstitutionMode
            ? 'bg-white dark:bg-[#241B18] text-[#4E342E] dark:text-[#F5EFE8] border-[#A1887F]/35 dark:border-[#3E2D26]'
            : 'bg-gradient-to-br from-[#5D3F33] via-[#4E342E] to-[#3B231B] dark:from-[#36231C] dark:to-[#241712] text-[#FAF8F5] border-[#3E2723]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <p
              className={`text-xs font-medium ${
                isInstitutionMode
                  ? 'text-[#2E7D32] dark:text-[#81C784]'
                  : 'text-[#E8C597]'
              }`}
            >
              {user.tingkatan} · {isInstitutionMode ? 'Mode Khusus Aktif' : user.tahap} · Gudep{' '}
              {activeNomorGudep}
            </p>
            <h2
              id="welcome-card-title"
              className="font-display text-xl sm:text-2xl font-bold tracking-tight leading-snug"
            >
              Salam Pramuka, {displayName}
            </h2>
            <p
              className={`text-xs sm:text-sm leading-relaxed max-w-2xl ${
                isInstitutionMode
                  ? 'text-[#4E342E]/80 dark:text-[#D7C4B8]'
                  : 'text-[#FAF8F5]/85'
              }`}
            >
              {dynamicGreetingLine}
            </p>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0">
            <div
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold tabular-nums ${
                isInstitutionMode
                  ? 'bg-[#FAF8F5] dark:bg-[#1B1310] border border-[#A1887F]/30 text-[#4E342E] dark:text-[#F5EFE8]'
                  : 'bg-[#FAF8F5]/12 border border-[#FAF8F5]/20 text-[#FAF8F5]'
              }`}
            >
              <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{checkin.streak} Hari Streak</span>
            </div>
            <div
              className={`inline-flex items-center rounded-xl px-3 py-1.5 text-xs font-mono font-semibold tabular-nums ${
                isInstitutionMode
                  ? 'bg-[#2E7D32] text-[#FAF8F5]'
                  : 'bg-[#FAF8F5] text-[#4E342E]'
              }`}
            >
              {checkin.points} Poin
            </div>
          </div>
        </div>

        <div
          className={`pt-3 border-t flex flex-wrap items-center justify-between gap-2.5 ${
            isInstitutionMode
              ? 'border-[#A1887F]/25 dark:border-[#3E2D26]'
              : 'border-[#FAF8F5]/15'
          }`}
        >
          <span
            className={`text-xs truncate ${
              isInstitutionMode
                ? 'text-[#4E342E]/75 dark:text-[#B8A39B]'
                : 'text-[#FAF8F5]/80'
            }`}
          >
            {activeSekolah} · Progres SKU {skuAchieved}/{skuTotal}
          </span>

          <button
            type="button"
            onClick={() =>
              nextKegiatan ? onNavigate('kegiatan') : onOpenSkuInMateri()
            }
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              isInstitutionMode
                ? 'bg-[#4E342E] text-[#FAF8F5] hover:bg-[#3B231B]'
                : 'bg-[#FAF8F5]/15 hover:bg-[#FAF8F5]/25 text-[#FAF8F5] border border-[#FAF8F5]/20'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{nextKegiatan ? 'Lihat Agenda' : 'Lanjutkan SKU'}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* 3. Toolbox Fitur Utama */}
      <section
        aria-labelledby="toolbox-heading"
        className="rounded-2xl bg-white dark:bg-[#241B18] border border-[#A1887F]/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2
              id="toolbox-heading"
              className="font-display text-sm sm:text-base font-bold text-[#4E342E] dark:text-[#F5EFE8]"
            >
              Toolbox Kepramukaan
            </h2>
            <p className="text-xs text-[#4E342E]/70 dark:text-[#B8A39B]">
              Pintasan cepat latihan praktik & uji kecakapan
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenLabTool('kompas')}
            className="min-h-[40px] px-3 py-1.5 rounded-xl hover:bg-[#4E342E]/8 dark:hover:bg-[#FAF8F5]/10 text-xs font-semibold text-[#4E342E] dark:text-[#E8C597] flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
          >
            <span>Lihat Semua</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 sm:gap-2.5">
          {toolboxShortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                className="min-h-[76px] p-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#1B1310] border border-[#A1887F]/30 dark:border-[#3E2D26] hover:border-[#4E342E] dark:hover:border-[#D7B38C] hover:bg-[#F3ECE2] dark:hover:bg-[#2E221D] transition-colors flex flex-col items-center justify-center text-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E342E]"
              >
                <span className="w-8 h-8 rounded-lg bg-[#4E342E]/10 dark:bg-[#FAF8F5]/10 text-[#4E342E] dark:text-[#E8C597] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="font-display font-semibold text-xs text-[#4E342E] dark:text-[#F5EFE8] leading-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Logika Check-in Harian vs Berita Pramuka Nasional Terkini */}
      {!hasCheckedInToday ? (
        <section
          aria-labelledby="checkin-card-title"
          className="rounded-2xl bg-white dark:bg-[#241B18] border border-[#A1887F]/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2
                id="checkin-card-title"
                className="font-display text-sm sm:text-base font-bold text-[#4E342E] dark:text-[#F5EFE8]"
              >
                Check-in Harian
              </h2>
              <p className="text-xs text-[#4E342E]/70 dark:text-[#B8A39B]">
                Klaim poin latihan hari ini untuk menjaga runtutan aktif
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#4E342E] dark:text-[#E8C597] tabular-nums shrink-0">
              {checkin.streak} hari · {checkin.points} poin
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {weekDays.map((day) => {
              const isChecked = checkin.weeklyDates.includes(day.dateKey);
              return (
                <div
                  key={day.dateKey}
                  className={`rounded-xl py-2 px-1 flex flex-col items-center justify-center gap-1.5 border text-center ${
                    isChecked
                      ? 'bg-[#4E342E]/10 dark:bg-[#E8C597]/15 border-[#4E342E]/35 dark:border-[#E8C597]/40 text-[#4E342E] dark:text-[#FAF8F5]'
                      : day.isToday
                      ? 'bg-[#FAF8F5] dark:bg-[#1B1310] border-[#4E342E]/45 dark:border-[#A1887F] text-[#4E342E] dark:text-[#FAF8F5]'
                      : 'bg-[#FAF8F5]/60 dark:bg-[#1B1310]/60 border-[#A1887F]/20 dark:border-[#3E2D26] text-[#4E342E]/60 dark:text-[#B8A39B]'
                  }`}
                >
                  <span className="text-[11px] font-medium leading-none">{day.label}</span>
                  <span
                    className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-semibold ${
                      isChecked
                        ? 'bg-[#4E342E] text-[#FAF8F5] dark:bg-[#E8C597] dark:text-[#241712]'
                        : day.isToday
                        ? 'bg-white dark:bg-[#2A201C] border border-[#4E342E]/35 text-[#4E342E] dark:text-[#FAF8F5]'
                        : 'bg-white/70 dark:bg-[#261D19] text-[#4E342E]/40 dark:text-[#B8A39B]/60'
                    }`}
                  >
                    {isChecked ? (
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                    ) : (
                      '·'
                    )}
                  </span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onClaimDailyCheckin}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#4E342E] hover:bg-[#3B231B] dark:bg-[#C69257] dark:hover:bg-[#D4A267] dark:text-[#1F140F] text-[#FAF8F5] text-sm font-semibold transition-colors flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Klaim Check-in Harian (+10 Poin)</span>
          </button>
        </section>
      ) : (
        <a
          href={NATIONAL_SCOUT_NEWS_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Baca Berita Pramuka Nasional Terkini di Google"
          className="group block rounded-2xl bg-white dark:bg-[#241B18] border border-[#A1887F]/35 dark:border-[#3E2D26] hover:border-[#4E342E] dark:hover:border-[#E8C597] p-4 sm:p-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E342E]"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[#4E342E] text-[#FAF8F5] dark:bg-[#3B231B] flex items-center justify-center shrink-0">
                <Newspaper className="w-5 h-5" aria-hidden="true" />
              </div>

              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium text-[#2E7D32] dark:text-[#81C784] flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Check-in hari ini selesai · Wawasan Nasional</span>
                </p>
                <h2 className="font-display text-base sm:text-lg font-bold text-[#4E342E] dark:text-[#F5EFE8] group-hover:underline">
                  Berita Pramuka Nasional Terkini
                </h2>
                <p className="text-xs sm:text-sm text-[#4E342E]/75 dark:text-[#D7C4B8] leading-relaxed">
                  Telusuri kabar terbaru Kwartir Nasional, kegiatan kepanduan, dan informasi Pramuka Indonesia melalui Google.
                </p>
              </div>
            </div>

            <span className="min-h-[40px] min-w-[40px] rounded-xl bg-[#FAF8F5] dark:bg-[#1B1310] border border-[#A1887F]/30 dark:border-[#3E2D26] text-[#4E342E] dark:text-[#E8C597] flex items-center justify-center shrink-0">
              <ExternalLink className="w-4 h-4 hidden sm:block" aria-hidden="true" />
              <ArrowUpRight className="w-4 h-4 sm:hidden" aria-hidden="true" />
            </span>
          </div>
        </a>
      )}
    </div>
  );
}
