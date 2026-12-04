export type TabKey = 'beranda' | 'kegiatan' | 'lab' | 'materi' | 'profil';

export type MateriSubTab = 'materi' | 'sku';

export type LabToolKey = 'kompas' | 'sandi' | 'p3k' | 'semaphore' | 'morse';

export type TingkatanKey =
  | 'Siaga'
  | 'Penggalang'
  | 'Penegak'
  | 'Pandega'
  | 'Pembina Damping'
  | 'Pembina';

export type UserRole = 'anggota' | 'pembina';

export type LoginMethod = 'google' | 'manual';

export type MateriCategory =
  | 'Kepramukaan'
  | 'Pioneering & Sandi'
  | 'Kesehatan & Survival';

export type KegiatanStatus = 'Terjadwal' | 'Wajib' | 'Selesai';

export interface AuthSession {
  isLoggedIn: boolean;
  hasCompletedBiodata: boolean;
  loginMethod: LoginMethod;
  email: string;
}

export interface GudepProfile {
  nomorGudep: string;
  namaPangkalan: string;
  kota: string;
}

export interface UserProfile {
  name: string;
  usernameKakak: string;
  email: string;
  tingkatan: TingkatanKey;
  asalSekolah: string;
  nomorGudep: string;
  regu: string;
  tahap: string;
  role: UserRole;
  adminPin: string;
  avatarUrl?: string;
}

export interface DailyCheckinState {
  streak: number;
  points: number;
  lastCheckinDate: string | null;
  weeklyDates: string[];
}

export type ContentModuleType = 'materi' | 'kegiatan' | 'lab';

export interface EditorTarget {
  mode: 'create' | 'edit';
  moduleType: ContentModuleType;
  itemId?: string;
}

export type LabViewState =
  | { mode: 'grid' }
  | { mode: 'tool'; tool: LabToolKey }
  | { mode: 'task'; taskId: string };

export interface MateriItem {
  id: string;
  title: string;
  category: MateriCategory | string;
  duration: string;
  summary: string;
  points: string[];
  contentHtml?: string;
  updatedAt?: string;
  completed: boolean;
}

export interface SkuItem {
  id: string;
  number: number;
  title: string;
  category: 'Spiritual' | 'Emosional' | 'Sosial' | 'Intelektual' | 'Fisik';
  requirement: string;
  achieved: boolean;
}

export interface KegiatanItem {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  category: string;
  status: KegiatanStatus;
  contentHtml?: string;
  updatedAt?: string;
  joined: boolean;
}

export interface LabTaskItem {
  id: string;
  title: string;
  tool: LabToolKey;
  category?: string;
  instruction: string;
  points: number;
  contentHtml?: string;
  updatedAt?: string;
  completed: boolean;
}

export type ThemeMode = 'light' | 'dark';

export interface AppSettings {
  theme: ThemeMode;
  soundEnabled: boolean;
  notificationsEnabled: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  timeLabel: string;
  read: boolean;
}

export interface InstitutionConfig {
  namaPramukaKhusus: string;
  namaGudep: string;
  nomorGudep: string;
  kota: string;
  pinAkses: string;
  pengumumanJudul: string;
  pengumumanIsi: string;
  pengumumanExpiresAt: string;
  materi: MateriItem[];
  kegiatan: KegiatanItem[];
  labTasks: LabTaskItem[];
}

export interface P3kScenario {
  id: string;
  title: string;
  urgency: string;
  steps: string[];
  warning: string;
}
