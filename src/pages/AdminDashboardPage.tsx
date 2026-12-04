import {
  ArrowLeft,
  BookOpen,
  Building2,
  CalendarDays,
  Check,
  Compass,
  FilePlus2,
  Pencil,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
  ContentModuleType,
  EditorTarget,
  InstitutionConfig,
  KegiatanItem,
  LabTaskItem,
  MateriItem,
} from '../types/scout';
import { stripHtmlToText } from '../utils/richContent';

export type AdminSectionTab = 'materi' | 'kegiatan' | 'lab' | 'lembaga';

interface AdminDashboardPageProps {
  institution: InstitutionConfig;
  materiList: MateriItem[];
  kegiatanList: KegiatanItem[];
  labTasks: LabTaskItem[];
  activeSection: AdminSectionTab;
  externalNotice?: string;
  onChangeSection: (section: AdminSectionTab) => void;
  onUpdateInstitution: (updated: InstitutionConfig) => void;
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

export function AdminDashboardPage({
  institution,
  materiList,
  kegiatanList,
  labTasks,
  activeSection,
  externalNotice,
  onChangeSection,
  onUpdateInstitution,
  onOpenEditor,
  onDeleteContent,
  onBackToProfile,
}: AdminDashboardPageProps) {
  const [notice, setNotice] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  // Pengaturan Lembaga, PIN & Pengumuman Khusus
  const [namaPramukaKhusus, setNamaPramukaKhusus] = useState(institution.namaPramukaKhusus);
  const [namaGudep, setNamaGudep] = useState(institution.namaGudep);
  const [nomorGudep, setNomorGudep] = useState(institution.nomorGudep);
  const [kota, setKota] = useState(institution.kota);
  const [pinAkses, setPinAkses] = useState(institution.pinAkses);
  const [pengumumanJudul, setPengumumanJudul] = useState(
    institution.pengumumanJudul || 'Pengumuman Khusus Pembina'
  );
  const [pengumumanIsi, setPengumumanIsi] = useState(institution.pengumumanIsi || '');
  const [pengumumanExpiresAt, setPengumumanExpiresAt] = useState(() => {
    const parsed = Date.parse(institution.pengumumanExpiresAt);
    const d = Number.isNaN(parsed)
      ? new Date(Date.now() + 24 * 60 * 60 * 1000)
      : new Date(parsed);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
      d.getHours()
    )}:${pad(d.getMinutes())}`;
  });

  const activeNotice = notice || externalNotice || '';

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 3000);
  };

  const applyExpiryMinutesFromNow = (minutes: number) => {
    const d = new Date(Date.now() + minutes * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    setPengumumanExpiresAt(
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
        d.getHours()
      )}:${pad(d.getMinutes())}`
    );
  };

  const handleSaveLembaga = (e: FormEvent) => {
    e.preventDefault();
    const parsedExpiry = new Date(pengumumanExpiresAt);
    const nextIsoExpiry = Number.isNaN(parsedExpiry.getTime())
      ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      : parsedExpiry.toISOString();

    onUpdateInstitution({
      ...institution,
      namaPramukaKhusus: namaPramukaKhusus.trim() || institution.namaPramukaKhusus,
      namaGudep: namaGudep.trim() || institution.namaGudep,
      nomorGudep: nomorGudep.trim() || institution.nomorGudep,
      kota: kota.trim() || institution.kota,
      pinAkses: pinAkses.trim() || institution.pinAkses,
      pengumumanJudul: pengumumanJudul.trim() || 'Pengumuman Khusus Pembina',
      pengumumanIsi: pengumumanIsi.trim() || institution.pengumumanIsi,
      pengumumanExpiresAt: nextIsoExpiry,
    });
    showNotice('Identitas Gudep, Pengumuman Khusus, dan PIN Akses berhasil disimpan.');
  };

  const query = searchQuery.trim().toLowerCase();

  const filteredMateri = useMemo(
    () =>
      !query
        ? materiList
        : materiList.filter(
            (m) =>
              m.title.toLowerCase().includes(query) ||
              m.category.toLowerCase().includes(query)
          ),
    [materiList, query]
  );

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

        <div className="space-y-0.5">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-krem">
            Dasbor Kelola Konten · {institution.namaPramukaKhusus}
          </h1>
          <p className="text-xs text-krem/80">
            Seluruh konten bawaan maupun konten baru terdaftar di sini. Pilih Edit atau Tambah Baru untuk membuka editor terpadu.
          </p>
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
        <div className="rounded-2xl bg-hijau/15 border border-hijau/35 px-4 py-3 text-xs font-semibold text-hijau dark:text-[#81C784] flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{activeNotice}</span>
        </div>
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

          {/* Daftar Materi (Bawaan + Baru) */}
          {activeSection === 'materi' && (
            <div className="divide-y divide-khaki/25 dark:divide-[#3E2D26]">
              {filteredMateri.length === 0 ? (
                <p className="p-6 text-center text-xs text-cokelat/70 dark:text-[#B8A39B]">
                  Tidak ada materi yang sesuai pencarian.
                </p>
              ) : (
                filteredMateri.map((item) => {
                  const badge = getSourceBadge(item.id);
                  const preview =
                    stripHtmlToText(item.contentHtml || '') || item.summary;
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
                          <span className="font-semibold text-hijau dark:text-[#81C784]">
                            {item.category}
                          </span>
                          <span className="text-cokelat/60 dark:text-[#B8A39B]">
                            · {item.duration}
                          </span>
                        </div>
                        <p className="font-display font-bold text-sm text-cokelat dark:text-[#F5EFE8] truncate">
                          {item.title}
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
        <form
          onSubmit={handleSaveLembaga}
          className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-4"
        >
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-cokelat dark:text-[#F5EFE8]">
              Identitas Lembaga & PIN Akses Pramuka Khusus
            </h2>
            <p className="text-xs text-cokelat/75 dark:text-[#B8A39B] mt-0.5">
              Siswa menggunakan PIN di bawah ini pada menu Sidebar atau Profil untuk membuka tampilan khusus lembaga.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label
                htmlFor="adm-nama-khusus"
                className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1"
              >
                Nama Pramuka Khusus (Identitas Aplikasi Lembaga)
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
                htmlFor="adm-nama-gudep"
                className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1"
              >
                Nama Gudep / Pangkalan
              </label>
              <input
                id="adm-nama-gudep"
                type="text"
                value={namaGudep}
                onChange={(e) => setNamaGudep(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                required
              />
            </div>

            <div>
              <label
                htmlFor="adm-nomor-gudep"
                className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1"
              >
                Nomor Gudep
              </label>
              <input
                id="adm-nomor-gudep"
                type="text"
                value={nomorGudep}
                onChange={(e) => setNomorGudep(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm font-mono text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                required
              />
            </div>

            <div>
              <label
                htmlFor="adm-kota"
                className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1"
              >
                Kota / Kwarcab
              </label>
              <input
                id="adm-kota"
                type="text"
                value={kota}
                onChange={(e) => setKota(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                required
              />
            </div>

            <div>
              <label
                htmlFor="adm-pin-khusus"
                className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1"
              >
                PIN Akses Pramuka Khusus
              </label>
              <input
                id="adm-pin-khusus"
                type="text"
                maxLength={10}
                value={pinAkses}
                onChange={(e) => setPinAkses(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm font-mono font-bold text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                required
              />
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
      )}
    </div>
  );
}
