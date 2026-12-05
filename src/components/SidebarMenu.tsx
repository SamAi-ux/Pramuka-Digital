import {
  ArrowLeft,
  Award,
  Bell,
  BookOpenCheck,
  Check,
  ChevronRight,
  HelpCircle,
  KeyRound,
  LogOut,
  Moon,
  Settings,
  SlidersHorizontal,
  Sun,
  UserCog,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import {
  AppSettings,
  DailyCheckinState,
  InstitutionConfig,
  LabTaskItem,
  MateriItem,
  NotificationItem,
  SkuItem,
  UserProfile,
} from '../types/scout';

interface SidebarMenuProps {
  isOpen: boolean;
  user: UserProfile;
  institution: InstitutionConfig;
  isInstitutionMode: boolean;
  checkin: DailyCheckinState;
  materiList: MateriItem[];
  skuList: SkuItem[];
  labTasks: LabTaskItem[];
  settings: AppSettings;
  notifications: NotificationItem[];
  onClose: () => void;
  onOpenAccountSettings: () => void;
  onActivateInstitution: (pin: string) => { ok: boolean; message?: string };
  onExitInstitution: () => void;
  onUpdateSettings: (updated: AppSettings) => void;
  onMarkNotificationsRead: () => void;
  onLogout: () => void;
}

type SidebarPanel =
  | 'menu'
  | 'notifications'
  | 'achievements'
  | 'code'
  | 'help'
  | 'settings';

export function SidebarMenu({
  isOpen,
  user,
  institution,
  isInstitutionMode,
  checkin,
  materiList,
  skuList,
  labTasks,
  settings,
  notifications,
  onClose,
  onOpenAccountSettings,
  onActivateInstitution,
  onExitInstitution,
  onUpdateSettings,
  onMarkNotificationsRead,
  onLogout,
}: SidebarMenuProps) {
  const [panel, setPanel] = useState<SidebarPanel>('menu');
  const [codeInput, setCodeInput] = useState('');
  const [codeFeedback, setCodeFeedback] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setPanel('menu');
      setCodeFeedback(null);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const unreadCount = notifications.filter((n) => !n.read).length;
  const materiDone = materiList.filter((m) => m.completed).length;
  const skuDone = skuList.filter((s) => s.achieved).length;
  const labDone = labTasks.filter((t) => t.completed).length;

  const handleSubmitCode = (e: FormEvent) => {
    e.preventDefault();
    const res = onActivateInstitution(codeInput.trim());
    if (!res.ok) {
      setCodeFeedback({
        type: 'error',
        text: res.message || 'Kode khusus Pembina tidak valid.',
      });
      return;
    }
    setCodeInput('');
    setCodeFeedback({
      type: 'success',
      text: 'Kode valid. Tampilan Khusus Pembina aktif.',
    });
    window.setTimeout(() => {
      onClose();
    }, 550);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-label="Menu navigasi Pramuka Digital"
    >
      {/* Overlay */}
      <button
        type="button"
        aria-label="Tutup menu"
        onClick={onClose}
        className="fixed inset-0 bg-[#1B110D]/55 backdrop-blur-[2px]"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 w-[86vw] max-w-sm h-full bg-[#FAF8F5] dark:bg-[#1E1613] text-[#4E342E] dark:text-[#F5EFE8] border-r border-[#A1887F]/35 dark:border-[#3E2D26] flex flex-col">
        {/* Header Sidebar */}
        <div
          className={`px-4 py-4 flex items-center justify-between gap-3 border-b ${
            isInstitutionMode
              ? 'bg-gradient-to-r from-[#C62828] via-[#E65100] to-[#F59E0B] text-white border-[#9E1C1C]'
              : 'bg-[#4E342E] dark:bg-[#271B17] text-[#FAF8F5] border-[#3A241E]'
          }`}
        >
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-white/80">
              {user.tingkatan} · {user.usernameKakak}
            </p>
            <p className="font-display font-bold text-base truncate">{user.name}</p>
            <p className="text-xs text-white/85 truncate">
              {isInstitutionMode ? institution.namaPramukaKhusus : 'Tampilan Umum (Default)'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu sidebar"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#FAF8F5]/10 hover:bg-[#FAF8F5]/20 text-[#FAF8F5] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-header kembali saat di sub-panel */}
        {panel !== 'menu' && (
          <div className="px-4 py-2.5 border-b border-[#A1887F]/25 dark:border-[#3E2D26] flex items-center justify-between gap-2 bg-white/70 dark:bg-[#241B18]">
            <button
              type="button"
              onClick={() => setPanel('menu')}
              className="min-h-[40px] px-2.5 py-1.5 rounded-xl hover:bg-[#4E342E]/10 dark:hover:bg-[#FAF8F5]/10 text-xs font-semibold flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Kembali ke Menu</span>
            </button>
          </div>
        )}

        {/* Isi Sidebar */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {panel === 'menu' && (
            <nav aria-label="Daftar menu sidebar" className="space-y-1.5">
              {/* 1. Pengaturan Akun */}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAccountSettings();
                }}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#261D19] border border-[#A1887F]/25 dark:border-[#3E2D26] hover:border-[#4E342E]/45 text-left flex items-center justify-between gap-3 transition-colors"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <UserCog className="w-4 h-4 text-[#4E342E] dark:text-[#D7C4B8] shrink-0" />
                  <span className="text-sm font-medium truncate">Pengaturan Akun</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#A1887F] shrink-0" />
              </button>

              {/* 2. Notifikasi */}
              <button
                type="button"
                onClick={() => {
                  setPanel('notifications');
                  onMarkNotificationsRead();
                }}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#261D19] border border-[#A1887F]/25 dark:border-[#3E2D26] hover:border-[#4E342E]/45 text-left flex items-center justify-between gap-3 transition-colors"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Bell className="w-4 h-4 text-[#4E342E] dark:text-[#D7C4B8] shrink-0" />
                  <span className="text-sm font-medium truncate">Notifikasi</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  {settings.notificationsEnabled && unreadCount > 0 && (
                    <span className="text-xs font-semibold text-[#C62828] dark:text-[#F28B82] tabular-nums">
                      {unreadCount} baru
                    </span>
                  )}
                  <ChevronRight className="w-4 h-4 text-[#A1887F]" />
                </span>
              </button>

              {/* 3. Riwayat Poin & Pencapaian */}
              <button
                type="button"
                onClick={() => setPanel('achievements')}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#261D19] border border-[#A1887F]/25 dark:border-[#3E2D26] hover:border-[#4E342E]/45 text-left flex items-center justify-between gap-3 transition-colors"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Award className="w-4 h-4 text-[#4E342E] dark:text-[#D7C4B8] shrink-0" />
                  <span className="text-sm font-medium truncate">Riwayat Poin & Pencapaian</span>
                </span>
                <span className="text-xs font-mono font-semibold text-[#2E7D32] dark:text-[#81C784] tabular-nums shrink-0">
                  {checkin.points} pts
                </span>
              </button>

              {/* 4. Masukkan Kode Akses Pramuka Khusus */}
              <button
                type="button"
                onClick={() => {
                  setCodeFeedback(null);
                  setPanel('code');
                }}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#261D19] border border-[#A1887F]/25 dark:border-[#3E2D26] hover:border-[#4E342E]/45 text-left flex items-center justify-between gap-3 transition-colors"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <KeyRound className="w-4 h-4 text-[#4E342E] dark:text-[#D7C4B8] shrink-0" />
                  <span className="text-sm font-medium truncate">
                    Masukkan Kode Akses Pramuka Khusus
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#A1887F] shrink-0" />
              </button>

              {/* 5. Bantuan & Panduan Penggunaan Aplikasi */}
              <button
                type="button"
                onClick={() => setPanel('help')}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#261D19] border border-[#A1887F]/25 dark:border-[#3E2D26] hover:border-[#4E342E]/45 text-left flex items-center justify-between gap-3 transition-colors"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <HelpCircle className="w-4 h-4 text-[#4E342E] dark:text-[#D7C4B8] shrink-0" />
                  <span className="text-sm font-medium truncate">
                    Bantuan & Panduan Penggunaan Aplikasi
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#A1887F] shrink-0" />
              </button>

              {/* 6. Pengaturan Aplikasi (mode terang/gelap, suara, notifikasi) */}
              <button
                type="button"
                onClick={() => setPanel('settings')}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#261D19] border border-[#A1887F]/25 dark:border-[#3E2D26] hover:border-[#4E342E]/45 text-left flex items-center justify-between gap-3 transition-colors"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Settings className="w-4 h-4 text-[#4E342E] dark:text-[#D7C4B8] shrink-0" />
                  <span className="text-sm font-medium truncate">Pengaturan Aplikasi</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#A1887F] shrink-0" />
              </button>

              {/* 7. Keluar / Logout */}
              <div className="pt-3 mt-2 border-t border-[#A1887F]/25 dark:border-[#3E2D26]">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLogout();
                  }}
                  className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#C62828]/10 hover:bg-[#C62828]/15 border border-[#C62828]/25 text-[#C62828] dark:text-[#F28B82] text-left flex items-center gap-3 font-semibold text-sm transition-colors"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Keluar / Logout</span>
                </button>
              </div>
            </nav>
          )}

          {/* Panel Notifikasi */}
          {panel === 'notifications' && (
            <div className="space-y-2.5">
              <h2 className="font-display text-base font-bold">Notifikasi</h2>
              {!settings.notificationsEnabled && (
                <p className="rounded-xl bg-[#A1887F]/15 px-3 py-2 text-xs text-[#4E342E]/80 dark:text-[#D7C4B8]">
                  Notifikasi sedang dimatikan di Pengaturan Aplikasi.
                </p>
              )}
              {notifications.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-white dark:bg-[#261D19] border border-[#A1887F]/25 dark:border-[#3E2D26] p-3.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-xs text-[#4E342E] dark:text-[#FAF8F5]">
                      {item.title}
                    </p>
                    <span className="text-[11px] text-[#A1887F] whitespace-nowrap">
                      {item.timeLabel}
                    </span>
                  </div>
                  <p className="text-xs text-[#4E342E]/80 dark:text-[#D7C4B8] leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Panel Riwayat Poin & Pencapaian */}
          {panel === 'achievements' && (
            <div className="space-y-3">
              <h2 className="font-display text-base font-bold">Riwayat Poin & Pencapaian</h2>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-[#4E342E] text-[#FAF8F5] p-3.5">
                  <p className="text-[11px] text-[#FAF8F5]/75">Total Poin</p>
                  <p className="font-mono text-2xl font-bold tabular-nums mt-0.5">
                    {checkin.points}
                  </p>
                </div>
                <div className="rounded-xl bg-white dark:bg-[#261D19] border border-[#A1887F]/30 dark:border-[#3E2D26] p-3.5">
                  <p className="text-[11px] text-[#4E342E]/70 dark:text-[#B8A39B]">
                    Runtutan Latihan
                  </p>
                  <p className="font-mono text-2xl font-bold text-[#2E7D32] dark:text-[#81C784] tabular-nums mt-0.5">
                    {checkin.streak} Hari
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-white dark:bg-[#261D19] border border-[#A1887F]/25 dark:border-[#3E2D26] divide-y divide-[#A1887F]/20 dark:divide-[#3E2D26]">
                <div className="p-3 flex items-center justify-between text-xs">
                  <span>Materi Dipelajari</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {materiDone}/{materiList.length}
                  </span>
                </div>
                <div className="p-3 flex items-center justify-between text-xs">
                  <span>Butir SKU Tercapai</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {skuDone}/{skuList.length}
                  </span>
                </div>
                <div className="p-3 flex items-center justify-between text-xs">
                  <span>Tugas Lab Selesai</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {labDone}/{labTasks.length}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-white dark:bg-[#261D19] border border-[#A1887F]/25 dark:border-[#3E2D26] p-3.5 space-y-2">
                <p className="text-xs font-semibold">Tanggal Check-in Tercatat</p>
                {checkin.weeklyDates.length === 0 ? (
                  <p className="text-xs text-[#A1887F]">Belum ada riwayat check-in.</p>
                ) : (
                  <ul className="space-y-1 text-xs text-[#4E342E]/80 dark:text-[#D7C4B8] font-mono tabular-nums">
                    {[...checkin.weeklyDates]
                      .reverse()
                      .slice(0, 7)
                      .map((dateStr) => (
                        <li key={dateStr} className="flex items-center justify-between">
                          <span>{dateStr}</span>
                          <span className="text-[#2E7D32] dark:text-[#81C784]">+10 Poin</span>
                        </li>
                      ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* Panel Kode Akses Pramuka Khusus */}
          {panel === 'code' && (
            <div className="space-y-3.5">
              <h2 className="font-display text-base font-bold">Kode Akses Pramuka Khusus</h2>
              <p className="text-xs text-[#4E342E]/80 dark:text-[#D7C4B8] leading-relaxed">
                Masukkan kode akses Pramuka Khusus dari Pembina untuk menampilkan pengumuman resmi serta materi, kegiatan, dan tugas khusus Gugus Depan.
              </p>

              {isInstitutionMode ? (
                <div className="rounded-xl bg-[#4E342E] text-[#FAF8F5] p-4 space-y-3">
                  <div>
                    <p className="text-[11px] text-[#FAF8F5]/75">Mode Khusus Sedang Aktif</p>
                    <p className="font-display font-bold text-sm mt-0.5">
                      {institution.namaPramukaKhusus}
                    </p>
                    <p className="text-xs text-[#FAF8F5]/80">
                      Gudep {institution.nomorGudep} · {institution.namaGudep}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onExitInstitution();
                      setCodeFeedback(null);
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#FAF8F5] text-[#4E342E] text-xs font-semibold hover:bg-[#EFE7DC]"
                  >
                    Kembali ke Tampilan Umum
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmitCode}
                  className="rounded-xl bg-white dark:bg-[#261D19] border border-[#A1887F]/30 dark:border-[#3E2D26] p-3.5 space-y-3"
                >
                  <div>
                    <label
                      htmlFor="sidebar-pembina-code"
                      className="block text-xs font-medium mb-1.5"
                    >
                      Kode Akses Pramuka Khusus
                    </label>
                    <input
                      id="sidebar-pembina-code"
                      type="password"
                      maxLength={12}
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value)}
                      placeholder="Masukkan kode akses dari Pembina"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FAF8F5] dark:bg-[#1A1310] border border-[#A1887F]/40 dark:border-[#4A372F] text-sm font-mono focus:outline-none focus:border-[#4E342E]"
                      required
                    />
                  </div>

                  {codeFeedback && (
                    <p
                      className={`text-xs font-medium ${
                        codeFeedback.type === 'error'
                          ? 'text-[#C62828] dark:text-[#F28B82]'
                          : 'text-[#2E7D32] dark:text-[#81C784]'
                      }`}
                    >
                      {codeFeedback.text}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#4E342E] text-[#FAF8F5] hover:bg-[#3E2723] text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Aktifkan Tampilan Khusus</span>
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Panel Bantuan & Panduan */}
          {panel === 'help' && (
            <div className="space-y-2.5">
              <h2 className="font-display text-base font-bold flex items-center gap-2">
                <BookOpenCheck className="w-4 h-4 text-[#4E342E] dark:text-[#D7C4B8]" />
                <span>Panduan Aplikasi</span>
              </h2>
              {[
                {
                  title: 'Beranda & Check-in Harian',
                  desc: 'Klaim check-in harian sekali sehari untuk menambah 10 poin dan menjaga streak. Setelah check-in, kartu berita Pramuka nasional tersedia di bawah Toolbox.',
                },
                {
                  title: 'Tampilan Umum vs Tampilan Khusus',
                  desc: 'Masukkan Kode Akses Pramuka Khusus di menu sidebar atau Profil untuk membuka pengumuman khusus Pembina beserta materi dan tugas lembaga. Kartu pengumuman otomatis hilang saat batas waktunya berakhir.',
                },
                {
                  title: 'Lab Kepramukaan (5 Alat)',
                  desc: 'Latih praktik Kompas Azimut, Sandi Geser, Panduan P3K, Semaphore, dan Sandi Morse langsung beserta daftar tugas dari Pembina.',
                },
                {
                  title: 'Materi & SKU',
                  desc: 'Baca materi kepramukaan dan tandai butir Syarat Kecakapan Umum (SKU) yang telah Anda selesaikan.',
                },
              ].map((guide) => (
                <div
                  key={guide.title}
                  className="rounded-xl bg-white dark:bg-[#261D19] border border-[#A1887F]/25 dark:border-[#3E2D26] p-3.5 space-y-1"
                >
                  <p className="font-semibold text-xs">{guide.title}</p>
                  <p className="text-xs text-[#4E342E]/80 dark:text-[#D7C4B8] leading-relaxed">
                    {guide.desc}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Panel Pengaturan Aplikasi */}
          {panel === 'settings' && (
            <div className="space-y-3">
              <h2 className="font-display text-base font-bold flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4" />
                <span>Pengaturan Aplikasi</span>
              </h2>

              <div className="rounded-xl bg-white dark:bg-[#261D19] border border-[#A1887F]/25 dark:border-[#3E2D26] divide-y divide-[#A1887F]/20 dark:divide-[#3E2D26]">
                {/* Mode Terang / Gelap */}
                <div className="p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {settings.theme === 'dark' ? (
                      <Moon className="w-4 h-4 text-[#D7C4B8] shrink-0" />
                    ) : (
                      <Sun className="w-4 h-4 text-[#4E342E] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold">Mode Tampilan</p>
                      <p className="text-[11px] text-[#4E342E]/70 dark:text-[#B8A39B]">
                        {settings.theme === 'dark' ? 'Mode Gelap aktif' : 'Mode Terang aktif'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        theme: settings.theme === 'dark' ? 'light' : 'dark',
                      })
                    }
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#4E342E] text-[#FAF8F5] dark:bg-[#FAF8F5] dark:text-[#4E342E] text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    {settings.theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
                  </button>
                </div>

                {/* Suara */}
                <div className="p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {settings.soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-[#2E7D32] dark:text-[#81C784] shrink-0" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-[#A1887F] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold">Suara Latihan & Peluit</p>
                      <p className="text-[11px] text-[#4E342E]/70 dark:text-[#B8A39B]">
                        {settings.soundEnabled ? 'Suara aktif' : 'Suara dimatikan'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.soundEnabled}
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        soundEnabled: !settings.soundEnabled,
                      })
                    }
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
                      settings.soundEnabled
                        ? 'bg-[#2E7D32] text-[#FAF8F5]'
                        : 'bg-[#A1887F]/20 text-[#4E342E] dark:text-[#FAF8F5]'
                    }`}
                  >
                    {settings.soundEnabled ? 'Aktif' : 'Nonaktif'}
                  </button>
                </div>

                {/* Notifikasi */}
                <div className="p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Bell className="w-4 h-4 text-[#4E342E] dark:text-[#D7C4B8] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold">Notifikasi Agenda</p>
                      <p className="text-[11px] text-[#4E342E]/70 dark:text-[#B8A39B]">
                        {settings.notificationsEnabled
                          ? 'Pengingat aktif'
                          : 'Pengingat dimatikan'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.notificationsEnabled}
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        notificationsEnabled: !settings.notificationsEnabled,
                      })
                    }
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
                      settings.notificationsEnabled
                        ? 'bg-[#2E7D32] text-[#FAF8F5]'
                        : 'bg-[#A1887F]/20 text-[#4E342E] dark:text-[#FAF8F5]'
                    }`}
                  >
                    {settings.notificationsEnabled ? 'Aktif' : 'Nonaktif'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
