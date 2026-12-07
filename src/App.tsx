import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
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
  INITIAL_INSTITUTIONS,
  INITIAL_KEGIATAN,
  INITIAL_LAB_TASKS,
  INITIAL_MATERI,
  INITIAL_MATERI_FOLDERS,
  INITIAL_SKU,
  INITIAL_USER_PROFILE,
  isPembinaTingkatan,
} from './data/initialData';
import { auth } from './firebase';
import {
  AdminDashboardPage,
  AdminSectionTab,
  CreateInstitutionPayload,
} from './pages/AdminDashboardPage';
import { BerandaPage } from './pages/BerandaPage';
import { ContentEditorPage, SaveEditorPayload } from './pages/ContentEditorPage';
import { KegiatanPage } from './pages/KegiatanPage';
import { LabPage } from './pages/LabPage';
import { LoginPage } from './pages/LoginPage';
import { MateriPage } from './pages/MateriPage';
import { ProfilPage } from './pages/ProfilPage';
import {
  AccessActivationResult,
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
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  fetchOwnedOrAdminGroupsFromCloud,
  sendGroupChatMessageToCloud,
  signInWithGoogleFirebase,
  signOutFirebase,
  subscribeGroupChatMessages,
  subscribeSpecialPassLive,
  syncSpecialGroupToCloud,
  syncUserAccountToCloud,
  verifyAndFetchSpecialGroupFromCloud,
} from './utils/cloudSync';
import {
  computeNameHash,
  computePassHash,
  getInstitutionRemainingSeconds,
  isInstitutionAccessActive,
  normalizePinAkses,
  validateInstitutionAccess,
} from './utils/institutionAuth';

const STORAGE_KEYS = {
  auth: 'pramuka_digital_auth_v1',
  user: 'pramuka_digital_user_v3',
  gudep: 'pramuka_digital_gudep_v3',
  institutions: 'pramuka_digital_institutions_v3',
  activeInstitutionId: 'pramuka_digital_active_inst_v3',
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

const GENERAL_DEFAULT_IDS = new Set([
  ...INITIAL_MATERI.map((m) => m.id),
  ...INITIAL_KEGIATAN.map((k) => k.id),
  ...INITIAL_LAB_TASKS.map((t) => t.id),
]);

function loadInitialInstitutions(): InstitutionConfig[] {
  const deleted = loadFromStorage<string[]>(STORAGE_KEYS.deletedContent, []);
  const storedList = loadFromStorage<InstitutionConfig[] | null>(
    STORAGE_KEYS.institutions,
    null
  );

  if (storedList && storedList.length > 0) {
    const byId = new Map<string, InstitutionConfig>();
    for (const item of storedList) {
      byId.set(item.id, item);
    }
    for (const def of INITIAL_INSTITUTIONS) {
      if (!byId.has(def.id)) {
        byId.set(def.id, def);
      }
    }
    return Array.from(byId.values()).map((inst) => {
      const def = INITIAL_INSTITUTIONS.find((d) => d.id === inst.id);
      return {
        ...inst,
        accessExpiresAt:
          inst.accessExpiresAt ||
          def?.accessExpiresAt ||
          createFutureIsoTimestamp(24 * 365),
        materi: mergeWithDefaults(inst.materi || [], def?.materi || [], deleted),
        kegiatan: mergeWithDefaults(inst.kegiatan || [], def?.kegiatan || [], deleted),
        labTasks: mergeWithDefaults(inst.labTasks || [], def?.labTasks || [], deleted),
      };
    });
  }

  // Migrasi aman dari penyimpanan lama single-institution tanpa mencampur konten umum bawaan
  const legacySingle = loadFromStorage<Partial<InstitutionConfig> | null>(
    'pramuka_digital_institution_v2',
    null
  );
  if (legacySingle) {
    const primary: InstitutionConfig = {
      ...INITIAL_INSTITUTION_CONFIG,
      ...legacySingle,
      id: INITIAL_INSTITUTION_CONFIG.id,
      pengumumanJudul:
        legacySingle.pengumumanJudul || INITIAL_INSTITUTION_CONFIG.pengumumanJudul,
      pengumumanIsi:
        legacySingle.pengumumanIsi || INITIAL_INSTITUTION_CONFIG.pengumumanIsi,
      pengumumanExpiresAt:
        legacySingle.pengumumanExpiresAt || createFutureIsoTimestamp(24),
      accessExpiresAt:
        legacySingle.accessExpiresAt || createFutureIsoTimestamp(24 * 365),
      materi: mergeWithDefaults(
        (legacySingle.materi || []).filter((m) => !GENERAL_DEFAULT_IDS.has(m.id)),
        INITIAL_INSTITUTION_CONFIG.materi,
        deleted
      ),
      kegiatan: mergeWithDefaults(
        (legacySingle.kegiatan || []).filter((k) => !GENERAL_DEFAULT_IDS.has(k.id)),
        INITIAL_INSTITUTION_CONFIG.kegiatan,
        deleted
      ),
      labTasks: mergeWithDefaults(
        (legacySingle.labTasks || []).filter((t) => !GENERAL_DEFAULT_IDS.has(t.id)),
        INITIAL_INSTITUTION_CONFIG.labTasks,
        deleted
      ),
    };
    return [primary, ...INITIAL_INSTITUTIONS.slice(1)];
  }

  return INITIAL_INSTITUTIONS;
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
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);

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

  const [institutions, setInstitutions] = useState<InstitutionConfig[]>(() =>
    loadInitialInstitutions()
  );

  const [activeInstitutionId, setActiveInstitutionId] = useState<string>(() =>
    loadFromStorage<string>(
      STORAGE_KEYS.activeInstitutionId,
      INITIAL_INSTITUTION_CONFIG.id
    )
  );

  const [adminManagedScope, setAdminManagedScope] = useState<'umum' | string>(
    () => activeInstitutionId
  );

  const activeInstitution = useMemo(
    () =>
      institutions.find((inst) => inst.id === activeInstitutionId) ||
      institutions[0],
    [institutions, activeInstitutionId]
  );

  const adminManagedInstitution = useMemo(
    () =>
      institutions.find((inst) => inst.id === adminManagedScope) ||
      activeInstitution,
    [institutions, adminManagedScope, activeInstitution]
  );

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
    getInstitutionRemainingSeconds(activeInstitution.pengumumanExpiresAt)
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

  const [materiFolders, setMateriFolders] = useState<MateriFolder[]>(() => {
    const stored = loadFromStorage<MateriFolder[]>(
      STORAGE_KEYS.folders,
      INITIAL_MATERI_FOLDERS
    );
    return mergeWithDefaults(stored, INITIAL_MATERI_FOLDERS, []);
  });

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    const stored = loadFromStorage<ChatMessage[] | null>(STORAGE_KEYS.chat, null);
    if (!stored || stored.length === 0) {
      return INITIAL_INSTITUTIONS.flatMap((inst) =>
        createInitialPembinaChatMessages(inst)
      );
    }
    const normalized = stored.map((msg) =>
      msg.institutionId
        ? msg
        : { ...msg, institutionId: INITIAL_INSTITUTION_CONFIG.id }
    );
    return pruneExpiredChatMessages(normalized).kept;
  });

  // Konten terkelola sesuai lingkungan yang sedang dipilih Pembina (Umum atau Gugus Depan tertentu)
  const adminScopedMateriList = useMemo(
    () =>
      adminManagedScope === 'umum'
        ? materiList
        : adminManagedInstitution.materi,
    [adminManagedScope, materiList, adminManagedInstitution.materi]
  );

  const adminScopedKegiatanList = useMemo(
    () =>
      adminManagedScope === 'umum'
        ? kegiatanList
        : adminManagedInstitution.kegiatan,
    [adminManagedScope, kegiatanList, adminManagedInstitution.kegiatan]
  );

  const adminScopedLabTasks = useMemo(
    () =>
      adminManagedScope === 'umum'
        ? labTasks
        : adminManagedInstitution.labTasks,
    [adminManagedScope, labTasks, adminManagedInstitution.labTasks]
  );

  const adminScopedFolders = useMemo(
    () =>
      adminManagedScope === 'umum'
        ? materiFolders.filter((f) => !f.institutionId)
        : materiFolders.filter((f) => f.institutionId === adminManagedInstitution.id),
    [adminManagedScope, materiFolders, adminManagedInstitution.id]
  );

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
    saveToStorage(STORAGE_KEYS.institutions, institutions);
  }, [institutions]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.activeInstitutionId, activeInstitutionId);
  }, [activeInstitutionId]);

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

  // Pantau status autentikasi Firebase dan sinkronkan grup milik Pembina / Admin
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
    });
    return () => unsub();
  }, []);

  const hasSyncedCloudOnLoginRef = useRef<string | null>(null);
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      hasSyncedCloudOnLoginRef.current = null;
      return;
    }
    if (hasSyncedCloudOnLoginRef.current === firebaseUser.uid) return;
    hasSyncedCloudOnLoginRef.current = firebaseUser.uid;

    let cancelled = false;
    (async () => {
      try {
        setIsCloudSyncing(true);
        const { institutions: cloudInsts, folders: cloudFolders } =
          await fetchOwnedOrAdminGroupsFromCloud(firebaseUser);

        if (cancelled) return;

        if (cloudInsts.length > 0) {
          setInstitutions((prev) => {
            const byId = new Map<string, InstitutionConfig>();
            for (const item of prev) byId.set(item.id, item);
            for (const c of cloudInsts) byId.set(c.id, c);
            return Array.from(byId.values());
          });
        } else if (firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL) {
          // Seed satu kali grup bawaan untuk admin agar user lintas HP juga bisa mengujinya dari cloud
          for (const defInst of INITIAL_INSTITUTIONS) {
            const defFolders = INITIAL_MATERI_FOLDERS.filter(
              (f) => f.institutionId === defInst.id
            );
            await syncSpecialGroupToCloud(defInst, defFolders, firebaseUser);
          }
        }

        if (cloudFolders.length > 0) {
          setMateriFolders((prev) => {
            const byId = new Map<string, MateriFolder>();
            for (const f of prev) byId.set(f.id, f);
            for (const cf of cloudFolders) byId.set(cf.id, cf);
            return Array.from(byId.values());
          });
        }
      } catch (err) {
        console.warn('Sinkronisasi awal grup cloud dilewati:', err);
      } finally {
        if (!cancelled) setIsCloudSyncing(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [firebaseUser]);

  // Sinkronisasi Live Chat cloud per grup jika user terautentikasi Firebase
  useEffect(() => {
    const accessOk = isInstitutionAccessActive(activeInstitution);
    if (!isInstitutionMode || !accessOk || !firebaseUser) return;
    const unsub = subscribeGroupChatMessages(activeInstitution.id, (cloudMsgs) => {
      if (cloudMsgs.length === 0) return;
      setChatMessages((prev) => {
        const others = prev.filter((m) => m.institutionId !== activeInstitution.id);
        const localForGroup = prev.filter((m) => m.institutionId === activeInstitution.id);
        const byId = new Map<string, ChatMessage>();
        for (const lm of localForGroup) byId.set(lm.id, lm);
        for (const cm of cloudMsgs) byId.set(cm.id, cm);
        return [...others, ...Array.from(byId.values())];
      });
    });
    return () => unsub();
  }, [isInstitutionMode, activeInstitution, firebaseUser]);

  // Sinkronisasi konten Pramuka Khusus secara live ke seluruh HP anggota yang aktif di komunitas ini
  const lastLiveFingerprintRef = useRef<string>('');
  useEffect(() => {
    const accessOk = isInstitutionAccessActive(activeInstitution);
    if (!isInstitutionMode || !accessOk || !activeInstitution.pinAkses) return;
    const passHash =
      activeInstitution.passHash ||
      computePassHash(activeInstitution.namaPramukaKhusus, activeInstitution.pinAkses);

    const unsub = subscribeSpecialPassLive(
      passHash,
      activeInstitution.pinAkses,
      ({ institution: liveInst, folders: liveFolders }) => {
        const fingerprint = JSON.stringify({
          n: liveInst.namaPramukaKhusus,
          p: liveInst.pengumumanJudul,
          i: liveInst.pengumumanIsi,
          e: liveInst.pengumumanExpiresAt,
          a: liveInst.accessExpiresAt,
          m: liveInst.materi.length,
          k: liveInst.kegiatan.length,
          l: liveInst.labTasks.length,
          f: liveFolders.length,
          mh: liveInst.materi.map((x) => `${x.id}:${x.updatedAt || x.title}`).join(','),
          kh: liveInst.kegiatan.map((x) => `${x.id}:${x.title}:${x.status}`).join(','),
          lh: liveInst.labTasks.map((x) => `${x.id}:${x.title}`).join(','),
        });
        if (lastLiveFingerprintRef.current === fingerprint) return;
        lastLiveFingerprintRef.current = fingerprint;

        setInstitutions((prev) =>
          prev.map((inst) => (inst.id === liveInst.id ? liveInst : inst))
        );
        if (liveFolders.length > 0) {
          setMateriFolders((prev) => {
            const others = prev.filter((f) => f.institutionId !== liveInst.id);
            return [...others, ...liveFolders];
          });
        }
      }
    );

    return () => unsub();
  }, [
    isInstitutionMode,
    activeInstitution.id,
    activeInstitution.passHash,
    activeInstitution.namaPramukaKhusus,
    activeInstitution.pinAkses,
    activeInstitution.accessExpiresAt,
  ]);

  // Timer otomatis mengakhiri tampilan jika masa berlaku akses habis & hitung mundur pengumuman
  useEffect(() => {
    const syncExpiry = () => {
      const secs = getInstitutionRemainingSeconds(activeInstitution.pengumumanExpiresAt);
      setRemainingSeconds(secs);
      if (isInstitutionMode && !isInstitutionAccessActive(activeInstitution)) {
        setIsInstitutionMode(false);
      }
    };

    syncExpiry();
    if (!isInstitutionMode) return;

    const timer = window.setInterval(syncExpiry, 1000);
    return () => window.clearInterval(timer);
  }, [
    isInstitutionMode,
    activeInstitution.pengumumanExpiresAt,
    activeInstitution.accessExpiresAt,
  ]);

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
  const effectiveInstitutionMode =
    isInstitutionMode && isInstitutionAccessActive(activeInstitution);

  // Isolasi penuh: anggota Pramuka Khusus HANYA melihat data milik gugus depannya
  const activeMateriList = effectiveInstitutionMode
    ? activeInstitution.materi
    : materiList;
  const activeKegiatanList = effectiveInstitutionMode
    ? activeInstitution.kegiatan
    : kegiatanList;
  const activeLabTasks = effectiveInstitutionMode
    ? activeInstitution.labTasks
    : labTasks;
  const activeFolders = useMemo(
    () =>
      effectiveInstitutionMode
        ? materiFolders.filter((f) => f.institutionId === activeInstitution.id)
        : materiFolders.filter((f) => !f.institutionId),
    [effectiveInstitutionMode, materiFolders, activeInstitution.id]
  );

  const notifications: NotificationItem[] = useMemo(() => {
    const items: NotificationItem[] = [];
    if (effectiveInstitutionMode) {
      items.push({
        id: 'notif-pembina',
        title: activeInstitution.pengumumanJudul || 'Pengumuman Khusus Pembina',
        detail: activeInstitution.pengumumanIsi,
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
    activeInstitution.pengumumanJudul,
    activeInstitution.pengumumanIsi,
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
      setInstitutions((prev) =>
        prev.map((inst) =>
          inst.id === activeInstitution.id
            ? {
                ...inst,
                materi: inst.materi.map((item) =>
                  item.id === id ? { ...item, completed: !item.completed } : item
                ),
              }
            : inst
        )
      );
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
      setInstitutions((prev) =>
        prev.map((inst) =>
          inst.id === activeInstitution.id
            ? {
                ...inst,
                kegiatan: inst.kegiatan.map((item) =>
                  item.id === id ? { ...item, joined: !item.joined } : item
                ),
              }
            : inst
        )
      );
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
      setInstitutions((prev) =>
        prev.map((inst) =>
          inst.id === activeInstitution.id
            ? {
                ...inst,
                labTasks: inst.labTasks.map((task) =>
                  task.id === id ? { ...task, completed: !task.completed } : task
                ),
              }
            : inst
        )
      );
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

  const syncInstitutionRecordToCloud = useCallback(
    async (
      targetInst: InstitutionConfig,
      foldersSnapshot: MateriFolder[],
      previousPassHash?: string,
      previousNameHash?: string
    ) => {
      const fbUser = auth.currentUser;
      if (!fbUser || !fbUser.emailVerified) return;
      const scopedFolders = foldersSnapshot.filter(
        (f) => f.institutionId === targetInst.id
      );
      try {
        const { passHash: nextHash, nameHash: nextNameHash } =
          await syncSpecialGroupToCloud(
            targetInst,
            scopedFolders,
            fbUser,
            previousPassHash,
            previousNameHash
          );
        setInstitutions((prev) =>
          prev.map((inst) =>
            inst.id === targetInst.id
              ? { ...inst, passHash: nextHash, nameHash: nextNameHash }
              : inst
          )
        );
      } catch (err) {
        console.warn('Gagal menyinkronkan Pramuka Khusus ke cloud:', err);
      }
    },
    []
  );

  const handleUpdateInstitution = (updated: InstitutionConfig) => {
    const prevInst = institutions.find((i) => i.id === updated.id);
    const prevPassHash =
      prevInst?.passHash ||
      (prevInst ? computePassHash(prevInst.namaPramukaKhusus, prevInst.pinAkses) : undefined);
    const prevNameHash =
      prevInst?.nameHash ||
      (prevInst ? computeNameHash(prevInst.namaPramukaKhusus) : undefined);

    const cleanPin = normalizePinAkses(updated.pinAkses);
    const nextPassHash = computePassHash(updated.namaPramukaKhusus, cleanPin);
    const nextNameHash = computeNameHash(updated.namaPramukaKhusus);
    const nextInst: InstitutionConfig = {
      ...updated,
      pinAkses: cleanPin,
      passHash: nextPassHash,
      nameHash: nextNameHash,
    };

    setInstitutions((prev) =>
      prev.map((inst) => (inst.id === nextInst.id ? nextInst : inst))
    );
    if (nextInst.id === activeInstitution.id) {
      setGudep({
        nomorGudep: nextInst.nomorGudep,
        namaPangkalan: nextInst.namaGudep,
        kota: nextInst.kota,
      });
    }
    void syncInstitutionRecordToCloud(
      nextInst,
      materiFolders,
      prevPassHash,
      prevNameHash
    );
  };

  const handleCreateInstitution = (payload: CreateInstitutionPayload) => {
    const newId = `inst-${Date.now()}`;
    const cleanPin = normalizePinAkses(payload.pinAkses);
    const cleanName = payload.namaPramukaKhusus.trim();
    const newInst: InstitutionConfig = {
      id: newId,
      ownerUid: firebaseUser?.uid,
      passHash: computePassHash(cleanName, cleanPin),
      nameHash: computeNameHash(cleanName),
      namaPramukaKhusus: cleanName,
      namaPembina: payload.namaPembina?.trim() || undefined,
      catatanPembina: payload.catatanPembina?.trim() || undefined,
      namaGudep: payload.namaGudep?.trim() || 'Komunitas Pramuka',
      nomorGudep: payload.nomorGudep?.trim() || '-',
      kota: payload.kota?.trim() || 'Lintas Wilayah',
      pinAkses: cleanPin,
      pengumumanJudul: `Pengumuman Pembina ${cleanName}`,
      pengumumanIsi: `Selamat datang di ruang khusus ${cleanName}. Pantau materi, agenda, dan tugas kelompok di sini.`,
      pengumumanExpiresAt: createFutureIsoTimestamp(24),
      accessExpiresAt: createFutureIsoTimestamp(24 * 365),
      materi: [],
      kegiatan: [],
      labTasks: [],
    };
    setInstitutions((prev) => [...prev, newInst]);
    setAdminManagedScope(newId);
    setChatMessages((prev) => [
      ...prev,
      ...createInitialPembinaChatMessages(newInst),
    ]);
    void syncInstitutionRecordToCloud(newInst, materiFolders);
  };

  const handleConnectCloudGoogle = async () => {
    try {
      setIsCloudSyncing(true);
      const fbUser = await signInWithGoogleFirebase();
      await syncUserAccountToCloud(fbUser, {
        ...user,
        email: fbUser.email || user.email,
      });
      for (const inst of institutions) {
        const scopedFolders = materiFolders.filter((f) => f.institutionId === inst.id);
        await syncSpecialGroupToCloud(inst, scopedFolders, fbUser);
      }
      showTempAdminNotice(
        'Akun Google terhubung dan seluruh grup Pramuka Khusus berhasil disinkronkan ke cloud.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('WEBVIEW_AUTH_UNSUPPORTED')) {
        showTempAdminNotice(
          'Login Google tidak dapat dibuka di dalam WebView APK. Klik "Salin Link Chrome" lalu buka link tersebut di browser Chrome untuk menyambungkan Akun Google & sinkronkan cloud.'
        );
      } else if (msg.includes('unauthorized-domain')) {
        showTempAdminNotice(
          'Domain ini belum diizinkan untuk Login Google. Buka versi web resmi di Chrome untuk menghubungkan Akun Google.'
        );
      } else if (msg.includes('popup-blocked')) {
        showTempAdminNotice(
          'Pop-up Google diblokir oleh browser. Izinkan pop-up pada browser lalu klik Hubungkan Akun Google lagi.'
        );
      } else if (msg.includes('popup-closed-by-user')) {
        showTempAdminNotice('Koneksi Google dibatalkan.');
      } else {
        showTempAdminNotice(
          'Gagal menghubungkan Akun Google. Pastikan pop-up browser diizinkan atau buka aplikasi lewat Chrome.'
        );
      }
    } finally {
      setIsCloudSyncing(false);
    }
  };

  const handleManualSyncCloud = async () => {
    const fbUser = auth.currentUser;
    if (!fbUser || !fbUser.emailVerified) {
      await handleConnectCloudGoogle();
      return;
    }
    try {
      setIsCloudSyncing(true);
      for (const inst of institutions) {
        const scopedFolders = materiFolders.filter((f) => f.institutionId === inst.id);
        await syncSpecialGroupToCloud(inst, scopedFolders, fbUser);
      }
      showTempAdminNotice(
        'Semua data Pramuka Khusus & Sandi berhasil disinkronkan ke cloud untuk semua HP anggota.'
      );
    } catch {
      showTempAdminNotice('Gagal menyinkronkan ke cloud. Periksa koneksi internet.');
    } finally {
      setIsCloudSyncing(false);
    }
  };

  const adminNoticeTimerRef = useRef<number | null>(null);
  const showTempAdminNotice = useCallback((msg: string) => {
    setAdminNotice(msg);
    if (adminNoticeTimerRef.current) {
      window.clearTimeout(adminNoticeTimerRef.current);
    }
    adminNoticeTimerRef.current = window.setTimeout(() => {
      setAdminNotice('');
      adminNoticeTimerRef.current = null;
    }, 6500);
  }, []);

  const handleCreateFolder = (name: string, description?: string) => {
    const targetInstId =
      adminManagedScope === 'umum' ? null : adminManagedInstitution.id;
    const folder: MateriFolder = {
      id: `folder-${Date.now()}`,
      name,
      description: description || undefined,
      institutionId: targetInstId,
      createdAt: new Date().toISOString(),
    };
    const nextFolders = [...materiFolders, folder];
    setMateriFolders(nextFolders);
    if (targetInstId) {
      void syncInstitutionRecordToCloud(adminManagedInstitution, nextFolders);
    }
  };

  const handleDeleteFolder = (folderId: string) => {
    const nextFolders = materiFolders.filter((f) => f.id !== folderId);
    setMateriFolders(nextFolders);
    setMateriList((prev) =>
      prev.map((m) => (m.folderId === folderId ? { ...m, folderId: null } : m))
    );
    setInstitutions((prev) => {
      const nextList = prev.map((inst) => ({
        ...inst,
        materi: inst.materi.map((m) =>
          m.folderId === folderId ? { ...m, folderId: null } : m
        ),
      }));
      const changed = nextList.find((inst) => inst.id === adminManagedInstitution.id);
      if (adminManagedScope !== 'umum' && changed) {
        void syncInstitutionRecordToCloud(changed, nextFolders);
      }
      return nextList;
    });
  };

  const handlePublishMateri = (id: string) => {
    const nowIso = new Date().toISOString();
    if (adminManagedScope === 'umum') {
      setMateriList((prev) =>
        prev.map((m) =>
          m.id === id ? { ...m, isPublished: true, updatedAt: nowIso } : m
        )
      );
      return;
    }
    const targetInstId = adminManagedInstitution.id;
    setInstitutions((prev) => {
      const nextList = prev.map((inst) =>
        inst.id === targetInstId
          ? {
              ...inst,
              materi: inst.materi.map((m) =>
                m.id === id ? { ...m, isPublished: true, updatedAt: nowIso } : m
              ),
            }
          : inst
      );
      const updated = nextList.find((inst) => inst.id === targetInstId);
      if (updated) void syncInstitutionRecordToCloud(updated, materiFolders);
      return nextList;
    });
  };

  // Simpan konten dari ContentEditorPage khusus ke lingkup yang sedang dikelola (Umum atau Gugus Depan terpilih)
  const handleSaveEditorContent = (payload: SaveEditorPayload) => {
    const isUmumScope = adminManagedScope === 'umum';
    const targetInstId = adminManagedInstitution.id;

    if (payload.moduleType === 'materi' && payload.materiData) {
      const data = payload.materiData;
      const isDraftPreview = data.isPublished === false;
      if (payload.mode === 'edit' && payload.itemId) {
        const targetId = payload.itemId;
        if (isUmumScope) {
          setMateriList((prev) =>
            prev.map((m) =>
              m.id === targetId
                ? { ...m, ...data, createdAt: m.createdAt || data.createdAt }
                : m
            )
          );
        } else {
          setInstitutions((prev) => {
            const nextList = prev.map((inst) =>
              inst.id === targetInstId
                ? {
                    ...inst,
                    materi: inst.materi.map((m) =>
                      m.id === targetId
                        ? { ...m, ...data, createdAt: m.createdAt || data.createdAt }
                        : m
                    ),
                  }
                : inst
            );
            const updated = nextList.find((inst) => inst.id === targetInstId);
            if (updated) void syncInstitutionRecordToCloud(updated, materiFolders);
            return nextList;
          });
        }
        showTempAdminNotice(
          isDraftPreview
            ? `Pratinjau materi "${data.title}" disimpan (belum diterbitkan).`
            : `Materi "${data.title}" berhasil diperbarui.`
        );
      } else {
        const nowIso = new Date().toISOString();
        const newItem: MateriItem = {
          id: `${isUmumScope ? 'custom-mat' : 'inst-mat'}-${Date.now()}`,
          completed: false,
          createdAt: data.createdAt || nowIso,
          ...data,
        };
        if (isUmumScope) {
          setMateriList((prev) => [newItem, ...prev]);
        } else {
          setInstitutions((prev) => {
            const nextList = prev.map((inst) =>
              inst.id === targetInstId
                ? { ...inst, materi: [newItem, ...inst.materi] }
                : inst
            );
            const updated = nextList.find((inst) => inst.id === targetInstId);
            if (updated) void syncInstitutionRecordToCloud(updated, materiFolders);
            return nextList;
          });
        }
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
        if (isUmumScope) {
          setKegiatanList((prev) =>
            prev.map((k) => (k.id === targetId ? { ...k, ...data } : k))
          );
        } else {
          setInstitutions((prev) => {
            const nextList = prev.map((inst) =>
              inst.id === targetInstId
                ? {
                    ...inst,
                    kegiatan: inst.kegiatan.map((k) =>
                      k.id === targetId ? { ...k, ...data } : k
                    ),
                  }
                : inst
            );
            const updated = nextList.find((inst) => inst.id === targetInstId);
            if (updated) void syncInstitutionRecordToCloud(updated, materiFolders);
            return nextList;
          });
        }
        showTempAdminNotice(`Kegiatan "${data.title}" berhasil diperbarui.`);
      } else {
        const newItem: KegiatanItem = {
          id: `${isUmumScope ? 'custom-keg' : 'inst-keg'}-${Date.now()}`,
          joined: false,
          ...data,
        };
        if (isUmumScope) {
          setKegiatanList((prev) => [newItem, ...prev]);
        } else {
          setInstitutions((prev) => {
            const nextList = prev.map((inst) =>
              inst.id === targetInstId
                ? { ...inst, kegiatan: [newItem, ...inst.kegiatan] }
                : inst
            );
            const updated = nextList.find((inst) => inst.id === targetInstId);
            if (updated) void syncInstitutionRecordToCloud(updated, materiFolders);
            return nextList;
          });
        }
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
        if (isUmumScope) {
          setLabTasks((prev) =>
            prev.map((t) => (t.id === targetId ? { ...t, ...data } : t))
          );
        } else {
          setInstitutions((prev) => {
            const nextList = prev.map((inst) =>
              inst.id === targetInstId
                ? {
                    ...inst,
                    labTasks: inst.labTasks.map((t) =>
                      t.id === targetId ? { ...t, ...data } : t
                    ),
                  }
                : inst
            );
            const updated = nextList.find((inst) => inst.id === targetInstId);
            if (updated) void syncInstitutionRecordToCloud(updated, materiFolders);
            return nextList;
          });
        }
        showTempAdminNotice(`Tugas Lab "${data.title}" berhasil diperbarui.`);
      } else {
        const newItem: LabTaskItem = {
          id: `${isUmumScope ? 'custom-lab' : 'inst-lab'}-${Date.now()}`,
          completed: false,
          ...data,
        };
        if (isUmumScope) {
          setLabTasks((prev) => [newItem, ...prev]);
        } else {
          setInstitutions((prev) => {
            const nextList = prev.map((inst) =>
              inst.id === targetInstId
                ? { ...inst, labTasks: [newItem, ...inst.labTasks] }
                : inst
            );
            const updated = nextList.find((inst) => inst.id === targetInstId);
            if (updated) void syncInstitutionRecordToCloud(updated, materiFolders);
            return nextList;
          });
        }
        showTempAdminNotice(`Tugas Lab baru "${data.title}" berhasil ditambahkan.`);
      }
      setAdminSectionTab('lab');
      setEditorTarget(null);
    }
  };

  const handleDeleteContent = (moduleType: ContentModuleType, id: string) => {
    setDeletedContentIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    const isUmumScope = adminManagedScope === 'umum';
    const targetInstId = adminManagedInstitution.id;

    if (moduleType === 'materi') {
      if (isUmumScope) {
        setMateriList((prev) => prev.filter((m) => m.id !== id));
      } else {
        setInstitutions((prev) => {
          const nextList = prev.map((inst) =>
            inst.id === targetInstId
              ? { ...inst, materi: inst.materi.filter((m) => m.id !== id) }
              : inst
          );
          const updated = nextList.find((inst) => inst.id === targetInstId);
          if (updated) void syncInstitutionRecordToCloud(updated, materiFolders);
          return nextList;
        });
      }
      if (selectedMateriId === id) setSelectedMateriId(null);
    } else if (moduleType === 'kegiatan') {
      if (isUmumScope) {
        setKegiatanList((prev) => prev.filter((k) => k.id !== id));
      } else {
        setInstitutions((prev) => {
          const nextList = prev.map((inst) =>
            inst.id === targetInstId
              ? { ...inst, kegiatan: inst.kegiatan.filter((k) => k.id !== id) }
              : inst
          );
          const updated = nextList.find((inst) => inst.id === targetInstId);
          if (updated) void syncInstitutionRecordToCloud(updated, materiFolders);
          return nextList;
        });
      }
      if (selectedKegiatanId === id) setSelectedKegiatanId(null);
    } else if (moduleType === 'lab') {
      if (isUmumScope) {
        setLabTasks((prev) => prev.filter((t) => t.id !== id));
      } else {
        setInstitutions((prev) => {
          const nextList = prev.map((inst) =>
            inst.id === targetInstId
              ? { ...inst, labTasks: inst.labTasks.filter((t) => t.id !== id) }
              : inst
          );
          const updated = nextList.find((inst) => inst.id === targetInstId);
          if (updated) void syncInstitutionRecordToCloud(updated, materiFolders);
          return nextList;
        });
      }
      if (labView.mode === 'task' && labView.taskId === id) {
        setLabView({ mode: 'grid' });
      }
    }
  };

  const handleActivateInstitution = async (
    namaPramukaKhusus: string,
    pinAkses: string
  ): Promise<AccessActivationResult> => {
    let mergedInstitutions = institutions;
    let cloudStatus: 'found' | 'wrong_pin' | 'not_found' | 'network_error' = 'not_found';
    let cloudWrongPinName = '';

    try {
      const cloudOutcome = await verifyAndFetchSpecialGroupFromCloud(
        namaPramukaKhusus,
        pinAkses,
        user.usernameKakak || user.name
      );
      cloudStatus = cloudOutcome.status;

      if (cloudOutcome.status === 'found') {
        const cloudInst = cloudOutcome.institution;
        mergedInstitutions = [
          cloudInst,
          ...institutions.filter((i) => i.id !== cloudInst.id),
        ];
        setInstitutions(mergedInstitutions);
        if (cloudOutcome.folders.length > 0) {
          setMateriFolders((prev) => {
            const byId = new Map<string, MateriFolder>();
            for (const f of prev) byId.set(f.id, f);
            for (const cf of cloudOutcome.folders) byId.set(cf.id, cf);
            return Array.from(byId.values());
          });
        }
      } else if (cloudOutcome.status === 'wrong_pin') {
        cloudWrongPinName = cloudOutcome.namaPramukaKhusus;
      }
    } catch (err) {
      cloudStatus = 'network_error';
      console.warn('Pengecekan cloud Pramuka Khusus beralih ke cache lokal:', err);
    }

    const check = validateInstitutionAccess(
      mergedInstitutions,
      namaPramukaKhusus,
      pinAkses
    );
    if (!check.result.ok || !check.matchedInstitution) {
      if (cloudStatus === 'wrong_pin' && cloudWrongPinName) {
        return {
          ok: false,
          status: 'invalid',
          errorCode: 'wrong_pin',
          institutionName: cloudWrongPinName,
          message: `❌ PIN salah untuk komunitas "${cloudWrongPinName}". Periksa kembali PIN akses dari Pembina Anda.`,
        };
      }
      if (cloudStatus === 'network_error') {
        return {
          ok: false,
          status: 'invalid',
          errorCode: 'network',
          message:
            '⚠️ Koneksi ke server cloud lambat atau terputus saat mencari komunitas tersebut. Periksa internet lalu coba lagi.',
        };
      }
      return check.result;
    }

    const matched = check.matchedInstitution;
    setActiveInstitutionId(matched.id);
    setAdminManagedScope(matched.id);
    setRemainingSeconds(check.remainingSeconds);
    setIsInstitutionMode(true);
    setNotificationsRead(false);

    const hasScopedChat = chatMessages.some(
      (msg) => msg.institutionId === matched.id
    );
    if (!hasScopedChat) {
      setChatMessages((prev) => [
        ...prev,
        ...createInitialPembinaChatMessages(matched),
      ]);
    }

    setSelectedMateriId(null);
    setSelectedKegiatanId(null);
    setLabView({ mode: 'grid' });
    setActiveTab('beranda');
    setEditorTarget(null);
    setIsAdminViewOpen(false);
    return check.result;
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
    const fbUser = auth.currentUser;
    if (fbUser && fbUser.emailVerified) {
      void syncUserAccountToCloud(fbUser, nextUser);
    }
  };

  const handleLogout = () => {
    void signOutFirebase().catch(() => {});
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
      ? adminScopedMateriList.find((m) => m.id === editorTarget.itemId)
      : undefined;
  const editingKegiatan =
    editorTarget?.mode === 'edit' && editorTarget.moduleType === 'kegiatan'
      ? adminScopedKegiatanList.find((k) => k.id === editorTarget.itemId)
      : undefined;
  const editingLabTask =
    editorTarget?.mode === 'edit' && editorTarget.moduleType === 'lab'
      ? adminScopedLabTasks.find((t) => t.id === editorTarget.itemId)
      : undefined;

  return (
    <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#181210] text-[#4E342E] dark:text-[#F5EFE8] flex flex-col transition-colors">
      <Header
        user={user}
        gudep={gudep}
        institution={activeInstitution}
        isInstitutionMode={effectiveInstitutionMode}
        hasUnreadNotifications={hasUnreadNotifications}
        onOpenMenu={() => setIsSidebarOpen(true)}
        onOpenProfile={() => handleSelectTab('profil')}
      />

      <SidebarMenu
        isOpen={isSidebarOpen}
        user={user}
        institution={activeInstitution}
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
            institution={activeInstitution}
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
            institutionName={activeInstitution.namaPramukaKhusus}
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
            folders={activeFolders}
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
                folders={adminScopedFolders}
                onSave={handleSaveEditorContent}
                onCancel={() => setEditorTarget(null)}
              />
            ) : (
              <AdminDashboardPage
                institution={adminManagedInstitution}
                institutions={institutions}
                managedScope={adminManagedScope}
                materiList={adminScopedMateriList}
                kegiatanList={adminScopedKegiatanList}
                labTasks={adminScopedLabTasks}
                folders={adminScopedFolders}
                activeSection={adminSectionTab}
                externalNotice={adminNotice}
                cloudConnected={Boolean(firebaseUser && firebaseUser.emailVerified)}
                cloudUserEmail={firebaseUser?.email}
                isCloudSyncing={isCloudSyncing}
                onConnectCloudGoogle={handleConnectCloudGoogle}
                onManualSyncCloud={handleManualSyncCloud}
                onChangeSection={setAdminSectionTab}
                onChangeManagedScope={setAdminManagedScope}
                onUpdateInstitution={handleUpdateInstitution}
                onCreateInstitution={handleCreateInstitution}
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
              institution={activeInstitution}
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

      {/* Gelembung Live Chat hanya muncul di Pramuka Khusus & terisolasi per gugus depan */}
      {effectiveInstitutionMode && (
        <FloatingLiveChat
          key={activeInstitution.id}
          isInstitutionMode={effectiveInstitutionMode}
          user={user}
          institution={activeInstitution}
          kegiatanList={activeKegiatanList}
          materiList={activeMateriList}
          messages={chatMessages}
          onChangeMessages={(updater) => {
            setChatMessages((prev) => {
              const next = updater(prev);
              if (auth.currentUser && auth.currentUser.emailVerified && next.length > prev.length) {
                const prevIds = new Set(prev.map((m) => m.id));
                const added = next.filter(
                  (m) => !prevIds.has(m.id) && m.institutionId === activeInstitution.id
                );
                for (const msg of added) {
                  void sendGroupChatMessageToCloud(activeInstitution.id, msg).catch(() => {});
                }
              }
              return next;
            });
          }}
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
