import {
  ArrowLeft,
  BookOpen,
  Building2,
  CalendarDays,
  Check,
  Compass,
  Pencil,
  PlusCircle,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { TOOLBOX_TOOLS } from '../data/initialData';
import {
  InstitutionConfig,
  KegiatanItem,
  KegiatanStatus,
  LabTaskItem,
  LabToolKey,
  MateriCategory,
  MateriItem,
} from '../types/scout';

interface AdminDashboardPageProps {
  institution: InstitutionConfig;
  onUpdateInstitution: (updated: InstitutionConfig) => void;
  onBackToProfile: () => void;
}

type AdminSectionTab = 'lembaga' | 'materi' | 'kegiatan' | 'lab';

const MATERI_CATEGORIES: MateriCategory[] = [
  'Kepramukaan',
  'Pioneering & Sandi',
  'Kesehatan & Survival',
];

const KEGIATAN_STATUSES: KegiatanStatus[] = ['Wajib', 'Terjadwal', 'Selesai'];

export function AdminDashboardPage({
  institution,
  onUpdateInstitution,
  onBackToProfile,
}: AdminDashboardPageProps) {
  const [sectionTab, setSectionTab] = useState<AdminSectionTab>('lembaga');
  const [notice, setNotice] = useState('');

  // 1. Lembaga, PIN & Pengumuman Khusus state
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
    const d = Number.isNaN(parsed) ? new Date(Date.now() + 24 * 60 * 60 * 1000) : new Date(parsed);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });

  // 2. Materi form state (Add / Edit)
  const [editingMateriId, setEditingMateriId] = useState<string | null>(null);
  const [matTitle, setMatTitle] = useState('');
  const [matCategory, setMatCategory] = useState<MateriCategory>('Kepramukaan');
  const [matDuration, setMatDuration] = useState('8 menit baca');
  const [matSummary, setMatSummary] = useState('');
  const [matPoints, setMatPoints] = useState('');

  // 3. Kegiatan form state (Add / Edit)
  const [editingKegiatanId, setEditingKegiatanId] = useState<string | null>(null);
  const [kegTitle, setKegTitle] = useState('');
  const [kegDate, setKegDate] = useState('');
  const [kegTime, setKegTime] = useState('');
  const [kegLocation, setKegLocation] = useState('');
  const [kegCategory, setKegCategory] = useState('Latihan Khusus');
  const [kegStatus, setKegStatus] = useState<KegiatanStatus>('Wajib');

  // 4. Lab Task form state (Add / Edit)
  const [editingLabId, setEditingLabId] = useState<string | null>(null);
  const [labTitle, setLabTitle] = useState('');
  const [labTool, setLabTool] = useState<LabToolKey>('kompas');
  const [labInstruction, setLabInstruction] = useState('');
  const [labPoints, setLabPoints] = useState(20);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 3000);
  };

  const applyExpiryMinutesFromNow = (minutes: number) => {
    const d = new Date(Date.now() + minutes * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    setPengumumanExpiresAt(
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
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

  const resetMateriForm = () => {
    setEditingMateriId(null);
    setMatTitle('');
    setMatCategory('Kepramukaan');
    setMatDuration('8 menit baca');
    setMatSummary('');
    setMatPoints('');
  };

  const handleSaveMateri = (e: FormEvent) => {
    e.preventDefault();
    if (!matTitle.trim() || !matSummary.trim()) return;
    const parsedPoints = matPoints
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    if (editingMateriId) {
      const updatedList = institution.materi.map((item) =>
        item.id === editingMateriId
          ? {
              ...item,
              title: matTitle.trim(),
              category: matCategory,
              duration: matDuration.trim() || '8 menit baca',
              summary: matSummary.trim(),
              points: parsedPoints.length > 0 ? parsedPoints : item.points,
            }
          : item
      );
      onUpdateInstitution({ ...institution, materi: updatedList });
      showNotice('Materi lembaga diperbarui.');
    } else {
      const newMateri: MateriItem = {
        id: `inst-mat-${Date.now()}`,
        title: matTitle.trim(),
        category: matCategory,
        duration: matDuration.trim() || '8 menit baca',
        summary: matSummary.trim(),
        points:
          parsedPoints.length > 0
            ? parsedPoints
            : ['Materi khusus disusun oleh Pembina Gudep.'],
        completed: false,
      };
      onUpdateInstitution({
        ...institution,
        materi: [newMateri, ...institution.materi],
      });
      showNotice('Materi baru ditambahkan.');
    }
    resetMateriForm();
  };

  const handleStartEditMateri = (item: MateriItem) => {
    setEditingMateriId(item.id);
    setMatTitle(item.title);
    setMatCategory(item.category);
    setMatDuration(item.duration);
    setMatSummary(item.summary);
    setMatPoints(item.points.join('\n'));
  };

  const handleDeleteMateri = (id: string) => {
    onUpdateInstitution({
      ...institution,
      materi: institution.materi.filter((m) => m.id !== id),
    });
    if (editingMateriId === id) resetMateriForm();
    showNotice('Materi dihapus.');
  };

  const resetKegiatanForm = () => {
    setEditingKegiatanId(null);
    setKegTitle('');
    setKegDate('');
    setKegTime('');
    setKegLocation('');
    setKegCategory('Latihan Khusus');
    setKegStatus('Wajib');
  };

  const handleSaveKegiatan = (e: FormEvent) => {
    e.preventDefault();
    if (!kegTitle.trim() || !kegDate.trim() || !kegLocation.trim()) return;

    if (editingKegiatanId) {
      const updatedList = institution.kegiatan.map((item) =>
        item.id === editingKegiatanId
          ? {
              ...item,
              title: kegTitle.trim(),
              date: kegDate.trim(),
              time: kegTime.trim() || '14.30 WIB',
              location: kegLocation.trim(),
              category: kegCategory.trim() || 'Latihan Khusus',
              status: kegStatus,
            }
          : item
      );
      onUpdateInstitution({ ...institution, kegiatan: updatedList });
      showNotice('Kegiatan lembaga diperbarui.');
    } else {
      const newKegiatan: KegiatanItem = {
        id: `inst-keg-${Date.now()}`,
        title: kegTitle.trim(),
        date: kegDate.trim(),
        time: kegTime.trim() || '14.30 WIB',
        location: kegLocation.trim(),
        category: kegCategory.trim() || 'Latihan Khusus',
        status: kegStatus,
        joined: false,
      };
      onUpdateInstitution({
        ...institution,
        kegiatan: [newKegiatan, ...institution.kegiatan],
      });
      showNotice('Kegiatan baru ditambahkan.');
    }
    resetKegiatanForm();
  };

  const handleStartEditKegiatan = (item: KegiatanItem) => {
    setEditingKegiatanId(item.id);
    setKegTitle(item.title);
    setKegDate(item.date);
    setKegTime(item.time);
    setKegLocation(item.location);
    setKegCategory(item.category);
    setKegStatus(item.status);
  };

  const handleDeleteKegiatan = (id: string) => {
    onUpdateInstitution({
      ...institution,
      kegiatan: institution.kegiatan.filter((k) => k.id !== id),
    });
    if (editingKegiatanId === id) resetKegiatanForm();
    showNotice('Kegiatan dihapus.');
  };

  const resetLabForm = () => {
    setEditingLabId(null);
    setLabTitle('');
    setLabTool('kompas');
    setLabInstruction('');
    setLabPoints(20);
  };

  const handleSaveLabTask = (e: FormEvent) => {
    e.preventDefault();
    if (!labTitle.trim() || !labInstruction.trim()) return;

    if (editingLabId) {
      const updatedList = institution.labTasks.map((item) =>
        item.id === editingLabId
          ? {
              ...item,
              title: labTitle.trim(),
              tool: labTool,
              instruction: labInstruction.trim(),
              points: Math.max(5, Number(labPoints) || 10),
            }
          : item
      );
      onUpdateInstitution({ ...institution, labTasks: updatedList });
      showNotice('Tugas Lab diperbarui.');
    } else {
      const newTask: LabTaskItem = {
        id: `inst-lab-${Date.now()}`,
        title: labTitle.trim(),
        tool: labTool,
        instruction: labInstruction.trim(),
        points: Math.max(5, Number(labPoints) || 10),
        completed: false,
      };
      onUpdateInstitution({
        ...institution,
        labTasks: [newTask, ...institution.labTasks],
      });
      showNotice('Tugas Lab baru ditambahkan.');
    }
    resetLabForm();
  };

  const handleStartEditLab = (item: LabTaskItem) => {
    setEditingLabId(item.id);
    setLabTitle(item.title);
    setLabTool(item.tool);
    setLabInstruction(item.instruction);
    setLabPoints(item.points);
  };

  const handleDeleteLab = (id: string) => {
    onUpdateInstitution({
      ...institution,
      labTasks: institution.labTasks.filter((t) => t.id !== id),
    });
    if (editingLabId === id) resetLabForm();
    showNotice('Tugas Lab dihapus.');
  };

  return (
    <div className="space-y-4">
      {/* Header Halaman Terpisah Dashboard Admin */}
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
            <span>Dashboard Admin Pembina</span>
          </span>
        </div>

        <div className="space-y-0.5">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-krem">
            {institution.namaPramukaKhusus}
          </h1>
          <p className="text-xs text-krem/80">
            Gudep {institution.nomorGudep} · {institution.namaGudep} · PIN Akses Khusus:{' '}
            <span className="font-mono font-bold text-krem">{institution.pinAkses}</span>
          </p>
        </div>

        <div className="grid grid-cols-4 gap-1.5 pt-1">
          {[
            { id: 'lembaga' as const, label: 'Lembaga', icon: Building2 },
            { id: 'materi' as const, label: 'Materi', icon: BookOpen },
            { id: 'kegiatan' as const, label: 'Kegiatan', icon: CalendarDays },
            { id: 'lab' as const, label: 'Tugas Lab', icon: Compass },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = sectionTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSectionTab(tab.id)}
                className={`min-h-[42px] px-2 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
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

      {notice && (
        <div className="rounded-2xl bg-hijau/15 border border-hijau/35 px-4 py-3 text-xs font-semibold text-hijau flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {/* Tab 1: Pengaturan Lembaga, Gudep & PIN */}
      {sectionTab === 'lembaga' && (
        <form
          onSubmit={handleSaveLembaga}
          className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-4"
        >
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-cokelat">
              Identitas Lembaga & PIN Akses Pramuka Khusus
            </h2>
            <p className="text-xs text-cokelat/75 dark:text-[#B8A39B] mt-0.5">
              Siswa menggunakan PIN di bawah ini pada menu Profil untuk masuk ke aplikasi khusus lembaga Anda.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="adm-nama-khusus" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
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
              <label htmlFor="adm-nama-gudep" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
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
              <label htmlFor="adm-nomor-gudep" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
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
              <label htmlFor="adm-kota" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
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
              <label htmlFor="adm-pin-khusus" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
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

            <div className="sm:col-span-2 pt-2 border-t border-khaki/25 space-y-3">
              <div>
                <h3 className="font-display text-sm font-bold text-cokelat">
                  Kartu Pengumuman Khusus Pembina
                </h3>
                <p className="text-xs text-cokelat/70 dark:text-[#B8A39B]">
                  Tampil di paling atas Beranda setelah kode khusus dimasukkan, lalu otomatis hilang melewati batas waktu.
                </p>
              </div>

              <div>
                <label htmlFor="adm-ann-title" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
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
                <label htmlFor="adm-ann-body" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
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
                <label htmlFor="adm-ann-expiry" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF]">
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

          <div className="pt-2 border-t border-khaki/25 flex justify-end">
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-hijau text-krem text-sm font-semibold hover:bg-hijau/90 transition-colors"
            >
              Simpan Pengaturan Lembaga
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Edit & Tambah Materi */}
      {sectionTab === 'materi' && (
        <div className="space-y-4">
          <form
            onSubmit={handleSaveMateri}
            className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-cokelat flex items-center gap-2">
                <PlusCircle className="w-4 h-4 text-hijau" aria-hidden="true" />
                <span>{editingMateriId ? 'Edit Materi Lembaga' : 'Tambah Materi Lembaga'}</span>
              </h2>
              {editingMateriId && (
                <button
                  type="button"
                  onClick={resetMateriForm}
                  className="text-xs font-semibold text-merah underline"
                >
                  Batal Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="adm-mat-title" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
                  Judul Materi
                </label>
                <input
                  id="adm-mat-title"
                  type="text"
                  value={matTitle}
                  onChange={(e) => setMatTitle(e.target.value)}
                  placeholder="Contoh: Peraturan Baris-Berbaris Khusus"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8]"
                  required
                />
              </div>

              <div>
                <label htmlFor="adm-mat-cat" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
                  Kategori
                </label>
                <select
                  id="adm-mat-cat"
                  value={matCategory}
                  onChange={(e) => setMatCategory(e.target.value as MateriCategory)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8]"
                >
                  {MATERI_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="adm-mat-dur" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
                  Durasi
                </label>
                <input
                  id="adm-mat-dur"
                  type="text"
                  value={matDuration}
                  onChange={(e) => setMatDuration(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="adm-mat-sum" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
                  Ringkasan Materi
                </label>
                <textarea
                  id="adm-mat-sum"
                  rows={2}
                  value={matSummary}
                  onChange={(e) => setMatSummary(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8]"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="adm-mat-pts" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
                  Poin Materi (satu per baris)
                </label>
                <textarea
                  id="adm-mat-pts"
                  rows={2}
                  value={matPoints}
                  onChange={(e) => setMatPoints(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8]"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-hijau text-krem text-xs sm:text-sm font-semibold hover:bg-hijau/90"
              >
                {editingMateriId ? 'Simpan Perubahan Materi' : 'Tambah Materi'}
              </button>
            </div>
          </form>

          <div className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] divide-y divide-khaki/25 dark:divide-[#3E2D26]">
            {institution.materi.map((item) => (
              <div key={item.id} className="p-4 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs text-hijau font-medium">
                    {item.category} · {item.duration}
                  </p>
                  <p className="font-display font-bold text-sm text-cokelat dark:text-[#F5EFE8]">{item.title}</p>
                  <p className="text-xs text-cokelat/75 dark:text-[#B8A39B]">{item.summary}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleStartEditMateri(item)}
                    aria-label={`Edit ${item.title}`}
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-cokelat dark:text-[#F5EFE8] hover:bg-khaki/20 flex items-center justify-center"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteMateri(item.id)}
                    aria-label={`Hapus ${item.title}`}
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-merah hover:bg-merah/10 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Edit & Tambah Kegiatan */}
      {sectionTab === 'kegiatan' && (
        <div className="space-y-4">
          <form
            onSubmit={handleSaveKegiatan}
            className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-cokelat flex items-center gap-2">
                <PlusCircle className="w-4 h-4 text-hijau" aria-hidden="true" />
                <span>{editingKegiatanId ? 'Edit Kegiatan Lembaga' : 'Tambah Kegiatan Lembaga'}</span>
              </h2>
              {editingKegiatanId && (
                <button
                  type="button"
                  onClick={resetKegiatanForm}
                  className="text-xs font-semibold text-merah underline"
                >
                  Batal Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="adm-keg-title" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
                  Nama Kegiatan
                </label>
                <input
                  id="adm-keg-title"
                  type="text"
                  value={kegTitle}
                  onChange={(e) => setKegTitle(e.target.value)}
                  placeholder="Contoh: Gladian Pemimpin Regu"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8]"
                  required
                />
              </div>

              <div>
                <label htmlFor="adm-keg-date" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
                  Tanggal
                </label>
                <input
                  id="adm-keg-date"
                  type="text"
                  value={kegDate}
                  onChange={(e) => setKegDate(e.target.value)}
                  placeholder="Sabtu, 19 Des 2026"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8]"
                  required
                />
              </div>

              <div>
                <label htmlFor="adm-keg-time" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
                  Waktu
                </label>
                <input
                  id="adm-keg-time"
                  type="text"
                  value={kegTime}
                  onChange={(e) => setKegTime(e.target.value)}
                  placeholder="14.30 – 17.00 WIB"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8]"
                />
              </div>

              <div>
                <label htmlFor="adm-keg-loc" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
                  Lokasi
                </label>
                <input
                  id="adm-keg-loc"
                  type="text"
                  value={kegLocation}
                  onChange={(e) => setKegLocation(e.target.value)}
                  placeholder="Lapangan Sekolah"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8]"
                  required
                />
              </div>

              <div>
                <label htmlFor="adm-keg-status" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
                  Status
                </label>
                <select
                  id="adm-keg-status"
                  value={kegStatus}
                  onChange={(e) => setKegStatus(e.target.value as KegiatanStatus)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8]"
                >
                  {KEGIATAN_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-hijau text-krem text-xs sm:text-sm font-semibold hover:bg-hijau/90"
              >
                {editingKegiatanId ? 'Simpan Perubahan Kegiatan' : 'Tambah Kegiatan'}
              </button>
            </div>
          </form>

          <div className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] divide-y divide-khaki/25 dark:divide-[#3E2D26]">
            {institution.kegiatan.map((item) => (
              <div key={item.id} className="p-4 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-merah">
                    {item.status} · {item.date}
                  </p>
                  <p className="font-display font-bold text-sm text-cokelat dark:text-[#F5EFE8]">{item.title}</p>
                  <p className="text-xs text-cokelat/75 dark:text-[#B8A39B]">
                    {item.time} · {item.location}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleStartEditKegiatan(item)}
                    aria-label={`Edit ${item.title}`}
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-cokelat dark:text-[#F5EFE8] hover:bg-khaki/20 flex items-center justify-center"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteKegiatan(item.id)}
                    aria-label={`Hapus ${item.title}`}
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-merah hover:bg-merah/10 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Edit & Tambah Tugas Lab */}
      {sectionTab === 'lab' && (
        <div className="space-y-4">
          <form
            onSubmit={handleSaveLabTask}
            className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-cokelat flex items-center gap-2">
                <PlusCircle className="w-4 h-4 text-hijau" aria-hidden="true" />
                <span>{editingLabId ? 'Edit Tugas Lab Lembaga' : 'Tambah Tugas Lab Lembaga'}</span>
              </h2>
              {editingLabId && (
                <button
                  type="button"
                  onClick={resetLabForm}
                  className="text-xs font-semibold text-merah underline"
                >
                  Batal Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="adm-lab-title" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
                  Judul Tugas Lab
                </label>
                <input
                  id="adm-lab-title"
                  type="text"
                  value={labTitle}
                  onChange={(e) => setLabTitle(e.target.value)}
                  placeholder="Contoh: Sandi AN Pesan Pos 2"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8]"
                  required
                />
              </div>

              <div>
                <label htmlFor="adm-lab-tool" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
                  Alat Praktik Terkait
                </label>
                <select
                  id="adm-lab-tool"
                  value={labTool}
                  onChange={(e) => setLabTool(e.target.value as LabToolKey)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8]"
                >
                  {TOOLBOX_TOOLS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="adm-lab-pts" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
                  Poin Tugas
                </label>
                <input
                  id="adm-lab-pts"
                  type="number"
                  min={5}
                  max={100}
                  value={labPoints}
                  onChange={(e) => setLabPoints(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm font-mono text-cokelat dark:text-[#F5EFE8]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="adm-lab-inst" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
                  Instruksi Tugas
                </label>
                <textarea
                  id="adm-lab-inst"
                  rows={2}
                  value={labInstruction}
                  onChange={(e) => setLabInstruction(e.target.value)}
                  placeholder="Tuliskan instruksi jelas yang harus dikerjakan anggota..."
                  className="w-full px-3 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8]"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-hijau text-krem text-xs sm:text-sm font-semibold hover:bg-hijau/90"
              >
                {editingLabId ? 'Simpan Perubahan Tugas' : 'Tambah Tugas Lab'}
              </button>
            </div>
          </form>

          <div className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] divide-y divide-khaki/25 dark:divide-[#3E2D26]">
            {institution.labTasks.map((task) => (
              <div key={task.id} className="p-4 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-hijau uppercase">
                    Alat: {task.tool} · {task.points} Poin
                  </p>
                  <p className="font-display font-bold text-sm text-cokelat dark:text-[#F5EFE8]">{task.title}</p>
                  <p className="text-xs text-cokelat/75 dark:text-[#B8A39B]">{task.instruction}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleStartEditLab(task)}
                    aria-label={`Edit ${task.title}`}
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-cokelat dark:text-[#F5EFE8] hover:bg-khaki/20 flex items-center justify-center"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteLab(task.id)}
                    aria-label={`Hapus ${task.title}`}
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-merah hover:bg-merah/10 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
