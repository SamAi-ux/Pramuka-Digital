import { useEffect, useMemo, useState } from 'react';
import { AdMobBanner } from './components/AdMobBanner';
import { AdsterraBanner } from './components/AdsterraBanner';
import { BottomNav } from './components/BottomNav';
import { Header } from './components/Header';
import { SidebarMenu } from './components/SidebarMenu';
import {
  createFutureIsoTimestamp,
  getLocalDateKey,
  INITIAL_APP_SETTINGS,
  INITIAL_AUTH_SESSION,
  INITIAL_CHECKIN_STATE,
  INITIAL_GUDEP_PROFILE,
  INITIAL_INSTITUTION_CONFIG,
  INITIAL_KEGIATAN,
  INITIAL_LAB_TASKS,
  INITIAL_MATERI,
  INITIAL_SKU,
  INITIAL_USER_PROFILE,
  isPembinaTingkatan,
} from './data/initialData';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { BerandaPage } from './pages/BerandaPage';
import { KegiatanPage } from './pages/KegiatanPage';
import { LabPage } from './pages/LabPage';
import { LoginPage } from './pages/LoginPage';
import { MateriPage } from './pages/MateriPage';
import { ProfilPage } from './pages/ProfilPage';
import {
  AppSettings,
  AuthSession,
  DailyCheckinState,
  GudepProfile,
  InstitutionConfig,
  KegiatanItem,
  LabTaskItem,
  LabToolKey,
  MateriItem,
  MateriSubTab,
  NotificationItem,
  SkuItem,
  TabKey,
  UserProfile,
} from './types/scout';

const STORAGE_KEYS = {
  auth: 'pramuka_digital_auth_v1',
  user: 'pramuka_digital_user_v3',
  gudep: 'pramuka_digital_gudep_v3',
  institution: 'pramuka_digital_institution_v1',
  institutionMode: 'pramuka_digital_inst_mode_v1',
  settings: 'pramuka_digital_settings_v1',
  notifRead: 'pramuka_digital_notif_read_v1',
  checkin: 'pramuka_digital_checkin_v3',
  materi: 'pramuka_digital_materi_v2',
  sku: 'pramuka_digital_sku_v2',
  kegiatan: 'pramuka_digital_kegiatan_v2',
  labTasks: 'pramuka_digital_lab_tasks_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined') return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveToStorage<T>(key: string, value: T): boolean {
  try {
    if (typeof window === 'undefined') return false;
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function getAnnouncementRemainingSeconds(expiresAtIso: string): number {
  const target = Date.parse(expiresAtIso);
  if (Number.isNaN(target)) return 0;
  return Math.max(0, Math.floor((target - Date.now()) / 1000));
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('beranda');
  const [materiSubTab, setMateriSubTab] = useState<MateriSubTab>('materi');
  const [activeLabTool, setActiveLabTool] = useState<LabToolKey>('kompas');
  const [isAdminViewOpen, setIsAdminViewOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isWebBannerVisible, setIsWebBannerVisible] = useState(false);
  const [isAdMobBannerVisible, setIsAdMobBannerVisible] = useState(false);
  const [storageNotice, setStorageNotice] = useState('');

  const [authSession, setAuthSession] = useState<AuthSession>(() => ({
    ...INITIAL_AUTH_SESSION,
    ...loadFromStorage<Partial<AuthSession>>(STORAGE_KEYS.auth, INITIAL_AUTH_SESSION),
  }));

  const [user, setUser] = useState<UserProfile>(() => ({
    ...INITIAL_USER_PROFILE,
    ...loadFromStorage<Partial<UserProfile>>(STORAGE_KEYS.user, INITIAL_USER_PROFILE),
  }));

  const [gudep, setGudep] = useState<GudepProfile>(() => ({
    ...INITIAL_GUDEP_PROFILE,
    ...loadFromStorage<Partial<GudepProfile>>(STORAGE_KEYS.gudep, INITIAL_GUDEP_PROFILE),
  }));

  const [institution, setInstitution] = useState<InstitutionConfig>(() => {
    const loaded = loadFromStorage<Partial<InstitutionConfig>>(
      STORAGE_KEYS.institution,
      INITIAL_INSTITUTION_CONFIG
    );
    return {
      ...INITIAL_INSTITUTION_CONFIG,
      ...loaded,
      pengumumanJudul:
        loaded.pengumumanJudul || INITIAL_INSTITUTION_CONFIG.pengumumanJudul,
      pengumumanIsi:
        loaded.pengumumanIsi || INITIAL_INSTITUTION_CONFIG.pengumumanIsi,
      pengumumanExpiresAt:
        loaded.pengumumanExpiresAt || createFutureIsoTimestamp(24),
    };
  });

  const [isInstitutionMode, setIsInstitutionMode] = useState<boolean>(() =>
    loadFromStorage<boolean>(STORAGE_KEYS.institutionMode, false)
  );

  const [appSettings, setAppSettings] = useState<AppSettings>(() => ({
    ...INITIAL_APP_SETTINGS,
    ...loadFromStorage<Partial<AppSettings>>(
      STORAGE_KEYS.settings,
      INITIAL_APP_SETTINGS
    ),
  }));

  const [notificationsRead, setNotificationsRead] = useState<boolean>(() =>
    loadFromStorage<boolean>(STORAGE_KEYS.notifRead, false)
  );

  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    getAnnouncementRemainingSeconds(institution.pengumumanExpiresAt)
  );

  const [checkin, setCheckin] = useState<DailyCheckinState>(() => ({
    ...INITIAL_CHECKIN_STATE,
    ...loadFromStorage<Partial<DailyCheckinState>>(
      STORAGE_KEYS.checkin,
      INITIAL_CHECKIN_STATE
    ),
  }));

  const [materiList, setMateriList] = useState<MateriItem[]>(() =>
    loadFromStorage<MateriItem[]>(STORAGE_KEYS.materi, INITIAL_MATERI)
  );

  const [skuList, setSkuList] = useState<SkuItem[]>(() =>
    loadFromStorage<SkuItem[]>(STORAGE_KEYS.sku, INITIAL_SKU)
  );

  const [kegiatanList, setKegiatanList] = useState<KegiatanItem[]>(() =>
    loadFromStorage<KegiatanItem[]>(STORAGE_KEYS.kegiatan, INITIAL_KEGIATAN)
  );

  const [labTasks, setLabTasks] = useState<LabTaskItem[]>(() =>
    loadFromStorage<LabTaskItem[]>(STORAGE_KEYS.labTasks, INITIAL_LAB_TASKS)
  );

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.auth, authSession);
  }, [authSession]);

  useEffect(() => {
    const ok = saveToStorage(STORAGE_KEYS.user, user);
    if (!ok) {
      setStorageNotice(
        'Penyimpanan lokal penuh. Foto profil tetap aktif selama sesi ini.'
      );
    } else {
      setStorageNotice('');
    }
  }, [user]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.gudep, gudep);
  }, [gudep]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.institution, institution);
  }, [institution]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.institutionMode, isInstitutionMode);
  }, [isInstitutionMode]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.settings, appSettings);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', appSettings.theme === 'dark');
    }
  }, [appSettings]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.notifRead, notificationsRead);
  }, [notificationsRead]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.checkin, checkin);
  }, [checkin]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.materi, materiList);
  }, [materiList]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.sku, skuList);
  }, [skuList]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.kegiatan, kegiatanList);
  }, [kegiatanList]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.labTasks, labTasks);
  }, [labTasks]);

  // Timer otomatis mengakhiri Tampilan Khusus & Kartu Pembina setelah batas waktu berakhir
  useEffect(() => {
    const syncExpiry = () => {
      const secs = getAnnouncementRemainingSeconds(institution.pengumumanExpiresAt);
      setRemainingSeconds(secs);
      if (isInstitutionMode && secs <= 0) {
        setIsInstitutionMode(false);
      }
    };

    syncExpiry();
    if (!isInstitutionMode) return;

    const timer = window.setInterval(syncExpiry, 1000);
    return () => window.clearInterval(timer);
  }, [isInstitutionMode, institution.pengumumanExpiresAt]);

  const isPembina = isPembinaTingkatan(user.tingkatan);
  const effectiveInstitutionMode = isInstitutionMode && remainingSeconds > 0;

  const activeMateriList = effectiveInstitutionMode ? institution.materi : materiList;
  const activeKegiatanList = effectiveInstitutionMode ? institution.kegiatan : kegiatanList;
  const activeLabTasks = effectiveInstitutionMode ? institution.labTasks : labTasks;

  const notifications: NotificationItem[] = useMemo(() => {
    const items: NotificationItem[] = [];
    if (effectiveInstitutionMode) {
      items.push({
        id: 'notif-pembina',
        title: institution.pengumumanJudul || 'Pengumuman Khusus Pembina',
        detail: institution.pengumumanIsi,
        timeLabel: 'Aktif',
        read: notificationsRead,
      });
    }
    const nextAgenda = activeKegiatanList.find((k) => k.status !== 'Selesai');
    if (nextAgenda) {
      items.push({
        id: `notif-${nextAgenda.id}`,
        title: `Agenda: ${nextAgenda.title}`,
        detail: `${nextAgenda.date} · ${nextAgenda.location}`,
        timeLabel: nextAgenda.status,
        read: notificationsRead,
      });
    }
    const todayKey = getLocalDateKey();
    if (checkin.lastCheckinDate !== todayKey) {
      items.push({
        id: 'notif-checkin',
        title: 'Check-in Latihan Harian Tersedia',
        detail: 'Klaim +10 poin hari ini di Beranda sebelum berganti hari.',
        timeLabel: 'Hari ini',
        read: notificationsRead,
      });
    }
    return items;
  }, [
    effectiveInstitutionMode,
    institution.pengumumanJudul,
    institution.pengumumanIsi,
    activeKegiatanList,
    checkin.lastCheckinDate,
    notificationsRead,
  ]);

  const hasUnreadNotifications =
    appSettings.notificationsEnabled && notifications.some((n) => !n.read);

  const handleSelectTab = (tab: TabKey) => {
    setIsAdminViewOpen(false);
    setActiveTab(tab);
  };

  const handleOpenLabTool = (tool: LabToolKey) => {
    setIsAdminViewOpen(false);
    setActiveLabTool(tool);
    setActiveTab('lab');
  };

  const handleOpenSkuInMateri = () => {
    setIsAdminViewOpen(false);
    setMateriSubTab('sku');
    setActiveTab('materi');
  };

  const handleClaimDailyCheckin = () => {
    const todayKey = getLocalDateKey();
    setCheckin((prev) => {
      if (prev.lastCheckinDate === todayKey) {
        return prev;
      }

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayKey = getLocalDateKey(yesterday);

      const isConsecutive =
        prev.lastCheckinDate === yesterdayKey ||
        (prev.lastCheckinDate === null && prev.weeklyDates.includes(yesterdayKey));

      const nextStreak = isConsecutive ? prev.streak + 1 : 1;
      const nextWeeklyDates = prev.weeklyDates.includes(todayKey)
        ? prev.weeklyDates
        : [...prev.weeklyDates, todayKey];

      return {
        streak: nextStreak,
        points: prev.points + 10,
        lastCheckinDate: todayKey,
        weeklyDates: nextWeeklyDates,
      };
    });
  };

  const handleToggleMateriComplete = (id: string) => {
    if (effectiveInstitutionMode) {
      setInstitution((prev) => ({
        ...prev,
        materi: prev.materi.map((item) =>
          item.id === id ? { ...item, completed: !item.completed } : item
        ),
      }));
      return;
    }
    setMateriList((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    );
  };

  const handleToggleSku = (id: string) => {
    setSkuList((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, achieved: !item.achieved } : item
      )
    );
  };

  const handleToggleKegiatanJoin = (id: string) => {
    if (effectiveInstitutionMode) {
      setInstitution((prev) => ({
        ...prev,
        kegiatan: prev.kegiatan.map((item) =>
          item.id === id ? { ...item, joined: !item.joined } : item
        ),
      }));
      return;
    }
    setKegiatanList((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, joined: !item.joined } : item
      )
    );
  };

  const handleToggleLabTask = (id: string) => {
    if (effectiveInstitutionMode) {
      setInstitution((prev) => ({
        ...prev,
        labTasks: prev.labTasks.map((task) =>
          task.id === id ? { ...task, completed: !task.completed } : task
        ),
      }));
      return;
    }
    setLabTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    );
  };

  const handleSaveUser = (updated: UserProfile) => {
    setUser(updated);
    if (!isPembinaTingkatan(updated.tingkatan)) {
      setIsAdminViewOpen(false);
      setGudep((prev) => ({
        ...prev,
        nomorGudep: updated.nomorGudep || prev.nomorGudep,
        namaPangkalan: updated.asalSekolah || prev.namaPangkalan,
      }));
    }
  };

  const handleUpdateInstitution = (updated: InstitutionConfig) => {
    setInstitution(updated);
    setGudep({
      nomorGudep: updated.nomorGudep,
      namaPangkalan: updated.namaGudep,
      kota: updated.kota,
    });
  };

  const handleActivateInstitution = (
    pin: string
  ): { ok: boolean; message?: string } => {
    const cleanPin = pin.trim();
    if (!cleanPin || cleanPin !== institution.pinAkses.trim()) {
      return {
        ok: false,
        message: 'Kode khusus Pembina salah. Periksa kembali kode dari Pembina Anda.',
      };
    }
    const secs = getAnnouncementRemainingSeconds(institution.pengumumanExpiresAt);
    if (secs <= 0) {
      return {
        ok: false,
        message:
          'Kode benar, tetapi batas waktu Pengumuman Khusus Pembina sudah berakhir. Minta Pembina memperbarui batas waktunya.',
      };
    }
    setRemainingSeconds(secs);
    setIsInstitutionMode(true);
    setNotificationsRead(false);
    setActiveTab('beranda');
    setIsAdminViewOpen(false);
    return { ok: true };
  };

  const handleCompleteAuth = (nextSession: AuthSession, nextUser: UserProfile) => {
    setAuthSession(nextSession);
    setUser(nextUser);
    setIsAdminViewOpen(false);
    setIsInstitutionMode(false);
    setActiveTab('beranda');
    if (!isPembinaTingkatan(nextUser.tingkatan)) {
      setGudep((prev) => ({
        ...prev,
        nomorGudep: nextUser.nomorGudep || prev.nomorGudep,
        namaPangkalan: nextUser.asalSekolah || prev.namaPangkalan,
      }));
    }
  };

  const handleLogout = () => {
    setAuthSession((prev) => ({
      ...prev,
      isLoggedIn: false,
      hasCompletedBiodata: false,
    }));
    setIsAdminViewOpen(false);
    setIsInstitutionMode(false);
    setIsSidebarOpen(false);
    setActiveTab('beranda');
  };

  if (!authSession.isLoggedIn || !authSession.hasCompletedBiodata) {
    return (
      <LoginPage
        initialSession={authSession}
        initialUser={user}
        onCompleteAuth={handleCompleteAuth}
      />
    );
  }

  const skuAchievedCount = skuList.filter((s) => s.achieved).length;

  return (
    <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#181210] text-[#4E342E] dark:text-[#F5EFE8] flex flex-col transition-colors">
      <Header
        user={user}
        gudep={gudep}
        institution={institution}
        isInstitutionMode={effectiveInstitutionMode}
        hasUnreadNotifications={hasUnreadNotifications}
        onOpenMenu={() => setIsSidebarOpen(true)}
        onOpenProfile={() => handleSelectTab('profil')}
      />

      <SidebarMenu
        isOpen={isSidebarOpen}
        user={user}
        institution={institution}
        isInstitutionMode={effectiveInstitutionMode}
        checkin={checkin}
        materiList={activeMateriList}
        skuList={skuList}
        labTasks={activeLabTasks}
        settings={appSettings}
        notifications={notifications}
        onClose={() => setIsSidebarOpen(false)}
        onOpenAccountSettings={() => handleSelectTab('profil')}
        onActivateInstitution={handleActivateInstitution}
        onExitInstitution={() => setIsInstitutionMode(false)}
        onUpdateSettings={setAppSettings}
        onMarkNotificationsRead={() => setNotificationsRead(true)}
        onLogout={handleLogout}
      />

      <main
        className={`flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 transition-[padding] ${
          isWebBannerVisible || isAdMobBannerVisible ? 'pb-40' : 'pb-24'
        }`}
      >
        {activeTab === 'beranda' && (
          <BerandaPage
            user={user}
            gudep={gudep}
            institution={institution}
            isInstitutionMode={effectiveInstitutionMode}
            remainingSeconds={remainingSeconds}
            checkin={checkin}
            skuList={skuList}
            kegiatanList={activeKegiatanList}
            onNavigate={handleSelectTab}
            onOpenLabTool={handleOpenLabTool}
            onOpenSkuInMateri={handleOpenSkuInMateri}
            onClaimDailyCheckin={handleClaimDailyCheckin}
            onExitInstitution={() => setIsInstitutionMode(false)}
          />
        )}
        {activeTab === 'kegiatan' && (
          <KegiatanPage
            kegiatanList={activeKegiatanList}
            onToggleJoin={handleToggleKegiatanJoin}
          />
        )}
        {activeTab === 'lab' && (
          <LabPage
            activeTool={activeLabTool}
            labTasks={activeLabTasks}
            isInstitutionMode={effectiveInstitutionMode}
            institutionName={institution.namaPramukaKhusus}
            soundEnabled={appSettings.soundEnabled}
            onSelectTool={setActiveLabTool}
            onToggleLabTask={handleToggleLabTask}
          />
        )}
        {activeTab === 'materi' && (
          <MateriPage
            activeSubTab={materiSubTab}
            onSelectSubTab={setMateriSubTab}
            materiList={activeMateriList}
            skuList={skuList}
            onToggleMateriComplete={handleToggleMateriComplete}
            onToggleSku={handleToggleSku}
          />
        )}
        {activeTab === 'profil' &&
          (isAdminViewOpen && isPembina ? (
            <AdminDashboardPage
              institution={institution}
              onUpdateInstitution={handleUpdateInstitution}
              onBackToProfile={() => setIsAdminViewOpen(false)}
            />
          ) : (
            <ProfilPage
              user={user}
              gudep={gudep}
              institution={institution}
              isInstitutionMode={effectiveInstitutionMode}
              skuAchievedCount={skuAchievedCount}
              skuTotalCount={skuList.length}
              storageNotice={storageNotice}
              onSaveUser={handleSaveUser}
              onOpenAdminDashboard={() => {
                if (isPembinaTingkatan(user.tingkatan)) {
                  setIsAdminViewOpen(true);
                }
              }}
              onActivateInstitution={handleActivateInstitution}
              onExitInstitution={() => setIsInstitutionMode(false)}
              onLogout={handleLogout}
            />
          ))}

      </main>

      <AdsterraBanner
        enabled
        hidden={activeTab === 'profil' && isAdminViewOpen}
        onVisibilityChange={setIsWebBannerVisible}
      />

      <AdMobBanner
        enabled
        hidden={activeTab === 'profil' && isAdminViewOpen}
        onVisibilityChange={setIsAdMobBannerVisible}
      />

      <BottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />
    </div>
  );
}
