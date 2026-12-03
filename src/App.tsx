import { useEffect, useState } from 'react';
import { AdsterraBanner } from './components/AdsterraBanner';
import { BottomNav } from './components/BottomNav';
import { Header } from './components/Header';
import {
  getLocalDateKey,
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
  AuthSession,
  DailyCheckinState,
  GudepProfile,
  InstitutionConfig,
  KegiatanItem,
  LabTaskItem,
  LabToolKey,
  MateriItem,
  MateriSubTab,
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

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('beranda');
  const [materiSubTab, setMateriSubTab] = useState<MateriSubTab>('materi');
  const [activeLabTool, setActiveLabTool] = useState<LabToolKey>('kompas');
  const [isAdminViewOpen, setIsAdminViewOpen] = useState(false);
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

  const [institution, setInstitution] = useState<InstitutionConfig>(() => ({
    ...INITIAL_INSTITUTION_CONFIG,
    ...loadFromStorage<Partial<InstitutionConfig>>(
      STORAGE_KEYS.institution,
      INITIAL_INSTITUTION_CONFIG
    ),
  }));

  const [isInstitutionMode, setIsInstitutionMode] = useState<boolean>(() =>
    loadFromStorage<boolean>(STORAGE_KEYS.institutionMode, false)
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

  const isPembina = isPembinaTingkatan(user.tingkatan);
  const effectiveInstitutionMode = isInstitutionMode && !isPembina;

  const activeMateriList = effectiveInstitutionMode ? institution.materi : materiList;
  const activeKegiatanList = effectiveInstitutionMode ? institution.kegiatan : kegiatanList;
  const activeLabTasks = effectiveInstitutionMode ? institution.labTasks : labTasks;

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
    } else {
      setIsInstitutionMode(false);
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

  const handleActivateInstitution = (pin: string): boolean => {
    if (pin.trim() && pin.trim() === institution.pinAkses.trim()) {
      setIsInstitutionMode(true);
      return true;
    }
    return false;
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
    <div className="min-h-screen bg-krem text-cokelat flex flex-col">
      <Header
        user={user}
        gudep={gudep}
        institution={institution}
        isInstitutionMode={effectiveInstitutionMode}
        onOpenProfile={() => handleSelectTab('profil')}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24">
        {activeTab === 'beranda' && (
          <BerandaPage
            user={user}
            gudep={gudep}
            institution={institution}
            isInstitutionMode={effectiveInstitutionMode}
            checkin={checkin}
            skuList={skuList}
            kegiatanList={activeKegiatanList}
            onNavigate={handleSelectTab}
            onOpenLabTool={handleOpenLabTool}
            onOpenSkuInMateri={handleOpenSkuInMateri}
            onClaimDailyCheckin={handleClaimDailyCheckin}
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

        {!(activeTab === 'profil' && isAdminViewOpen) && (
          <AdsterraBanner enabled />
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />
    </div>
  );
}
