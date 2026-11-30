import {
  ArrowRight,
  CalendarDays,
  Check,
  ClipboardCheck,
  Compass,
  Flame,
  HeartPulse,
  KeyRound,
  Radio,
} from 'lucide-react';
import { ComponentType, useMemo, useState } from 'react';
import { getCurrentWeekDays, getLocalDateKey, isPembinaTingkatan } from '../data/initialData';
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
  checkin: DailyCheckinState;
  skuList: SkuItem[];
  kegiatanList: KegiatanItem[];
  onNavigate: (tab: TabKey) => void;
  onOpenLabTool: (tool: LabToolKey) => void;
  onOpenSkuInMateri: () => void;
  onClaimDailyCheckin: () => void;
}

interface ToolboxShortcut {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  action: () => void;
}

const BANNER_IMAGE_SRC = '/assets/aistudio/images_bebf05a4.jpg';

export function BerandaPage({
  user,
  gudep,
  institution,
  isInstitutionMode,
  checkin,
  skuList,
  kegiatanList,
  onNavigate,
  onOpenLabTool,
  onOpenSkuInMateri,
  onClaimDailyCheckin,
}: BerandaPageProps) {
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  const todayKey = getLocalDateKey();
  const hasCheckedInToday = checkin.lastCheckinDate === todayKey;
  const weekDays = useMemo(() => getCurrentWeekDays(), []);

  const skuAchieved = skuList.filter((s) => s.achieved).length;
  const skuTotal = skuList.length;
  const nextKegiatan = kegiatanList.find((k) => k.status !== 'Selesai');

  const isPembina = isPembinaTingkatan(user.tingkatan);
  const displayName = isPembina && user.usernameKakak ? user.usernameKakak : user.name;
  const activeNomorGudep = isInstitutionMode
    ? institution.nomorGudep
    : user.nomorGudep || gudep.nomorGudep;
  const activeSekolah = isInstitutionMode
    ? institution.namaPramukaKhusus
    : user.asalSekolah || gudep.namaPangkalan;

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
    <div className="space-y-3.5">
      {/* 1. Banner Sapaan Bergambar Fungsional */}
      <section
        aria-labelledby="welcome-card-title"
        className="relative overflow-hidden rounded-2xl bg-cokelat text-krem border border-khaki/30"
      >
        {!bannerImgFailed ? (
          <img
            src={BANNER_IMAGE_SRC}
            alt="Ilustrasi perkemahan Pramuka di tepi sungai dan pegunungan"
            referrerPolicy="no-referrer"
            onError={() => setBannerImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-cokelat via-[#3E2723] to-hijau/45"
          />
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-cokelat/95 via-cokelat/80 to-cokelat/45"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-cokelat/90 via-cokelat/25 to-transparent"
        />

        <div className="relative z-10 p-4 sm:p-5 flex flex-col justify-between gap-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <p className="text-[11px] font-semibold tracking-wide text-krem/90 uppercase">
                {user.tingkatan} · {isInstitutionMode ? 'Mode Pramuka Khusus' : user.tahap}
              </p>
              <h1
                id="welcome-card-title"
                className="font-display text-lg sm:text-xl font-bold tracking-tight text-krem truncate"
              >
                Salam Pramuka, {displayName}
              </h1>
              <p className="text-xs text-krem/85 truncate">
                {activeSekolah} · Gudep {activeNomorGudep}
              </p>
            </div>

            <div className="shrink-0 flex flex-col items-end gap-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-cokelat/80 border border-krem/25 px-2.5 py-1 text-xs font-semibold text-krem tabular-nums backdrop-blur-sm">
                <Flame className="w-3.5 h-3.5 text-krem" aria-hidden="true" />
                <span>{checkin.streak} Hari</span>
              </div>
              <div className="inline-flex items-center rounded-xl bg-hijau px-2.5 py-1 text-xs font-semibold text-krem tabular-nums">
                {checkin.points} Poin
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => (nextKegiatan ? onNavigate('kegiatan') : onOpenSkuInMateri())}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-cokelat/75 hover:bg-cokelat/90 border border-krem/20 backdrop-blur-sm text-left flex items-center justify-between gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-krem"
          >
            <div className="min-w-0 flex items-center gap-2 text-xs text-krem">
              <CalendarDays className="w-3.5 h-3.5 text-krem shrink-0" aria-hidden="true" />
              <span className="truncate">
                {nextKegiatan
                  ? `Agenda: ${nextKegiatan.title} (${nextKegiatan.date})`
                  : `Status SKU: ${skuAchieved}/${skuTotal} butir tercapai`}
              </span>
            </div>
            <span className="text-[11px] font-semibold text-krem/90 flex items-center gap-1 shrink-0 whitespace-nowrap">
              <span>{nextKegiatan ? 'Lihat' : 'SKU'}</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </span>
          </button>
        </div>
      </section>

      {/* 2. Bagian TOOLBOX */}
      <section
        aria-labelledby="toolbox-heading"
        className="rounded-2xl bg-white border border-khaki/30 p-3.5 sm:p-4 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="toolbox-heading" className="text-xs font-bold tracking-wide text-cokelat uppercase">
            TOOLBOX
          </h2>
          <button
            type="button"
            onClick={() => onOpenLabTool('kompas')}
            className="text-xs font-semibold text-hijau hover:underline flex items-center gap-1 whitespace-nowrap py-0.5"
          >
            <span>Lihat semua</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
          {toolboxShortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                className="min-h-[64px] p-2 rounded-xl bg-krem border border-khaki/30 hover:border-cokelat/45 hover:bg-khaki/15 transition-colors flex flex-col items-center justify-center text-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hijau"
              >
                <Icon className="w-4 h-4 text-cokelat shrink-0" aria-hidden="true" />
                <span className="font-display font-semibold text-[11px] sm:text-xs text-cokelat leading-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Kartu Check-in Harian */}
      <section
        aria-labelledby="checkin-card-title"
        className="rounded-2xl bg-white border border-khaki/30 p-3.5 sm:p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="checkin-card-title" className="font-display text-sm sm:text-base font-bold text-cokelat">
            Check-in Harian
          </h2>
          <span className="font-mono text-xs font-semibold text-cokelat/80 tabular-nums">
            Streak {checkin.streak} hari · {checkin.points} poin
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {weekDays.map((day) => {
            const isChecked = checkin.weeklyDates.includes(day.dateKey);
            return (
              <div
                key={day.dateKey}
                className={`rounded-xl py-1.5 px-1 flex flex-col items-center justify-center gap-1 border text-center ${
                  isChecked
                    ? 'bg-hijau/10 border-hijau/35 text-hijau'
                    : day.isToday
                    ? 'bg-krem border-cokelat/40 text-cokelat'
                    : 'bg-krem/60 border-khaki/25 text-cokelat/65'
                }`}
              >
                <span className="text-[10px] font-medium leading-none">{day.label}</span>
                <span
                  className={`w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-semibold ${
                    isChecked
                      ? 'bg-hijau text-krem'
                      : day.isToday
                      ? 'bg-white border border-cokelat/30 text-cokelat'
                      : 'bg-white/70 text-cokelat/45'
                  }`}
                >
                  {isChecked ? <Check className="w-3 h-3 stroke-[2.5]" aria-hidden="true" /> : '·'}
                </span>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClaimDailyCheckin}
          disabled={hasCheckedInToday}
          className={`w-full min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${
            hasCheckedInToday
              ? 'bg-hijau/15 text-hijau border border-hijau/30 cursor-default'
              : 'bg-hijau text-krem hover:bg-hijau/90'
          }`}
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {hasCheckedInToday
              ? 'Sudah Check-in Hari Ini (+10 Poin Diklaim)'
              : 'Klaim Check-in Harian (+10 Poin)'}
          </span>
        </button>
      </section>
    </div>
  );
}
