import { useEffect, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { Header } from './components/Header';
import {
  getLocalDateKey,
  INITIAL_CHECKIN_STATE,
  INITIAL_GUDEP_PROFILE,
  INITIAL_KEGIATAN,
  INITIAL_MATERI,
  INITIAL_SKU,
  INITIAL_USER_PROFILE,
} from './data/initialData';
import { BerandaPage } from './pages/BerandaPage';
import { KegiatanPage } from './pages/KegiatanPage';
import { LabPage } from './pages/LabPage';
import { MateriPage } from './pages/MateriPage';
import { ProfilPage } from './pages/ProfilPage';
import {
  DailyCheckinState,
  GudepProfile,
  KegiatanItem,
  LabToolKey,
  MateriItem,
  MateriSubTab,
  SkuItem,
  TabKey,
  UserProfile,
} from './types/scout';

const STORAGE_KEYS = {
  user: 'pramuka_digital_user_v2',
  gudep: 'pramuka_digital_gudep_v2',
  checkin: 'pramuka_digital_checkin_v3',
  materi: 'pramuka_digital_materi_v2',
  sku: 'pramuka_digital_sku_v2',
  kegiatan: 'pramuka_digital_kegiatan_v2',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveToStorage<T>(key: string, value: T): boolean {
  try {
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
  const [storageNotice, setStorageNotice] = useState('');

  const [user, setUser] = useState<UserProfile>(() =>
    loadFromStorage<UserProfile>(STORAGE_KEYS.user, INITIAL_USER_PROFILE)
  );
  const [gudep, setGudep] = useState<GudepProfile>(() =>
    loadFromStorage<GudepProfile>(STORAGE_KEYS.gudep, INITIAL_GUDEP_PROFILE)
  );
  const [checkin, setCheckin] = useState<DailyCheckinState>(() =>
    loadFromStorage<DailyCheckinState>(STORAGE_KEYS.checkin, INITIAL_CHECKIN_STATE)
  );
  const [materiList, setMateriList] = useState<MateriItem[]>(() =>
    loadFromStorage<MateriItem[]>(STORAGE_KEYS.materi, INITIAL_MATERI)
  );
  const [skuList, setSkuList] = useState<SkuItem[]>(() =>
    loadFromStorage<SkuItem[]>(STORAGE_KEYS.sku, INITIAL_SKU)
  );
  const [kegiatanList, setKegiatanList] = useState<KegiatanItem[]>(() =>
    loadFromStorage<KegiatanItem[]>(STORAGE_KEYS.kegiatan, INITIAL_KEGIATAN)
  );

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

  const handleOpenLabTool = (tool: LabToolKey) => {
    setActiveLabTool(tool);
    setActiveTab('lab');
  };

  const handleOpenSkuInMateri = () => {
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
    setMateriList((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    );
  };

  const handleAddMateri = (newItem: Omit<MateriItem, 'id' | 'completed'>) => {
    const created: MateriItem = {
      ...newItem,
      id: `mat-${Date.now()}`,
      completed: false,
    };
    setMateriList((prev) => [created, ...prev]);
  };

  const handleToggleSku = (id: string) => {
    setSkuList((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, achieved: !item.achieved } : item
      )
    );
  };

  const handleToggleKegiatanJoin = (id: string) => {
    setKegiatanList((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, joined: !item.joined } : item
      )
    );
  };

  const skuAchievedCount = skuList.filter((s) => s.achieved).length;

  return (
    <div className="min-h-screen bg-krem text-cokelat flex flex-col">
      <Header
        user={user}
        gudep={gudep}
        onOpenProfile={() => setActiveTab('profil')}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24">
        {activeTab === 'beranda' && (
          <BerandaPage
            user={user}
            gudep={gudep}
            checkin={checkin}
            materiList={materiList}
            skuList={skuList}
            kegiatanList={kegiatanList}
            onNavigate={setActiveTab}
            onOpenLabTool={handleOpenLabTool}
            onOpenSkuInMateri={handleOpenSkuInMateri}
            onClaimDailyCheckin={handleClaimDailyCheckin}
            onUpdateGudep={setGudep}
            onAddMateri={handleAddMateri}
          />
        )}
        {activeTab === 'kegiatan' && (
          <KegiatanPage
            kegiatanList={kegiatanList}
            onToggleJoin={handleToggleKegiatanJoin}
          />
        )}
        {activeTab === 'lab' && (
          <LabPage
            activeTool={activeLabTool}
            onSelectTool={setActiveLabTool}
          />
        )}
        {activeTab === 'materi' && (
          <MateriPage
            activeSubTab={materiSubTab}
            onSelectSubTab={setMateriSubTab}
            materiList={materiList}
            skuList={skuList}
            onToggleMateriComplete={handleToggleMateriComplete}
            onToggleSku={handleToggleSku}
          />
        )}
        {activeTab === 'profil' && (
          <ProfilPage
            user={user}
            gudep={gudep}
            skuAchievedCount={skuAchievedCount}
            skuTotalCount={skuList.length}
            storageNotice={storageNotice}
            onSaveUser={setUser}
            onUpdateGudep={setGudep}
            onAddMateri={handleAddMateri}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
    </div>
  );
}
