import {
  ArrowLeft,
  BookOpen,
  Building2,
  CalendarDays,
  Check,
  Cloud,
  CloudOff,
  Compass,
  Copy,
  FilePlus2,
  Folder,
  FolderOpen,
  FolderPlus,
  Pencil,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { getDocumentTypeVisual } from '../components/DocumentPreviewViewer';
import {
  ContentModuleType,
  EditorTarget,
  InstitutionConfig,
  KegiatanItem,
  LabTaskItem,
  MateriFolder,
  MateriItem,
  MateriSourceType,
} from '../types/scout';
import { getShareableBrowserLoginUrl, isEmbeddedWebView } from '../utils/cloudSync';
import { formatFileSize } from '../utils/fileStorage';
import { normalizePinAkses } from '../utils/institutionAuth';
import { stripHtmlToText } from '../utils/richContent';

export type AdminSectionTab = 'materi' | 'kegiatan' | 'lab' | 'lembaga';

export interface CreateInstitutionPayload {
  namaPramukaKhusus: string;
  namaGudep?: string;
  nomorGudep?: string;
  kota?: string;
  namaPembina?: string;
  catatanPembina?: string;
  pinAkses: string;
}

interface AdminDashboardPageProps {
  institution: InstitutionConfig;
  institutions: InstitutionConfig[];
  managedScope: 'umum' | string;
  materiList: MateriItem[];
  kegiatanList: KegiatanItem[];
  labTasks: LabTaskItem[];
  folders: MateriFolder[];
  activeSection: AdminSectionTab;
  externalNotice?: string;
  cloudConnected: boolean;
  cloudUserEmail?: string | null;
  isCloudSyncing?: boolean;
  onConnectCloudGoogle: () => Promise<void> | void;
  onManualSyncCloud: () => Promise<void> | void;
  onChangeSection: (section: AdminSectionTab) => void;
  onChangeManagedScope: (scope: 'umum' | string) => void;
  onUpdateInstitution: (updated: InstitutionConfig) => void;
  onCreateInstitution: (payload: CreateInstitutionPayload) => void;
  onCreateFolder: (name: string, description?: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onPublishMateri: (id: string) => void;
  onOpenEditor: (target: EditorTarget) => void;
  onDeleteContent: (moduleType: ContentModuleType, id: string) => void;
  onBackToProfile: () => void;
}

function getSourceBadge(id: string): { label: string; tone: string } {
  if (id.startsWith('inst-')) {
    return {
      label: 'Lembaga',
      tone: 'bg-cokelat/12 dark:bg-[#E8C597]/15 text-cokelat dark:text-[#E8C597]',
    };
  }
  if (id.startsWith('custom-')) {
    return {
      label: 'Baru',
      tone: 'bg-hijau/15 text-hijau dark:text-[#81C784]',
    };
  }
  return {
    label: 'Bawaan',
    tone: 'bg-khaki/25 dark:bg-[#3E2D26] text-cokelat/85 dark:text-[#D9C7BF]',
  };
}

function renderMateriTypeBadge(item: MateriItem) {
  const source: MateriSourceType = item.sourceType || 'manual';
  if (source === 'manual') {
    return {
      icon: Pencil,
      label: 'Ditulis langsung oleh Pembina',
      color: 'text-cokelat dark:text-[#E8C597]',
      bg: 'bg-cokelat/10 dark:bg-[#E8C597]/15',
    };
  }
  const vis = getDocumentTypeVisual(source);
  return {
    icon: vis.icon,
    label: `${vis.label}${
      item.fileMeta ? ` · ${formatFileSize(item.fileMeta.fileSize)}` : ''
    }`,
    color: vis.iconColor,
    bg: vis.bgTone,
  };
}

function toDatetimeLocalValue(iso: string): string {
  const parsed = Date.parse(iso);
  const d = Number.isNaN(parsed)
    ? new Date(Date.now() + 24 * 60 * 60 * 1000)
    : new Date(parsed);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function AdminDashboardPage({
  institution,
  institutions,
  managedScope,
  materiList,
  kegiatanList,
  labTasks,
  folders,
  activeSection,
  externalNotice,
  cloudConnected,
  cloudUserEmail,
  isCloudSyncing = false,
  onConnectCloudGoogle,
  onManualSyncCloud,
  onChangeSection,
  onChangeManagedScope,
  onUpdateInstitution,
  onCreateInstitution,
  onCreateFolder,
  onDeleteFolder,
  onPublishMateri,
  onOpenEditor,
  onDeleteContent,
  onBackToProfile,
}: AdminDashboardPageProps) {
  const [notice, setNotice] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  // Pengelolaan Folder Materi
  const [openFolderId, setOpenFolderId] = useState<string | null>(null);
  const [showFolderForm, setShowFolderForm] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderDesc, setNewFolderDesc] = useState('');

  // Form tambah Komunitas / Gugus Depan Pramuka Khusus baru
  const [showNewInstForm, setShowNewInstForm] = useState(false);
  const [newInstName, setNewInstName] = useState('');
  const [newInstPin, setNewInstPin] = useState('');
  const [newInstPembina, setNewInstPembina] = useState('');
  const [newInstCatatan, setNewInstCatatan] = useState('');
  const [newInstGudep, setNewInstGudep] = useState('');
  const [newInstNomor, setNewInstNomor] = useState('');
  const [newInstKota, setNewInstKota] = useState('');
  const [copiedPair, setCopiedPair] = useState(false);
  const [copiedChromeLink, setCopiedChromeLink] = useState(false);
  const inWebView = isEmbeddedWebView();

  // Pengaturan Komunitas, PIN & Pengumuman Khusus
  const [namaPramukaKhusus, setNamaPramukaKhusus] = useState(institution.namaPramukaKhusus);
  const [namaPembina, setNamaPembina] = useState(institution.namaPembina || '');
  const [catatanPembina, setCatatanPembina] = useState(institution.catatanPembina || '');
  const [namaGudep, setNamaGudep] = useState(institution.namaGudep);
  const [nomorGudep, setNomorGudep] = useState(institution.nomorGudep);
  const [kota, setKota] = useState(institution.kota);
  const [pinAkses, setPinAkses] = useState(institution.pinAkses);
  const [pengumumanJudul, setPengumumanJudul] = useState(
    institution.pengumumanJudul || 'Pengumuman Khusus Pembina'
  );
  const [pengumumanIsi, setPengumumanIsi] = useState(institution.pengumumanIsi || '');
  const [pengumumanExpiresAt, setPengumumanExpiresAt] = useState(() =>
    toDatetimeLocalValue(institution.pengumumanExpiresAt)
  );
  const [accessExpiresAt, setAccessExpiresAt] = useState(() =>
    toDatetimeLocalValue(
      institution.accessExpiresAt ||
        new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
    )
  );

  useEffect(() => {
    setNamaPramukaKhusus(institution.namaPramukaKhusus);
    setNamaPembina(institution.namaPembina || '');
    setCatatanPembina(institution.catatanPembina || '');
    setNamaGudep(institution.namaGudep);
    setNomorGudep(institution.nomorGudep);
    setKota(institution.kota);
    setPinAkses(institution.pinAkses);
    setPengumumanJudul(institution.pengumumanJudul || 'Pengumuman Khusus Pembina');
    setPengumumanIsi(institution.pengumumanIsi || '');
    setPengumumanExpiresAt(toDatetimeLocalValue(institution.pengumumanExpiresAt));
    setAccessExpiresAt(
      toDatetimeLocalValue(
        institution.accessExpiresAt ||
          new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
      )
    );
  }, [institution]);

  useEffect(() => {
    setOpenFolderId(null);
  }, [managedScope]);

  const activeNotice = notice || externalNotice || '';

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 3000);
  };

  const formatLocalInput = (minutesFromNow: number) => {
    const d = new Date(Date.now() + minutesFromNow * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
      d.getHours()
    )}:${pad(d.getMinutes())}`;
  };

  const applyExpiryMinutesFromNow = (minutes: number) => {
    setPengumumanExpiresAt(formatLocalInput(minutes));
  };

  const applyAccessExpiryMinutesFromNow = (minutes: number) => {
    setAccessExpiresAt(formatLocalInput(minutes));
  };

  const handleCreateFolderSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    onCreateFolder(newFolderName.trim(), newFolderDesc.trim());
    setNewFolderName('');
    setNewFolderDesc('');
    setShowFolderForm(false);
    showNotice('Folder materi baru berhasil dibuat.');
  };

  const handleSaveLembaga = (e: FormEvent) => {
    e.preventDefault();
    const parsedExpiry = new Date(pengumumanExpiresAt);
    const nextIsoExpiry = Number.isNaN(parsedExpiry.getTime())
      ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      : parsedExpiry.toISOString();

    const parsedAccessExpiry = new Date(accessExpiresAt);
    const nextIsoAccessExpiry = Number.isNaN(parsedAccessExpiry.getTime())
      ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
      : parsedAccessExpiry.toISOString();

    const cleanPin =
      normalizePinAkses(pinAkses) || normalizePinAkses(institution.pinAkses);
    setPinAkses(cleanPin);

    onUpdateInstitution({
      ...institution,
      namaPramukaKhusus: namaPramukaKhusus.trim() || institution.namaPramukaKhusus,
      namaPembina: namaPembina.trim() || undefined,
      catatanPembina: catatanPembina.trim() || undefined,
      namaGudep: namaGudep.trim() || 'Komunitas Pramuka',
      nomorGudep: nomorGudep.trim() || '-',
      kota: kota.trim() || 'Lintas Wilayah',
      pinAkses: cleanPin,
      pengumumanJudul: pengumumanJudul.trim() || 'Pengumuman Khusus Pembina',
      pengumumanIsi: pengumumanIsi.trim() || institution.pengumumanIsi,
      pengumumanExpiresAt: nextIsoExpiry,
      accessExpiresAt: nextIsoAccessExpiry,
    });
    showNotice('Komunitas Pramuka Khusus & PIN Akses berhasil disimpan dan disinkronkan.');
  };

  const handleCreateInstitutionSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = newInstName.trim();
    const cleanPin = normalizePinAkses(newInstPin);
    if (!cleanName || !cleanPin) return;
    onCreateInstitution({
      namaPramukaKhusus: cleanName,
      namaPembina: newInstPembina.trim() || undefined,
      catatanPembina: newInstCatatan.trim() || undefined,
      namaGudep: newInstGudep.trim() || 'Komunitas Pramuka',
      nomorGudep: newInstNomor.trim() || '-',
      kota: newInstKota.trim() || 'Lintas Wilayah',
      pinAkses: cleanPin,
    });
    setNewInstName('');
    setNewInstPin('');
    setNewInstPembina('');
    setNewInstCatatan('');
    setNewInstGudep('');
    setNewInstNomor('');
    setNewInstKota('');
    setShowNewInstForm(false);
    showNotice(`Komunitas "${cleanName}" berhasil dibuat. Bagikan Nama & PIN kepada anggota.`);
  };

  const handleCopyNamaAndPin = async () => {
    const cleanName = namaPramukaKhusus.trim() || institution.namaPramukaKhusus;
    const cleanPin =
      normalizePinAkses(pinAkses) || normalizePinAkses(institution.pinAkses);
    const shareText = `Akses Pramuka Khusus\nNama Pramuka Khusus: ${cleanName}\nPIN: ${cleanPin}`;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
      }
      setCopiedPair(true);
      showNotice('Nama Pramuka Khusus & PIN berhasil disalin ke papan klip.');
      window.setTimeout(() => setCopiedPair(false), 2200);
    } catch {
      showNotice(`Bagikan manual -> Nama: ${cleanName} | PIN: ${cleanPin}`);
    }
  };

  const query = searchQuery.trim().toLowerCase();

  const filteredMateri = useMemo(() => {
    let base = materiList;
    if (openFolderId) {
      base = base.filter((m) => m.folderId === openFolderId);
    }
    if (!query) return base;
    return base.filter(
      (m) =>
        m.title.toLowerCase().includes(query) ||
        m.category.toLowerCase().includes(query) ||
        (m.fileMeta?.fileName || '').toLowerCase().includes(query)
    );
  }, [materiList, openFolderId, query]);

  const filteredKegiatan = useMemo(
    () =>
      !query
        ? kegiatanList
        : kegiatanList.filter(
            (k) =>
              k.title.toLowerCase().includes(query) ||
              k.category.toLowerCase().includes(query) ||
              k.location.toLowerCase().includes(query)
          ),
    [kegiatanList, query]
  );

  const filteredLab = useMemo(
    () =>
      !query
        ? labTasks
        : labTasks.filter(
            (t) =>
              t.title.toLowerCase().includes(query) ||
              t.tool.toLowerCase().includes(query) ||
              (t.category || '').toLowerCase().includes(query)
          ),
    [labTasks, query]
  );

  const activeFolder = openFolderId
    ? folders.find((f) => f.id === openFolderId) || null
    : null;

  const renderDeleteControls = (
    moduleType: ContentModuleType,
    itemId: string,
    itemTitle: string
  ) => {
    const deleteKey = `${moduleType}:${itemId}`;
    if (confirmDeleteKey === deleteKey) {
      return (
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              onDeleteContent(moduleType, itemId);
              setConfirmDeleteKey(null);
              showNotice(`"${itemTitle}" dihapus dari daftar.`);
            }}
            className="min-h-[38px] px-2.5 rounded-xl bg-merah text-krem text-xs font-semibold hover:bg-merah/90"
          >
            Hapus
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteKey(null)}
            className="min-h-[38px] px-2.5 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-xs font-semibold text-cokelat dark:text-[#F5EFE8]"
          >
            Batal
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={() => setConfirmDeleteKey(deleteKey)}
        aria-label={`Hapus ${itemTitle}`}
        className="min-h-[40px] min-w-[40px] rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-merah hover:bg-merah/10 flex items-center justify-center shrink-0"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header Dasbor Master Pembina */}
      <section className="rounded-2xl bg-cokelat text-krem p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToProfile}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-krem/15 hover:bg-krem/25 text-krem text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kembali ke Profil</span>
          </button>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-merah text-krem text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Master Panel Pembina</span>
          </span>
        </div>

        <div className="space-y-2">
          <div className="space-y-0.5">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-krem">
              Dasbor Kelola Konten ·{' '}
              {managedScope === 'umum' && activeSection !== 'lembaga'
                ? 'Pramuka Umum (Publik)'
                : institution.namaPramukaKhusus}
            </h1>
            <p className="text-xs text-krem/80">
              Setiap kelompok Pramuka Khusus memiliki materi, folder, agenda, chat, dan PIN akses terpisah untuk gugus depannya.
            </p>
          </div>

          {/* Pemilih Lingkungan / Gugus Depan */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <label
              htmlFor="admin-scope-select"
              className="text-xs font-semibold text-krem/85 shrink-0"
            >
              Kelola Lingkungan:
            </label>
            <select
              id="admin-scope-select"
              value={
                activeSection === 'lembaga' && managedScope === 'umum'
                  ? institution.id
                  : managedScope
              }
              onChange={(e) => onChangeManagedScope(e.target.value)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-krem text-cokelat text-xs font-bold"
            >
              {institutions.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  Pramuka Khusus: {inst.namaPramukaKhusus} (PIN: {inst.pinAkses})
                </option>
              ))}
              {activeSection !== 'lembaga' && (
                <option value="umum">Pramuka Umum (Konten Publik/Bawaan)</option>
              )}
            </select>
          </div>

          {/* Status Sinkronisasi Cloud Antar HP Anggota */}
          <div
            className={`rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${
              cloudConnected
                ? 'bg-hijau/25 border border-krem/25 text-krem'
                : 'bg-amber-400/20 border border-amber-300/40 text-krem'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {cloudConnected ? (
                <Cloud className="w-4 h-4 shrink-0 text-krem" aria-hidden="true" />
              ) : (
                <CloudOff className="w-4 h-4 shrink-0 text-amber-200" aria-hidden="true" />
              )}
              <span className="leading-snug">
                {cloudConnected
                  ? `Sinkronisasi Cloud Aktif (${cloudUserEmail || 'Google'}) · Dapat diakses dari HP user lain lintas lembaga & wilayah.`
                  : inWebView
                  ? 'Mode APK/WebView terdeteksi: Hubungkan Akun Google melalui browser Chrome agar tidak dialihkan ke halaman error WebView.'
                  : 'Akun Google Pembina belum terhubung. Hubungkan agar Pramuka Khusus & Sandi tersinkron ke seluruh HP pengguna.'}
              </span>
            </div>
            {cloudConnected ? (
              <button
                type="button"
                disabled={isCloudSyncing}
                onClick={() => void onManualSyncCloud()}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-krem text-cokelat font-semibold flex items-center gap-1.5 shrink-0 disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isCloudSyncing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isCloudSyncing ? 'Menyinkronkan...' : 'Sinkronkan Cloud'}</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {(inWebView || /chrome|webview|diblokir|domain/i.test(activeNotice)) && (
                  <button
                    type="button"
                    onClick={() => {
                      const url = getShareableBrowserLoginUrl();
                      void navigator.clipboard?.writeText(url).catch(() => {});
                      setCopiedChromeLink(true);
                      showNotice(
                        `Link web disalin (${url}). Tempel & buka di Chrome untuk menghubungkan Akun Google.`
                      );
                      window.setTimeout(() => setCopiedChromeLink(false), 3000);
                    }}
                    className={`min-h-[34px] px-3 py-1 rounded-lg font-bold flex items-center gap-1 ${
                      inWebView
                        ? 'bg-[#FBC02D] text-[#3B1A08]'
                        : 'bg-krem/90 text-cokelat'
                    }`}
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{copiedChromeLink ? 'Link Tersalin' : 'Salin Link Chrome'}</span>
                  </button>
                )}
                {!inWebView && (
                  <button
                    type="button"
                    onClick={() => void onConnectCloudGoogle()}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-[#FBC02D] text-[#3B1A08] font-bold"
                  >
                    Hubungkan Akun Google
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
          {[
            {
              id: 'materi' as const,
              label: `Materi (${materiList.length})`,
              icon: BookOpen,
            },
            {
              id: 'kegiatan' as const,
              label: `Kegiatan (${kegiatanList.length})`,
              icon: CalendarDays,
            },
            {
              id: 'lab' as const,
              label: `Tugas Lab (${labTasks.length})`,
              icon: Compass,
            },
            {
              id: 'lembaga' as const,
              label: 'Lembaga & PIN',
              icon: Building2,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setConfirmDeleteKey(null);
                  setSearchQuery('');
                  onChangeSection(tab.id);
                }}
                className={`min-h-[42px] px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-krem text-cokelat'
                    : 'bg-krem/12 text-krem hover:bg-krem/20'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {activeNotice && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs font-semibold flex items-center gap-2 border ${
            /gagal|tidak dapat|diblokir|belum diizinkan/i.test(activeNotice)
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-900 dark:text-amber-200'
              : 'bg-hijau/15 border-hijau/35 text-hijau dark:text-[#81C784]'
          }`}
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{activeNotice}</span>
        </div>
      )}

      {/* PENGELOLAAN FOLDER MATERI */}
      {activeSection === 'materi' && (
        <section className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm sm:text-base font-bold text-cokelat dark:text-[#F5EFE8]">
                Folder Materi Pembina
              </h2>
              <p className="text-xs text-cokelat/70 dark:text-[#B8A39B]">
                Kelompokkan materi per topik dan lihat pratinjau kecil setiap file di dalamnya.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {openFolderId && (
                <button
                  type="button"
                  onClick={() => setOpenFolderId(null)}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-xs font-semibold text-cokelat dark:text-[#F5EFE8]"
                >
                  Lihat Semua Materi
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowFolderForm((v) => !v)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-cokelat text-krem dark:bg-[#E8C597] dark:text-[#241712] text-xs font-semibold flex items-center gap-1.5"
              >
                <FolderPlus className="w-4 h-4" aria-hidden="true" />
                <span>Buat Folder</span>
              </button>
            </div>
          </div>

          {showFolderForm && (
            <form
              onSubmit={handleCreateFolderSubmit}
              className="rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
            >
              <div className="sm:col-span-5">
                <label htmlFor="new-folder-name" className="block text-xs font-medium mb-1">
                  Nama Folder
                </label>
                <input
                  id="new-folder-name"
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Contoh: Modul Persami 2026"
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm"
                  required
                />
              </div>
              <div className="sm:col-span-5">
                <label htmlFor="new-folder-desc" className="block text-xs font-medium mb-1">
                  Keterangan Singkat
                </label>
                <input
                  id="new-folder-desc"
                  type="text"
                  value={newFolderDesc}
                  onChange={(e) => setNewFolderDesc(e.target.value)}
                  placeholder="Contoh: Berkas jadwal & panduan regu"
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-hijau text-krem text-xs font-semibold"
                >
                  Simpan
                </button>
              </div>
            </form>
          )}

          {/* Kartu Daftar Folder dengan Indikasi Jenis File */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {folders.map((folder) => {
              const itemsInFolder = materiList.filter((m) => m.folderId === folder.id);
              const isOpened = openFolderId === folder.id;
              const typesSet = Array.from(
                new Set(itemsInFolder.map((m) => m.sourceType || 'manual'))
              );
              const typeLabels = typesSet.map((t) =>
                t === 'manual' ? 'Manual' : t === 'word' ? 'Word' : t === 'excel' ? 'Excel' : 'PDF'
              );

              return (
                <div
                  key={folder.id}
                  className={`rounded-xl border p-3.5 transition-colors flex flex-col justify-between gap-2.5 ${
                    isOpened
                      ? 'bg-[#FAF3E8] dark:bg-[#2D211B] border-cokelat dark:border-[#E8C597]'
                      : 'bg-krem dark:bg-[#1B1310] border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFolderId(isOpened ? null : folder.id)}
                    className="text-left space-y-1.5 w-full"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-display font-bold text-sm text-cokelat dark:text-[#F5EFE8]">
                        {isOpened ? (
                          <FolderOpen className="w-4 h-4 text-cokelat dark:text-[#E8C597]" />
                        ) : (
                          <Folder className="w-4 h-4 text-cokelat dark:text-[#E8C597]" />
                        )}
                        <span className="truncate">{folder.name}</span>
                      </span>
                      <span className="text-[11px] font-mono font-semibold text-hijau dark:text-[#81C784] shrink-0">
                        {itemsInFolder.length} file
                      </span>
                    </div>

                    {folder.description && (
                      <p className="text-[11px] text-cokelat/70 dark:text-[#B8A39B] truncate">
                        {folder.description}
                      </p>
                    )}

                    {/* Indikasi Jenis File di Dalam Folder */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-cokelat/80 dark:text-[#D9C7BF]">
                      {typesSet.length === 0 ? (
                        <span className="text-cokelat/55 dark:text-[#B8A39B]">Folder masih kosong</span>
                      ) : (
                        <>
                          {typesSet.map((t) => {
                            const vis = getDocumentTypeVisual(t);
                            const TypeIcon = t === 'manual' ? Pencil : vis.icon;
                            return (
                              <span
                                key={t}
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded ${vis.bgTone} ${vis.iconColor}`}
                              >
                                <TypeIcon className="w-3 h-3" aria-hidden="true" />
                                <span className="text-[10px] font-semibold">
                                  {t === 'manual'
                                    ? 'Manual'
                                    : t === 'word'
                                    ? 'Word'
                                    : t === 'excel'
                                    ? 'Excel'
                                    : 'PDF'}
                                </span>
                              </span>
                            );
                          })}
                          <span className="text-[10px] text-cokelat/60 dark:text-[#B8A39B]">
                            ({typeLabels.join(', ')})
                          </span>
                        </>
                      )}
                    </div>
                  </button>

                  {folders.length > 1 && (
                    <div className="flex items-center justify-between pt-1.5 border-t border-khaki/25 dark:border-[#3E2D26] text-[11px]">
                      <span className="text-cokelat/65 dark:text-[#B8A39B]">
                        {isOpened ? 'Pratinjau terbuka di bawah' : 'Ketuk untuk buka folder'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (openFolderId === folder.id) setOpenFolderId(null);
                          onDeleteFolder(folder.id);
                          showNotice(`Folder "${folder.name}" dihapus.`);
                        }}
                        className="text-merah hover:underline font-semibold"
                      >
                        Hapus Folder
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Saat Folder Dibuka: Pratinjau Kecil Setiap File Terlihat Langsung */}
          {activeFolder && (
            <div className="rounded-xl bg-krem/70 dark:bg-[#1B1310] border border-cokelat/30 dark:border-[#E8C597]/30 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-cokelat dark:text-[#F5EFE8] flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-cokelat dark:text-[#E8C597]" />
                  <span>Isi Folder: {activeFolder.name}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setOpenFolderId(null)}
                  className="text-xs font-semibold text-cokelat dark:text-[#E8C597] underline"
                >
                  Tutup Folder
                </button>
              </div>

              {filteredMateri.length === 0 ? (
                <p className="text-xs text-cokelat/65 dark:text-[#B8A39B]">
                  Belum ada file materi di folder ini. Klik Tambah Baru untuk mengisi folder.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredMateri.map((item) => {
                    const typeMeta = renderMateriTypeBadge(item);
                    const TypeIcon = typeMeta.icon;
                    const snippet =
                      stripHtmlToText(item.contentHtml || '') || item.summary;
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-3.5 space-y-2.5 flex flex-col justify-between"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md font-semibold ${typeMeta.bg} ${typeMeta.color}`}>
                              <TypeIcon className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{typeMeta.label}</span>
                            </span>
                            <span
                              className={`font-semibold ${
                                item.isPublished === false
                                  ? 'text-amber-700 dark:text-amber-300'
                                  : 'text-hijau dark:text-[#81C784]'
                              }`}
                            >
                              {item.isPublished === false ? 'Pratinjau' : 'Terbit'}
                            </span>
                          </div>
                          <p className="font-display font-bold text-sm text-cokelat dark:text-[#F5EFE8]">
                            {item.title}
                          </p>
                          {/* Pratinjau kecil isi file */}
                          <div className="rounded-lg bg-krem dark:bg-[#1B1310] border border-khaki/25 dark:border-[#3E2D26] p-2.5 text-xs text-cokelat/80 dark:text-[#D7C4B8] line-clamp-3 leading-relaxed">
                            {snippet}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          {item.isPublished === false ? (
                            <button
                              type="button"
                              onClick={() => {
                                onPublishMateri(item.id);
                                showNotice(`"${item.title}" diterbitkan untuk anggota.`);
                              }}
                              className="min-h-[34px] px-2.5 rounded-lg bg-hijau text-krem text-[11px] font-semibold flex items-center gap-1"
                            >
                              <Send className="w-3 h-3" />
                              <span>Terbitkan</span>
                            </button>
                          ) : (
                            <span className="text-[11px] text-cokelat/60 dark:text-[#B8A39B]">
                              {item.category}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onOpenEditor({
                                mode: 'edit',
                                moduleType: 'materi',
                                itemId: item.id,
                              })
                            }
                            className="min-h-[34px] px-3 rounded-lg bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-xs font-semibold text-cokelat dark:text-[#F5EFE8]"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Pusat Daftar Item Konten (Tanpa Form Menumpuk) */}
      {activeSection !== 'lembaga' && (
        <section className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-khaki/25 dark:border-[#3E2D26] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-cokelat/50 dark:text-[#B8A39B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Cari ${
                  activeSection === 'materi'
                    ? 'materi'
                    : activeSection === 'kegiatan'
                    ? 'kegiatan'
                    : 'tugas lab'
                }...`}
                className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                onOpenEditor({
                  mode: 'create',
                  moduleType: activeSection,
                })
              }
              className="min-h-[42px] px-4 py-2 rounded-xl bg-hijau hover:bg-hijau/90 text-krem text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <FilePlus2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Tambah Baru</span>
            </button>
          </div>

          {/* Daftar Materi (Bawaan + Baru + Unggahan Dokumen) */}
          {activeSection === 'materi' && (
            <div className="divide-y divide-khaki/25 dark:divide-[#3E2D26]">
              {filteredMateri.length === 0 ? (
                <p className="p-6 text-center text-xs text-cokelat/70 dark:text-[#B8A39B]">
                  Tidak ada materi yang sesuai filter.
                </p>
              ) : (
                filteredMateri.map((item) => {
                  const badge = getSourceBadge(item.id);
                  const typeMeta = renderMateriTypeBadge(item);
                  const TypeIcon = typeMeta.icon;
                  const preview =
                    stripHtmlToText(item.contentHtml || '') || item.summary;
                  const folderName = item.folderId
                    ? folders.find((f) => f.id === item.folderId)?.name
                    : null;

                  return (
                    <div
                      key={item.id}
                      className="p-4 flex items-center justify-between gap-3 hover:bg-krem/50 dark:hover:bg-[#1B1310]/50 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`w-10 h-10 rounded-xl ${typeMeta.bg} ${typeMeta.color} flex items-center justify-center shrink-0 mt-0.5`}
                        >
                          <TypeIcon className="w-4 h-4" aria-hidden="true" />
                        </span>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className={`px-2 py-0.5 rounded-md font-semibold ${badge.tone}`}>
                              {badge.label}
                            </span>
                            <span className={`font-semibold ${typeMeta.color}`}>
                              {typeMeta.label}
                            </span>
                            {item.isPublished === false && (
                              <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-800 dark:text-amber-300 font-semibold">
                                Simpan Pratinjau
                              </span>
                            )}
                            {folderName && (
                              <span className="text-cokelat/65 dark:text-[#B8A39B]">
                                · Folder: {folderName}
                              </span>
                            )}
                          </div>
                          <p className="font-display font-bold text-sm text-cokelat dark:text-[#F5EFE8] truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-cokelat/70 dark:text-[#B8A39B] truncate">
                            {item.category} · {preview}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {item.isPublished === false && (
                          <button
                            type="button"
                            onClick={() => {
                              onPublishMateri(item.id);
                              showNotice(`Materi "${item.title}" diterbitkan ke anggota.`);
                            }}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-hijau text-krem text-xs font-semibold flex items-center gap-1"
                          >
                            <Send className="w-3.5 h-3.5" aria-hidden="true" />
                            <span className="hidden sm:inline">Terbitkan</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            onOpenEditor({
                              mode: 'edit',
                              moduleType: 'materi',
                              itemId: item.id,
                            })
                          }
                          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-xs font-semibold text-cokelat dark:text-[#F5EFE8] flex items-center gap-1.5"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        {renderDeleteControls('materi', item.id, item.title)}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Daftar Kegiatan (Bawaan + Baru) */}
          {activeSection === 'kegiatan' && (
            <div className="divide-y divide-khaki/25 dark:divide-[#3E2D26]">
              {filteredKegiatan.length === 0 ? (
                <p className="p-6 text-center text-xs text-cokelat/70 dark:text-[#B8A39B]">
                  Tidak ada kegiatan yang sesuai pencarian.
                </p>
              ) : (
                filteredKegiatan.map((item) => {
                  const badge = getSourceBadge(item.id);
                  return (
                    <div
                      key={item.id}
                      className="p-4 flex items-center justify-between gap-3 hover:bg-krem/50 dark:hover:bg-[#1B1310]/50 transition-colors"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className={`px-2 py-0.5 rounded-md font-semibold ${badge.tone}`}>
                            {badge.label}
                          </span>
                          <span
                            className={`font-semibold ${
                              item.status === 'Wajib'
                                ? 'text-merah dark:text-[#F28B82]'
                                : item.status === 'Terjadwal'
                                ? 'text-hijau dark:text-[#81C784]'
                                : 'text-cokelat/60 dark:text-[#B8A39B]'
                            }`}
                          >
                            {item.status} · {item.category}
                          </span>
                        </div>
                        <p className="font-display font-bold text-sm text-cokelat dark:text-[#F5EFE8] truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-cokelat/70 dark:text-[#B8A39B] truncate">
                          {item.date} · {item.time} · {item.location}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenEditor({
                              mode: 'edit',
                              moduleType: 'kegiatan',
                              itemId: item.id,
                            })
                          }
                          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-xs font-semibold text-cokelat dark:text-[#F5EFE8] flex items-center gap-1.5"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        {renderDeleteControls('kegiatan', item.id, item.title)}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Daftar Tugas Lab (Bawaan + Baru) */}
          {activeSection === 'lab' && (
            <div className="divide-y divide-khaki/25 dark:divide-[#3E2D26]">
              {filteredLab.length === 0 ? (
                <p className="p-6 text-center text-xs text-cokelat/70 dark:text-[#B8A39B]">
                  Tidak ada tugas lab yang sesuai pencarian.
                </p>
              ) : (
                filteredLab.map((task) => {
                  const badge = getSourceBadge(task.id);
                  const preview =
                    stripHtmlToText(task.contentHtml || '') || task.instruction;
                  return (
                    <div
                      key={task.id}
                      className="p-4 flex items-center justify-between gap-3 hover:bg-krem/50 dark:hover:bg-[#1B1310]/50 transition-colors"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className={`px-2 py-0.5 rounded-md font-semibold ${badge.tone}`}>
                            {badge.label}
                          </span>
                          <span className="font-semibold text-hijau dark:text-[#81C784] uppercase">
                            Alat: {task.tool} · +{task.points} Poin
                          </span>
                        </div>
                        <p className="font-display font-bold text-sm text-cokelat dark:text-[#F5EFE8] truncate">
                          {task.title}
                        </p>
                        <p className="text-xs text-cokelat/70 dark:text-[#B8A39B] truncate">
                          {preview}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenEditor({
                              mode: 'edit',
                              moduleType: 'lab',
                              itemId: task.id,
                            })
                          }
                          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-xs font-semibold text-cokelat dark:text-[#F5EFE8] flex items-center gap-1.5"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        {renderDeleteControls('lab', task.id, task.title)}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </section>
      )}

      {/* Tab Pengaturan Lembaga, Gudep, PIN & Pengumuman */}
      {activeSection === 'lembaga' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-sm sm:text-base font-bold text-cokelat dark:text-[#F5EFE8]">
                  Daftar Gugus Depan / Kelompok Pramuka Khusus ({institutions.length})
                </h2>
                <p className="text-xs text-cokelat/70 dark:text-[#B8A39B]">
                  Pilih kelompok untuk mengubah PIN atau buat kelompok baru agar anggota masuk ke ruang gugus depannya masing-masing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewInstForm((v) => !v)}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-hijau text-krem text-xs font-semibold"
              >
                {showNewInstForm ? 'Tutup Form' : '+ Tambah Komunitas'}
              </button>
            </div>

            {showNewInstForm && (
              <form
                onSubmit={handleCreateInstitutionSubmit}
                className="rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              >
                <input
                  type="text"
                  value={newInstName}
                  onChange={(e) => setNewInstName(e.target.value)}
                  placeholder="Nama Pramuka Khusus * (cth: Ambalan Elang Muda)"
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm"
                  required
                />
                <input
                  type="text"
                  maxLength={64}
                  value={newInstPin}
                  onChange={(e) => setNewInstPin(e.target.value)}
                  placeholder="PIN Akses * (spasi ujung dirapikan)"
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm font-mono"
                  required
                />
                <input
                  type="text"
                  value={newInstPembina}
                  onChange={(e) => setNewInstPembina(e.target.value)}
                  placeholder="Nama Pembina / Pengelola (Opsional)"
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm"
                />
                <input
                  type="text"
                  value={newInstCatatan}
                  onChange={(e) => setNewInstCatatan(e.target.value)}
                  placeholder="Catatan Singkat Komunitas (Opsional)"
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm"
                />
                <input
                  type="text"
                  value={newInstGudep}
                  onChange={(e) => setNewInstGudep(e.target.value)}
                  placeholder="Nama Pangkalan / Sekolah (Opsional)"
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newInstNomor}
                    onChange={(e) => setNewInstNomor(e.target.value)}
                    placeholder="No. Gudep (Opsional)"
                    className="w-1/2 min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm font-mono"
                  />
                  <input
                    type="text"
                    value={newInstKota}
                    onChange={(e) => setNewInstKota(e.target.value)}
                    placeholder="Wilayah / Kota (Opsional)"
                    className="w-1/2 min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm"
                  />
                </div>
                <p className="sm:col-span-2 text-[11px] text-cokelat/70 dark:text-[#B8A39B]">
                  Sekolah, nomor gudep, wilayah, dan Gmail bersifat opsional. Anggota mana pun tetap dapat masuk selama Nama Pramuka Khusus &amp; PIN cocok.
                </p>
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 py-1.5 rounded-xl bg-cokelat text-krem dark:bg-[#E8C597] dark:text-[#241712] text-xs font-semibold"
                  >
                    Simpan Komunitas Baru
                  </button>
                </div>
              </form>
            )}

            <div className="flex flex-wrap gap-2">
              {institutions.map((inst) => {
                const selected = inst.id === institution.id;
                return (
                  <button
                    key={inst.id}
                    type="button"
                    onClick={() => onChangeManagedScope(inst.id)}
                    className={`px-3 py-2 rounded-xl border text-left text-xs transition-colors ${
                      selected
                        ? 'bg-cokelat text-krem border-cokelat dark:bg-[#E8C597] dark:text-[#241712]'
                        : 'bg-krem dark:bg-[#1B1310] border-khaki/35 dark:border-[#3E2D26] text-cokelat dark:text-[#F5EFE8]'
                    }`}
                  >
                    <p className="font-bold">{inst.namaPramukaKhusus}</p>
                    <p className="text-[11px] opacity-80 font-mono">
                      PIN: {inst.pinAkses}{inst.namaPembina ? ` · ${inst.namaPembina}` : ''}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={handleSaveLembaga}
            className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-cokelat dark:text-[#F5EFE8]">
                  Komunitas &amp; PIN Akses · {institution.namaPramukaKhusus}
                </h2>
                <p className="text-xs text-cokelat/75 dark:text-[#B8A39B] mt-0.5">
                  Bagikan pasangan Nama Pramuka Khusus &amp; PIN ke anak didik untuk akses lintas perangkat tanpa syarat kesamaan Gmail, sekolah, atau wilayah.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyNamaAndPin()}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] hover:border-cokelat text-xs font-semibold text-cokelat dark:text-[#F5EFE8] flex items-center gap-1.5 shrink-0"
              >
                {copiedPair ? (
                  <Check className="w-3.5 h-3.5 text-hijau" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copiedPair ? 'Nama & PIN Tersalin' : 'Salin Nama & PIN'}</span>
              </button>
            </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="adm-nama-khusus"
                className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1"
              >
                Nama Pramuka Khusus *
              </label>
              <input
                id="adm-nama-khusus"
                type="text"
                value={namaPramukaKhusus}
                onChange={(e) => setNamaPramukaKhusus(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                required
              />
            </div>

            <div>
              <label
                htmlFor="adm-pin-khusus"
                className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1"
              >
                PIN Akses Khusus *
              </label>
              <input
                id="adm-pin-khusus"
                type="text"
                maxLength={64}
                value={pinAkses}
                onChange={(e) => setPinAkses(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm font-mono font-bold text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                required
              />
            </div>

            <div>
              <label
                htmlFor="adm-nama-pembina"
                className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1"
              >
                Nama Pembina / Pengelola (Opsional)
              </label>
              <input
                id="adm-nama-pembina"
                type="text"
                value={namaPembina}
                onChange={(e) => setNamaPembina(e.target.value)}
                placeholder="Contoh: Kakak Budi Santoso"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
              />
            </div>

            <div>
              <label
                htmlFor="adm-catatan-pembina"
                className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1"
              >
                Catatan Singkat Komunitas (Opsional)
              </label>
              <input
                id="adm-catatan-pembina"
                type="text"
                value={catatanPembina}
                onChange={(e) => setCatatanPembina(e.target.value)}
                placeholder="Contoh: Latihan rutin Sabtu pagi"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
              />
            </div>

            <div>
              <label
                htmlFor="adm-nama-gudep"
                className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1"
              >
                Nama Gudep / Pangkalan (Opsional)
              </label>
              <input
                id="adm-nama-gudep"
                type="text"
                value={namaGudep}
                onChange={(e) => setNamaGudep(e.target.value)}
                placeholder="Opsional"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="adm-nomor-gudep"
                  className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1"
                >
                  No. Gudep (Opsional)
                </label>
                <input
                  id="adm-nomor-gudep"
                  type="text"
                  value={nomorGudep}
                  onChange={(e) => setNomorGudep(e.target.value)}
                  placeholder="Opsional"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm font-mono text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                />
              </div>
              <div>
                <label
                  htmlFor="adm-kota"
                  className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1"
                >
                  Wilayah / Kota (Opsional)
                </label>
                <input
                  id="adm-kota"
                  type="text"
                  value={kota}
                  onChange={(e) => setKota(e.target.value)}
                  placeholder="Opsional"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                />
              </div>
            </div>

            <div className="sm:col-span-2 rounded-xl bg-krem/70 dark:bg-[#1B1310] border border-khaki/30 dark:border-[#3E2D26] p-3.5 space-y-2">
              <label
                htmlFor="adm-access-expiry"
                className="block text-xs font-semibold text-cokelat dark:text-[#F5EFE8]"
              >
                Masa Berlaku Akses Anggota (Lintas Lembaga &amp; Wilayah)
              </label>
              <p className="text-[11px] text-cokelat/70 dark:text-[#B8A39B]">
                Setiap user yang mendaftar dari perangkat mana saja diizinkan masuk selama Nama Pramuka Khusus &amp; Sandi benar dan masih dalam masa berlaku ini.
              </p>
              <input
                id="adm-access-expiry"
                type="datetime-local"
                value={accessExpiresAt}
                onChange={(e) => setAccessExpiresAt(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/40 dark:border-[#3E2D26] text-sm font-mono text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                required
              />
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: '1 Menit (Uji)', mins: 1 },
                  { label: '7 Hari', mins: 10080 },
                  { label: '30 Hari', mins: 43200 },
                  { label: '1 Tahun (Aktif)', mins: 525600 },
                  { label: '3 Tahun', mins: 1576800 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyAccessExpiryMinutesFromNow(preset.mins)}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-[11px] font-semibold text-cokelat dark:text-[#F5EFE8] transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2 pt-2 border-t border-khaki/25 dark:border-[#3E2D26] space-y-3">
              <div>
                <h3 className="font-display text-sm font-bold text-cokelat dark:text-[#F5EFE8]">
                  Kartu Pengumuman Khusus Pembina
                </h3>
                <p className="text-xs text-cokelat/70 dark:text-[#B8A39B]">
                  Tampil di paling atas Beranda setelah kode khusus dimasukkan, lalu otomatis hilang melewati batas waktu.
                </p>
              </div>

              <div>
                <label
                  htmlFor="adm-ann-title"
                  className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1"
                >
                  Judul Pengumuman
                </label>
                <input
                  id="adm-ann-title"
                  type="text"
                  value={pengumumanJudul}
                  onChange={(e) => setPengumumanJudul(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="adm-ann-body"
                  className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1"
                >
                  Isi Pengumuman Pembina
                </label>
                <textarea
                  id="adm-ann-body"
                  rows={2}
                  value={pengumumanIsi}
                  onChange={(e) => setPengumumanIsi(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                  required
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="adm-ann-expiry"
                  className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF]"
                >
                  Batas Waktu Tampil Pengumuman
                </label>
                <input
                  id="adm-ann-expiry"
                  type="datetime-local"
                  value={pengumumanExpiresAt}
                  onChange={(e) => setPengumumanExpiresAt(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm font-mono text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                  required
                />
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: '1 Menit (Uji)', mins: 1 },
                    { label: '1 Jam', mins: 60 },
                    { label: '6 Jam', mins: 360 },
                    { label: '24 Jam', mins: 1440 },
                    { label: '3 Hari', mins: 4320 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => applyExpiryMinutesFromNow(preset.mins)}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-[11px] font-semibold text-cokelat dark:text-[#F5EFE8] transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-khaki/25 dark:border-[#3E2D26] flex justify-end">
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-hijau text-krem text-sm font-semibold hover:bg-hijau/90 transition-colors"
            >
              Simpan Pengaturan Lembaga
            </button>
          </div>
        </form>
        </div>
      )}
    </div>
  );
}
