export type TabKey = 'beranda' | 'kegiatan' | 'lab' | 'materi' | 'profil';

export type MateriSubTab = 'materi' | 'sku';

export type LabToolKey = 'kompas' | 'sandi' | 'p3k' | 'semaphore' | 'morse';

export type UserRole = 'anggota' | 'pembina';

export type MateriCategory =
  | 'Kepramukaan'
  | 'Pioneering & Sandi'
  | 'Kesehatan & Survival';

export type KegiatanStatus = 'Terjadwal' | 'Wajib' | 'Selesai';

export interface GudepProfile {
  nomorGudep: string;
  namaPangkalan: string;
  kota: string;
}

export interface UserProfile {
  name: string;
  regu: string;
  golongan: string;
  tahap: string;
  role: UserRole;
  avatarUrl?: string;
}

export interface DailyCheckinState {
  streak: number;
  points: number;
  lastCheckinDate: string | null;
  weeklyDates: string[];
}

export interface MateriItem {
  id: string;
  title: string;
  category: MateriCategory;
  duration: string;
  summary: string;
  points: string[];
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
  joined: boolean;
}

export interface P3kScenario {
  id: string;
  title: string;
  urgency: string;
  steps: string[];
  warning: string;
}
