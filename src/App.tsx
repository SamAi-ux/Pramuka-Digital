import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { FloatingLiveChat } from './components/FloatingLiveChat';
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
  INITIAL_MATERI_FOLDERS,
  INITIAL_SKU,
  INITIAL_USER_PROFILE,
  isPembinaTingkatan,
} from './data/initialData';
import { AdminDashboardPage, AdminSectionTab } from './pages/AdminDashboardPage';
import { BerandaPage } from './pages/BerandaPage';
import { ContentEditorPage, SaveEditorPayload } from './pages/ContentEditorPage';
import { KegiatanPage } from './pages/KegiatanPage';
import { LabPage } from './pages/LabPage';
import { LoginPage } from './pages/LoginPage';
import { MateriPage } from './pages/MateriPage';
import { ProfilPage } from './pages/ProfilPage';
import {
  AppSettings,
  AuthSession,
  ChatMessage,
  ContentModuleType,
  DailyCheckinState,
  EditorTarget,
  GudepProfile,
  InstitutionConfig,
  KegiatanItem,
  LabTaskItem,
  LabToolKey,
  LabViewState,
  MateriFolder,
  MateriItem,
  MateriSubTab,
  NotificationItem,
  SkuItem,
  TabKey,
  UserProfile,
} from './types/scout';
import {
  createInitialPembinaChatMessages,
  pruneExpiredChatMessages,
} from './utils/chatBot';

const STORAGE_KEYS = {
  auth: 'pramuka_digital_auth_v1',
  user: 'pramuka_digital_user_v3',
  gudep: 'pramuka_digital_gudep_v3',
  institution: 'pramuka_digital_institution_v2',
  institutionMode: 'pramuka_digital_inst_mode_v1',
  settings: 'pramuka_digital_settings_v1',
  notifRead: 'pramuka_digital_notif_read_v1',
  checkin: 'pramuka_digital_checkin_v3',
  materi: 'pramuka_digital_materi_v3',
  folders: 'pramuka_digital_folders_v1',
  chat: 'pramuka_digital_chat_v1',
  sku: 'pramuka_digital_sku_v2',
  kegiatan: 'pramuka_digital_kegiatan_v3',
  labTasks: 'pramuka_digital_lab_tasks_v2',
  deletedContent: 'pramuka_digital_deleted_content_v1',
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

function mergeWithDefaults<T extends { id: string }>(
  stored: T[],
  defaults: T[],
  deletedIds: string[]
): T[] {
  const deletedSet = new Set(deletedIds);
  const existingMap = new Map<string, T>();
  for (const item of stored) {
    if (!deletedSet.has(item.id)) {
      existingMap.set(item.id, item);
    }
  }
  const merged = Array.from(existingMap.values());
  for (const def of defaults) {
    if (!existingMap.has(def.id) && !deletedSet.has(def.id)) {
      merged.push(def);
    }
  }
  return merged;
}

function getAnnouncementRemainingSeconds(expiresAtIso: string): number {
  const target = Date.parse(expiresAtIso);
  if (Number.isNaN(target)) return 0;
  return Math.max(0, Math.floor((target - Date.now()) / 1000));
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('beranda');
  const [materiSubTab, setMateriSubTab] = useState<MateriSubTab>('materi');
  const [selectedMateriId, setSelectedMateriId] = useState<string | null>(null);
  const [selectedKegiatanId, setSelectedKegiatanId] = useState<string | null>(null);
  const [labView, setLabView] = useState<LabViewState>({ mode: 'grid' });

  const [isAdminViewOpen, setIsAdminViewOpen] = useState(false);
  const [adminSectionTab, setAdminSectionTab] = useState<AdminSectionTab>('materi');
  const [adminNotice, setAdminNotice] = useState('');
  const [editorTarget, setEditorTarget] = useState<EditorTarget | null>(null);

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [storageNotice, setStorageNotice] = useState('');

  const [deletedContentIds, setDeletedContentIds] = useState<string[]>(() =>
    loadFromStorage<string[]>(STORAGE_KEYS.deletedContent, [])
  );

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
    const deleted = loadFromStorage<string[]>(STORAGE_KEYS.deletedContent, []);
    return {
      ...INITIAL_INSTITUTION_CONFIG,
      ...loaded,
      pengumumanJudul:
        loaded.pengumumanJudul || INITIAL_INSTITUTION_CONFIG.pengumumanJudul,
      pengumumanIsi:
        loaded.pengumumanIsi || INITIAL_INSTITUTION_CONFIG.pengumumanIsi,
      pengumumanExpiresAt:
        loaded.pengumumanExpiresAt || createFutureIsoTimestamp(24),
      materi: mergeWithDefaults(
        loaded.materi || INITIAL_INSTITUTION_CONFIG.materi,
        [...INITIAL_INSTITUTION_CONFIG.materi, ...INITIAL_MATERI],
        deleted
      ),
      kegiatan: mergeWithDefaults(
        loaded.kegiatan || INITIAL_INSTITUTION_CONFIG.kegiatan,
        [...INITIAL_INSTITUTION_CONFIG.kegiatan, ...INITIAL_KEGIATAN],
        deleted
      ),
      labTasks: mergeWithDefaults(
        loaded.labTasks || INITIAL_INSTITUTION_CONFIG.labTasks,
        [...INITIAL_INSTITUTION_CONFIG.labTasks, ...INITIAL_LAB_TASKS],
        deleted
      ),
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

  const [materiList, setMateriList] = useState<MateriItem[]>(() => {
    const legacy = loadFromStorage<MateriItem[]>('pramuka_digital_materi_v2', INITIAL_MATERI);
    const stored = loadFromStorage<MateriItem[]>(STORAGE_KEYS.materi, legacy);
    const deleted = loadFromStorage<string[]>(STORAGE_KEYS.deletedContent, []);
    return mergeWithDefaults(stored, INITIAL_MATERI, deleted);
  });

  const [skuList, setSkuList] = useState<SkuItem[]>(() =>
    loadFromStorage<SkuItem[]>(STORAGE_KEYS.sku, INITIAL_SKU)
  );

  const [kegiatanList, setKegiatanList] = useState<KegiatanItem[]>(() => {
    const legacy = loadFromStorage<KegiatanItem[]>('pramuka_digital_kegiatan_v2', INITIAL_KEGIATAN);
    const stored = loadFromStorage<KegiatanItem[]>(STORAGE_KEYS.kegiatan, legacy);
    const deleted = loadFromStorage<string[]>(STORAGE_KEYS.deletedContent, []);
    return mergeWithDefaults(stored, INITIAL_KEGIATAN, deleted);
  });

  const [labTasks, setLabTasks] = useState<LabTaskItem[]>(() => {
    const legacy = loadFromStorage<LabTaskItem[]>('pramuka_digital_lab_tasks_v1', INITIAL_LAB_TASKS);
    const stored = loadFromStorage<LabTaskItem[]>(STORAGE_KEYS.labTasks, legacy);
    const deleted = loadFromStorage<string[]>(STORAGE_KEYS.deletedContent, []);
    return mergeWithDefaults(stored, INITIAL_LAB_TASKS, deleted);
  });

  const [materiFolders, setMateriFolders] = useState<MateriFolder[]>(() =>
    loadFromStorage<MateriFolder[]>(STORAGE_KEYS.folders, INITIAL_MATERI_FOLDERS)
  );

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    const stored = loadFromStorage<ChatMessage[] | null>(STORAGE_KEYS.chat, null);
    if (!stored || stored.length === 0) {
      return createInitialPembinaChatMessages(INITIAL_INSTITUTION_CONFIG);
    }
    return pruneExpiredChatMessages(stored).kept;
  });

  // Gabungan master seluruh konten bawaan + lembaga + konten baru untuk Dasbor Pembina
  const masterMateriList = useMemo(() => {
    const map = new Map<string, MateriItem>();
    for (const item of materiList) map.set(item.id, item);
    for (const item of institution.materi) {
      if (!map.has(item.id)) map.set(item.id, item);
    }
    return Array.from(map.values());
  }, [materiList, institution.materi]);

  const masterKegiatanList = useMemo(() => {
    const map = new Map<string, KegiatanItem>();
    for (const item of kegiatanList) map.set(item.id, item);
    for (const item of institution.kegiatan) {
      if (!map.has(item.id)) map.set(item.id, item);
    }
    return Array.from(map.values());
  }, [kegiatanList, institution.kegiatan]);

  const masterLabTasks = useMemo(() => {
    const map = new Map<string, LabTaskItem>();
    for (const item of labTasks) map.set(item.id, item);
    for (const item of institution.labTasks) {
      if (!map.has(item.id)) map.set(item.id, item);
    }
    return Array.from(map.values());
  }, [labTasks, institution.labTasks]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.deletedContent, deletedContentIds);
  }, [deletedContentIds]);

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

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.folders, materiFolders);
  }, [materiFolders]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.chat, chatMessages);
  }, [chatMessages]);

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

  // Sinkronisasi tombol Kembali browser / perangkat mobile (Android Back Button)
  const navDepthRef = useRef(0);
  const currentDepth = useMemo(() => {
    if (activeTab === 'profil' && editorTarget) return 2;
    if (activeTab === 'profil' && isAdminViewOpen) return 1;
    if (activeTab === 'materi' && selectedMateriId) return 1;
    if (activeTab === 'kegiatan' && selectedKegiatanId) return 1;
    if (activeTab === 'lab' && labView.mode !== 'grid') return 1;
    return 0;
  }, [
    activeTab,
    editorTarget,
    isAdminViewOpen,
    selectedMateriId,
    selectedKegiatanId,
    labView.mode,
  ]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (currentDepth > navDepthRef.current) {
      const stepsToPush = currentDepth - navDepthRef.current;
      for (let i = 0; i < stepsToPush; i++) {
        window.history.pushState({ scoutSubView: true }, '');
      }
    }
    navDepthRef.current = currentDepth;
  }, [currentDepth]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      if (isSidebarOpen) {
        setIsSidebarOpen(false);
        return;
      }
      if (activeTab === 'profil' && editorTarget) {
        navDepthRef.current = 1;
        setEditorTarget(null);
        return;
      }
      if (activeTab === 'profil' && isAdminViewOpen) {
        navDepthRef.current = 0;
        setIsAdminViewOpen(false);
        return;
      }
      if (activeTab === 'materi' && selectedMateriId) {
        navDepthRef.current = 0;
        setSelectedMateriId(null);
        return;
      }
      if (activeTab === 'kegiatan' && selectedKegiatanId) {
        navDepthRef.current = 0;
        setSelectedKegiatanId(null);
        return;
      }
      if (activeTab === 'lab' && labView.mode !== 'grid') {
        navDepthRef.current = 0;
        setLabView({ mode: 'grid' });
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [
    isSidebarOpen,
    activeTab,
    editorTarget,
    isAdminViewOpen,
    selectedMateriId,
    selectedKegiatanId,
    labView.mode,
  ]);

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
    setEditorTarget(null);
    setIsAdminViewOpen(false);
    setSelectedMateriId(null);
    setSelectedKegiatanId(null);
    setLabView({ mode: 'grid' });
    setActiveTab(tab);
  };

  const handleOpenLabTool = (tool: LabToolKey) => {
    setEditorTarget(null);
    setIsAdminViewOpen(false);
    setLabView({ mode: 'tool', tool });
    setActiveTab('lab');
  };

  const handleOpenSkuInMateri = () => {
    setEditorTarget(null);
    setIsAdminViewOpen(false);
    setSelectedMateriId(null);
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
      setEditorTarget(null);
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

  const showTempAdminNotice = useCallback((msg: string) => {
    setAdminNotice(msg);
    window.setTimeout(() => setAdminNotice(''), 3200);
  }, []);

  const handleCreateFolder = (name: string, description?: string) => {
    const folder: MateriFolder = {
      id: `folder-${Date.now()}`,
      name,
      description: description || undefined,
      createdAt: new Date().toISOString(),
    };
    setMateriFolders((prev) => [...prev, folder]);
  };

  const handleDeleteFolder = (folderId: string) => {
    setMateriFolders((prev) => prev.filter((f) => f.id !== folderId));
    setMateriList((prev) =>
      prev.map((m) => (m.folderId === folderId ? { ...m, folderId: null } : m))
    );
    setInstitution((prev) => ({
      ...prev,
      materi: prev.materi.map((m) =>
        m.folderId === folderId ? { ...m, folderId: null } : m
      ),
    }));
  };

  const handlePublishMateri = (id: string) => {
    const nowIso = new Date().toISOString();
    setMateriList((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, isPublished: true, updatedAt: nowIso } : m
      )
    );
    setInstitution((prev) => ({
      ...prev,
      materi: prev.materi.map((m) =>
        m.id === id ? { ...m, isPublished: true, updatedAt: nowIso } : m
      ),
    }));
  };

  // Simpan konten dari ContentEditorPage dan sinkronkan ke Tampilan Umum & Khusus
  const handleSaveEditorContent = (payload: SaveEditorPayload) => {
    if (payload.moduleType === 'materi' && payload.materiData) {
      const data = payload.materiData;
      const isDraftPreview = data.isPublished === false;
      if (payload.mode === 'edit' && payload.itemId) {
        const targetId = payload.itemId;
        setMateriList((prev) => {
          const exists = prev.some((m) => m.id === targetId);
          if (exists) {
            return prev.map((m) =>
              m.id === targetId
                ? { ...m, ...data, createdAt: m.createdAt || data.createdAt }
                : m
            );
          }
          const existingInst = institution.materi.find((m) => m.id === targetId);
          return [
            {
              id: targetId,
              completed: existingInst?.completed ?? false,
              createdAt: existingInst?.createdAt || data.createdAt,
              ...data,
            },
            ...prev,
          ];
        });
        setInstitution((prev) => {
          const exists = prev.materi.some((m) => m.id === targetId);
          return {
            ...prev,
            materi: exists
              ? prev.materi.map((m) =>
                  m.id === targetId
                    ? { ...m, ...data, createdAt: m.createdAt || data.createdAt }
                    : m
                )
              : [{ id: targetId, completed: false, ...data }, ...prev.materi],
          };
        });
        showTempAdminNotice(
          isDraftPreview
            ? `Pratinjau materi "${data.title}" disimpan (belum diterbitkan).`
            : `Materi "${data.title}" berhasil diperbarui.`
        );
      } else {
        const nowIso = new Date().toISOString();
        const newItem: MateriItem = {
          id: `custom-mat-${Date.now()}`,
          completed: false,
          createdAt: data.createdAt || nowIso,
          ...data,
        };
        setMateriList((prev) => [newItem, ...prev]);
        setInstitution((prev) => ({
          ...prev,
          materi: [newItem, ...prev.materi],
        }));
        showTempAdminNotice(
          isDraftPreview
            ? `Pratinjau materi "${data.title}" berhasil disimpan.`
            : `Materi baru "${data.title}" berhasil diterbitkan.`
        );
      }
      setAdminSectionTab('materi');
      setEditorTarget(null);
      return;
    }

    if (payload.moduleType === 'kegiatan' && payload.kegiatanData) {
      const data = payload.kegiatanData;
      if (payload.mode === 'edit' && payload.itemId) {
        const targetId = payload.itemId;
        setKegiatanList((prev) => {
          const exists = prev.some((k) => k.id === targetId);
          if (exists) {
            return prev.map((k) => (k.id === targetId ? { ...k, ...data } : k));
          }
          const existingInst = institution.kegiatan.find((k) => k.id === targetId);
          return [{ id: targetId, joined: existingInst?.joined ?? false, ...data }, ...prev];
        });
        setInstitution((prev) => {
          const exists = prev.kegiatan.some((k) => k.id === targetId);
          return {
            ...prev,
            kegiatan: exists
              ? prev.kegiatan.map((k) => (k.id === targetId ? { ...k, ...data } : k))
              : [{ id: targetId, joined: false, ...data }, ...prev.kegiatan],
          };
        });
        showTempAdminNotice(`Kegiatan "${data.title}" berhasil diperbarui.`);
      } else {
        const newItem: KegiatanItem = {
          id: `custom-keg-${Date.now()}`,
          joined: false,
          ...data,
        };
        setKegiatanList((prev) => [newItem, ...prev]);
        setInstitution((prev) => ({
          ...prev,
          kegiatan: [newItem, ...prev.kegiatan],
        }));
        showTempAdminNotice(`Kegiatan baru "${data.title}" berhasil ditambahkan.`);
      }
      setAdminSectionTab('kegiatan');
      setEditorTarget(null);
      return;
    }

    if (payload.moduleType === 'lab' && payload.labData) {
      const data = payload.labData;
      if (payload.mode === 'edit' && payload.itemId) {
        const targetId = payload.itemId;
        setLabTasks((prev) => {
          const exists = prev.some((t) => t.id === targetId);
          if (exists) {
            return prev.map((t) => (t.id === targetId ? { ...t, ...data } : t));
          }
          const existingInst = institution.labTasks.find((t) => t.id === targetId);
          return [{ id: targetId, completed: existingInst?.completed ?? false, ...data }, ...prev];
        });
        setInstitution((prev) => {
          const exists = prev.labTasks.some((t) => t.id === targetId);
          return {
            ...prev,
            labTasks: exists
              ? prev.labTasks.map((t) => (t.id === targetId ? { ...t, ...data } : t))
              : [{ id: targetId, completed: false, ...data }, ...prev.labTasks],
          };
        });
        showTempAdminNotice(`Tugas Lab "${data.title}" berhasil diperbarui.`);
      } else {
        const newItem: LabTaskItem = {
          id: `custom-lab-${Date.now()}`,
          completed: false,
          ...data,
        };
        setLabTasks((prev) => [newItem, ...prev]);
        setInstitution((prev) => ({
          ...prev,
          labTasks: [newItem, ...prev.labTasks],
        }));
        showTempAdminNotice(`Tugas Lab baru "${data.title}" berhasil ditambahkan.`);
      }
      setAdminSectionTab('lab');
      setEditorTarget(null);
    }
  };

  const handleDeleteContent = (moduleType: ContentModuleType, id: string) => {
    setDeletedContentIds((prev) => (prev.includes(id) ? prev : [...prev, id]));

    if (moduleType === 'materi') {
      setMateriList((prev) => prev.filter((m) => m.id !== id));
      setInstitution((prev) => ({
        ...prev,
        materi: prev.materi.filter((m) => m.id !== id),
      }));
      if (selectedMateriId === id) setSelectedMateriId(null);
    } else if (moduleType === 'kegiatan') {
      setKegiatanList((prev) => prev.filter((k) => k.id !== id));
      setInstitution((prev) => ({
        ...prev,
        kegiatan: prev.kegiatan.filter((k) => k.id !== id),
      }));
      if (selectedKegiatanId === id) setSelectedKegiatanId(null);
    } else if (moduleType === 'lab') {
      setLabTasks((prev) => prev.filter((t) => t.id !== id));
      setInstitution((prev) => ({
        ...prev,
        labTasks: prev.labTasks.filter((t) => t.id !== id),
      }));
      if (labView.mode === 'task' && labView.taskId === id) {
        setLabView({ mode: 'grid' });
      }
    }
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
    if (chatMessages.length === 0) {
      setChatMessages(createInitialPembinaChatMessages(institution));
    }
    setActiveTab('beranda');
    setEditorTarget(null);
    setIsAdminViewOpen(false);
    return { ok: true };
  };

  const handleCompleteAuth = (nextSession: AuthSession, nextUser: UserProfile) => {
    setAuthSession(nextSession);
    setUser(nextUser);
    setEditorTarget(null);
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
    setEditorTarget(null);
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

  const editingMateri =
    editorTarget?.mode === 'edit' && editorTarget.moduleType === 'materi'
      ? masterMateriList.find((m) => m.id === editorTarget.itemId)
      : undefined;
  const editingKegiatan =
    editorTarget?.mode === 'edit' && editorTarget.moduleType === 'kegiatan'
      ? masterKegiatanList.find((k) => k.id === editorTarget.itemId)
      : undefined;
  const editingLabTask =
    editorTarget?.mode === 'edit' && editorTarget.moduleType === 'lab'
      ? masterLabTasks.find((t) => t.id === editorTarget.itemId)
      : undefined;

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

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24">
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
            selectedKegiatanId={selectedKegiatanId}
            onSelectKegiatan={setSelectedKegiatanId}
            onToggleJoin={handleToggleKegiatanJoin}
          />
        )}
        {activeTab === 'lab' && (
          <LabPage
            labView={labView}
            labTasks={activeLabTasks}
            isInstitutionMode={effectiveInstitutionMode}
            institutionName={institution.namaPramukaKhusus}
            soundEnabled={appSettings.soundEnabled}
            onChangeLabView={setLabView}
            onToggleLabTask={handleToggleLabTask}
          />
        )}
        {activeTab === 'materi' && (
          <MateriPage
            activeSubTab={materiSubTab}
            onSelectSubTab={setMateriSubTab}
            materiList={activeMateriList}
            folders={materiFolders}
            skuList={skuList}
            selectedMateriId={selectedMateriId}
            onSelectMateri={setSelectedMateriId}
            onToggleMateriComplete={handleToggleMateriComplete}
            onToggleSku={handleToggleSku}
          />
        )}
        {activeTab === 'profil' &&
          (isAdminViewOpen && isPembina ? (
            editorTarget ? (
              <ContentEditorPage
                key={`${editorTarget.mode}-${editorTarget.moduleType}-${editorTarget.itemId || 'new'}`}
                target={editorTarget}
                existingMateri={editingMateri}
                existingKegiatan={editingKegiatan}
                existingLabTask={editingLabTask}
                folders={materiFolders}
                onSave={handleSaveEditorContent}
                onCancel={() => setEditorTarget(null)}
              />
            ) : (
              <AdminDashboardPage
                institution={institution}
                materiList={masterMateriList}
                kegiatanList={masterKegiatanList}
                labTasks={masterLabTasks}
                folders={materiFolders}
                activeSection={adminSectionTab}
                externalNotice={adminNotice}
                onChangeSection={setAdminSectionTab}
                onUpdateInstitution={handleUpdateInstitution}
                onCreateFolder={handleCreateFolder}
                onDeleteFolder={handleDeleteFolder}
                onPublishMateri={handlePublishMateri}
                onOpenEditor={setEditorTarget}
                onDeleteContent={handleDeleteContent}
                onBackToProfile={() => setIsAdminViewOpen(false)}
              />
            )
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
                  setEditorTarget(null);
                  setIsAdminViewOpen(true);
                }
              }}
              onActivateInstitution={handleActivateInstitution}
              onExitInstitution={() => setIsInstitutionMode(false)}
              onLogout={handleLogout}
            />
          ))}
      </main>

      {/* Gelembung Live Chat hanya muncul di Pramuka Khusus (kode pembina valid) */}
      {effectiveInstitutionMode && (
        <FloatingLiveChat
          isInstitutionMode={effectiveInstitutionMode}
          user={user}
          institution={institution}
          kegiatanList={activeKegiatanList}
          materiList={activeMateriList}
          messages={chatMessages}
          onChangeMessages={setChatMessages}
        />
      )}

      <BottomNav
        activeTab={activeTab}
        isInstitutionMode={effectiveInstitutionMode}
        onSelectTab={handleSelectTab}
      />
    </div>
  );
}
