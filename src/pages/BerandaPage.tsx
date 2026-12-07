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

function ScoutScenicIllustration({ specialMode }: { specialMode: boolean }) {
  return (
    <svg
      viewBox="0 0 360 180"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none select-none absolute inset-y-0 right-0 h-full w-64 sm:w-80 opacity-35 sm:opacity-45"
    >
      <defs>
        <linearGradient id={specialMode ? 'sunSpecial' : 'sunDefault'} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={specialMode ? '#FDE047' : '#E8C597'} stopOpacity="0.9" />
          <stop offset="100%" stopColor={specialMode ? '#F59E0B' : '#A1887F'} stopOpacity="0.15" />
        </linearGradient>
      </defs>
      {/* Matahari / cahaya senja */}
      <circle
        cx="275"
        cy="56"
        r="34"
        fill={`url(#${specialMode ? 'sunSpecial' : 'sunDefault'})`}
      />
      {/* Pegunungan lapis belakang */}
      <path
        d="M40 180 L135 92 L205 140 L270 76 L360 150 L360 180 Z"
        fill={specialMode ? '#7F1D1D' : '#3B231B'}
        opacity="0.55"
      />
      {/* Bukit depan & perkemahan */}
      <path
        d="M90 180 Q185 112 295 142 L360 165 L360 180 Z"
        fill={specialMode ? '#450A0A' : '#261510'}
        opacity="0.7"
      />
      {/* Siluet Tenda Pramuka */}
      <path
        d="M210 156 L236 118 L262 156 Z"
        fill={specialMode ? '#FCD34D' : '#E8C597'}
        opacity="0.8"
      />
      <path
        d="M236 118 L244 156 L230 156 Z"
        fill={specialMode ? '#991B1B' : '#3B231B'}
        opacity="0.75"
      />
      {/* Pepohonan Cemara */}
      <path d="M300 156 L312 114 L324 156 Z" fill={specialMode ? '#450A0A' : '#261510'} />
      <path d="M322 160 L332 126 L342 160 Z" fill={specialMode ? '#450A0A' : '#261510'} />
      <path d="M174 162 L183 132 L192 162 Z" fill={specialMode ? '#450A0A' : '#261510'} />
    </svg>
  );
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
      {/* 0. Pita Atmosfer Gradien Oranye-Kuning-Merah (Khusus Mode Pembina) */}
      {isInstitutionMode && (
        <div
          aria-hidden="true"
          className="h-2 w-full rounded-full bg-gradient-to-r from-[#C62828] via-[#F97316] to-[#FACC15]"
        />
      )}

      {/* 1. Kartu Pengumuman / Tugas Khusus Pembina (Hanya muncul pada Pramuka Khusus & sebelum kadaluarsa) */}
      {isInstitutionMode && (remainingSeconds === null || remainingSeconds > 0) && (
        <section
          aria-labelledby="pembina-announcement-title"
          className="rounded-2xl bg-[#FFFDF8] dark:bg-[#2A1914] text-[#4E342E] dark:text-[#FAF8F5] border border-[#F59E0B]/45 dark:border-[#991B1B] p-4 sm:p-5 space-y-3 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#C62828] dark:text-[#FCA5A5]">
              <Megaphone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{institution.pengumumanJudul || 'Pengumuman Khusus Pembina'}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F59E0B] text-[#3B1A08] text-[11px] font-bold">
                Penting
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#7C2D12] dark:text-[#FDE68A] tabular-nums">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{formatRemainingDuration(remainingSeconds)}</span>
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <h2
              id="pembina-announcement-title"
              className="font-display text-base sm:text-lg font-bold text-[#4E342E] dark:text-[#FAF8F5] leading-snug"
            >
              {institution.namaPramukaKhusus} · Gudep {institution.nomorGudep}
            </h2>
            <p className="text-sm text-[#4E342E]/85 dark:text-[#EADAD0] leading-relaxed">
              {institution.pengumumanIsi}
            </p>
          </div>

          <div className="pt-2 border-t border-[#F59E0B]/25 dark:border-[#5E3B2E] flex flex-wrap items-center justify-between gap-2 text-xs text-[#7C2D12]/80 dark:text-[#E8C597]">
            <span>Otomatis kembali ke tampilan umum setelah batas waktu</span>
            <button
              type="button"
              onClick={onExitInstitution}
              className="min-h-[36px] px-3 py-1 rounded-xl bg-[#4E342E]/8 hover:bg-[#4E342E]/15 dark:bg-white/10 dark:hover:bg-white/15 text-[#4E342E] dark:text-[#FAF8F5] font-semibold transition-colors whitespace-nowrap"
            >
              Tutup Mode Khusus
            </button>
          </div>
        </section>
      )}

      {/* 2. Kartu Selamat Datang Dinamis */}
      <section
        aria-labelledby="welcome-card-title"
        className={`relative overflow-hidden rounded-2xl border p-4 sm:p-5 space-y-4 transition-colors ${
          isInstitutionMode
            ? 'bg-gradient-to-br from-[#9E1C1C] via-[#C62828] to-[#EA580C] dark:from-[#7A1414] dark:via-[#991B1B] dark:to-[#B45309] text-white border-[#8E1B1B]'
            : 'bg-gradient-to-br from-[#5D3F33] via-[#4E342E] to-[#3B231B] dark:from-[#36231C] dark:to-[#241712] text-[#FAF8F5] border-[#3E2723]'
        }`}
      >
        {/* Ilustrasi Pemandangan Alam Kepanduan */}
        <ScoutScenicIllustration specialMode={isInstitutionMode} />

        {/* Scrim halus di belakang teks agar kontras teks tetap optimal */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${
            isInstitutionMode
              ? 'bg-gradient-to-r from-[#7F1D1D]/70 via-[#991B1B]/35 to-transparent'
              : 'bg-gradient-to-r from-[#3B231B]/65 via-[#4E342E]/30 to-transparent'
          }`}
        />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {isInstitutionMode && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#B91C1C] border border-white/50 text-white text-[11px] font-bold shadow-xs">
                  <Check className="w-3 h-3 stroke-[3] text-white" aria-hidden="true" />
                  <span>Pembina</span>
                </span>
              )}
              <p
                className={`text-xs font-medium ${
                  isInstitutionMode ? 'text-[#FEF08A]' : 'text-[#E8C597]'
                }`}
              >
                {user.tingkatan} · {isInstitutionMode ? 'Mode Khusus Aktif' : user.tahap} · Gudep{' '}
                {activeNomorGudep}
              </p>
            </div>

            <h2
              id="welcome-card-title"
              className="font-display text-xl sm:text-2xl font-bold tracking-tight leading-snug text-white"
            >
              Salam Pramuka, {displayName}
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed max-w-2xl text-white/90">
              {dynamicGreetingLine}
            </p>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold tabular-nums bg-black/25 border border-white/25 text-white backdrop-blur-xs">
              <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{checkin.streak} Hari Streak</span>
            </div>
            <div
              className={`inline-flex items-center rounded-xl px-3 py-1.5 text-xs font-mono font-bold tabular-nums ${
                isInstitutionMode
                  ? 'bg-[#FACC15] text-[#3B1A08]'
                  : 'bg-[#FAF8F5] text-[#4E342E]'
              }`}
            >
              {checkin.points} Poin
            </div>
          </div>
        </div>

        <div className="relative z-10 pt-3 border-t border-white/20 flex flex-wrap items-center justify-between gap-2.5">
          <span className="text-xs truncate text-white/85">
            {activeSekolah} · Progres SKU {skuAchieved}/{skuTotal}
          </span>

          <button
            type="button"
            onClick={() =>
              nextKegiatan ? onNavigate('kegiatan') : onOpenSkuInMateri()
            }
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              isInstitutionMode
                ? 'bg-[#FBC02D] hover:bg-[#FDD835] text-[#3B1A08] shadow-sm'
                : 'bg-[#FAF8F5]/15 hover:bg-[#FAF8F5]/25 text-[#FAF8F5] border border-[#FAF8F5]/25'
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
        className={`rounded-2xl bg-white dark:bg-[#241B18] border p-4 sm:p-5 space-y-3 ${
          isInstitutionMode
            ? 'border-[#F59E0B]/35 dark:border-[#5E3B2E]'
            : 'border-[#A1887F]/30 dark:border-[#3E2D26]'
        }`}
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
            onClick={() => onNavigate('lab')}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
              isInstitutionMode
                ? 'hover:bg-[#EA580C]/10 text-[#C62828] dark:text-[#FBBF24]'
                : 'hover:bg-[#4E342E]/8 dark:hover:bg-[#FAF8F5]/10 text-[#4E342E] dark:text-[#E8C597]'
            }`}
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
                className={`min-h-[76px] p-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#1B1310] border transition-colors flex flex-col items-center justify-center text-center gap-2 focus-visible:outline-none focus-visible:ring-2 ${
                  isInstitutionMode
                    ? 'border-[#F59E0B]/30 dark:border-[#3E2D26] hover:border-[#EA580C] hover:bg-[#FFF7ED] dark:hover:bg-[#2E221D] focus-visible:ring-[#C62828]'
                    : 'border-[#A1887F]/30 dark:border-[#3E2D26] hover:border-[#4E342E] dark:hover:border-[#D7B38C] hover:bg-[#F3ECE2] dark:hover:bg-[#2E221D] focus-visible:ring-[#4E342E]'
                }`}
              >
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    isInstitutionMode
                      ? 'bg-[#EA580C]/12 text-[#C62828] dark:bg-[#F59E0B]/15 dark:text-[#FBBF24]'
                      : 'bg-[#4E342E]/10 dark:bg-[#FAF8F5]/10 text-[#4E342E] dark:text-[#E8C597]'
                  }`}
                >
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
          className={`rounded-2xl bg-white dark:bg-[#241B18] border p-4 sm:p-5 space-y-3.5 ${
            isInstitutionMode
              ? 'border-[#F59E0B]/35 dark:border-[#5E3B2E]'
              : 'border-[#A1887F]/30 dark:border-[#3E2D26]'
          }`}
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
            <span
              className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${
                isInstitutionMode
                  ? 'text-[#C62828] dark:text-[#FBBF24]'
                  : 'text-[#4E342E] dark:text-[#E8C597]'
              }`}
            >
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
                      ? isInstitutionMode
                        ? 'bg-[#EA580C]/10 dark:bg-[#F59E0B]/15 border-[#EA580C]/35 text-[#4E342E] dark:text-[#FAF8F5]'
                        : 'bg-[#4E342E]/10 dark:bg-[#E8C597]/15 border-[#4E342E]/35 dark:border-[#E8C597]/40 text-[#4E342E] dark:text-[#FAF8F5]'
                      : day.isToday
                      ? 'bg-[#FAF8F5] dark:bg-[#1B1310] border-[#4E342E]/45 dark:border-[#A1887F] text-[#4E342E] dark:text-[#FAF8F5]'
                      : 'bg-[#FAF8F5]/60 dark:bg-[#1B1310]/60 border-[#A1887F]/20 dark:border-[#3E2D26] text-[#4E342E]/60 dark:text-[#B8A39B]'
                  }`}
                >
                  <span className="text-[11px] font-medium leading-none">{day.label}</span>
                  <span
                    className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-semibold ${
                      isChecked
                        ? isInstitutionMode
                          ? 'bg-[#C62828] text-white dark:bg-[#F59E0B] dark:text-[#3B1A08]'
                          : 'bg-[#4E342E] text-[#FAF8F5] dark:bg-[#E8C597] dark:text-[#241712]'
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
            className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2 ${
              isInstitutionMode
                ? 'bg-[#FBC02D] hover:bg-[#FDD835] text-[#3B1A08] shadow-sm'
                : 'bg-[#4E342E] hover:bg-[#3B231B] dark:bg-[#C69257] dark:hover:bg-[#D4A267] dark:text-[#1F140F] text-[#FAF8F5]'
            }`}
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
          className={`group block rounded-2xl bg-white dark:bg-[#241B18] border p-4 sm:p-5 transition-colors focus-visible:outline-none focus-visible:ring-2 ${
            isInstitutionMode
              ? 'border-[#F59E0B]/40 dark:border-[#5E3B2E] hover:border-[#C62828] focus-visible:ring-[#C62828]'
              : 'border-[#A1887F]/35 dark:border-[#3E2D26] hover:border-[#4E342E] dark:hover:border-[#E8C597] focus-visible:ring-[#4E342E]'
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div
                className={`w-11 h-11 rounded-xl text-white flex items-center justify-center shrink-0 ${
                  isInstitutionMode
                    ? 'bg-gradient-to-br from-[#C62828] to-[#EA580C]'
                    : 'bg-[#4E342E] dark:bg-[#3B231B]'
                }`}
              >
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
