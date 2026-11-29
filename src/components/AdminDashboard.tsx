import { Building2, PlusCircle, ShieldCheck } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { GudepProfile, MateriCategory, MateriItem } from '../types/scout';

interface AdminDashboardProps {
  gudep: GudepProfile;
  onUpdateGudep: (updated: GudepProfile) => void;
  onAddMateri: (newItem: Omit<MateriItem, 'id' | 'completed'>) => void;
}

const CATEGORY_OPTIONS: MateriCategory[] = [
  'Kepramukaan',
  'Pioneering & Sandi',
  'Kesehatan & Survival',
];

export function AdminDashboard({
  gudep,
  onUpdateGudep,
  onAddMateri,
}: AdminDashboardProps) {
  const [nomorGudep, setNomorGudep] = useState(gudep.nomorGudep);
  const [namaPangkalan, setNamaPangkalan] = useState(gudep.namaPangkalan);
  const [kota, setKota] = useState(gudep.kota);
  const [gudepSavedMsg, setGudepSavedMsg] = useState('');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MateriCategory>('Kepramukaan');
  const [duration, setDuration] = useState('8 menit baca');
  const [summary, setSummary] = useState('');
  const [pointsText, setPointsText] = useState('');
  const [materiAddedMsg, setMateriAddedMsg] = useState('');

  useEffect(() => {
    setNomorGudep(gudep.nomorGudep);
    setNamaPangkalan(gudep.namaPangkalan);
    setKota(gudep.kota);
  }, [gudep]);

  const handleGudepSubmit = (e: FormEvent) => {
    e.preventDefault();
    onUpdateGudep({
      nomorGudep: nomorGudep.trim() || gudep.nomorGudep,
      namaPangkalan: namaPangkalan.trim() || gudep.namaPangkalan,
      kota: kota.trim() || gudep.kota,
    });
    setGudepSavedMsg('Identitas Gudep berhasil diperbarui.');
    window.setTimeout(() => setGudepSavedMsg(''), 3000);
  };

  const handleMateriSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;

    const parsedPoints = pointsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    onAddMateri({
      title: title.trim(),
      category,
      duration: duration.trim() || '8 menit baca',
      summary: summary.trim(),
      points:
        parsedPoints.length > 0
          ? parsedPoints
          : ['Materi ditambahkan oleh Pembina Gugus Depan untuk latihan regu.'],
    });

    setTitle('');
    setSummary('');
    setPointsText('');
    setMateriAddedMsg('Materi baru ditambahkan ke daftar Materi.');
    window.setTimeout(() => setMateriAddedMsg(''), 3000);
  };

  return (
    <section
      aria-labelledby="admin-dashboard-title"
      className="rounded-2xl bg-white border border-merah/30 p-4 sm:p-5 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-khaki/25">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-merah">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Panel Khusus Pembina</span>
          </div>
          <h2 id="admin-dashboard-title" className="font-display text-lg sm:text-xl font-bold text-cokelat">
            Dashboard Admin Gugus Depan
          </h2>
        </div>
        <p className="text-xs text-cokelat/75">
          Perubahan langsung tersinkron ke seluruh menu aplikasi
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Form 1: Identitas Gudep */}
        <form
          onSubmit={handleGudepSubmit}
          className="lg:col-span-5 rounded-2xl bg-krem border border-khaki/30 p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-cokelat shrink-0" aria-hidden="true" />
            <h3 className="font-display font-bold text-sm sm:text-base text-cokelat">
              Pembaruan Identitas Gudep
            </h3>
          </div>

          <div>
            <label htmlFor="admin-nomor-gudep" className="block text-xs font-medium text-cokelat/80 mb-1">
              Nomor Gugus Depan
            </label>
            <input
              id="admin-nomor-gudep"
              type="text"
              value={nomorGudep}
              onChange={(e) => setNomorGudep(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-khaki/40 text-sm text-cokelat focus:outline-none focus:border-hijau"
              required
            />
          </div>

          <div>
            <label htmlFor="admin-nama-pangkalan" className="block text-xs font-medium text-cokelat/80 mb-1">
              Nama Pangkalan / Sekolah
            </label>
            <input
              id="admin-nama-pangkalan"
              type="text"
              value={namaPangkalan}
              onChange={(e) => setNamaPangkalan(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-khaki/40 text-sm text-cokelat focus:outline-none focus:border-hijau"
              required
            />
          </div>

          <div>
            <label htmlFor="admin-kota" className="block text-xs font-medium text-cokelat/80 mb-1">
              Wilayah / Kwarcab
            </label>
            <input
              id="admin-kota"
              type="text"
              value={kota}
              onChange={(e) => setKota(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-khaki/40 text-sm text-cokelat focus:outline-none focus:border-hijau"
              required
            />
          </div>

          <div className="pt-1 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-hijau min-h-[16px]">
              {gudepSavedMsg}
            </span>
            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-cokelat text-krem text-xs font-semibold hover:bg-cokelat/90 transition-colors whitespace-nowrap"
            >
              Simpan Gudep
            </button>
          </div>
        </form>

        {/* Form 2: Tambah Materi Baru */}
        <form
          onSubmit={handleMateriSubmit}
          className="lg:col-span-7 rounded-2xl bg-krem border border-khaki/30 p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center gap-2">
            <PlusCircle className="w-4 h-4 text-hijau shrink-0" aria-hidden="true" />
            <h3 className="font-display font-bold text-sm sm:text-base text-cokelat">
              Tambah Materi Baru
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="admin-materi-title" className="block text-xs font-medium text-cokelat/80 mb-1">
                Judul Materi
              </label>
              <input
                id="admin-materi-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Misal: Teknik Pembuatan Tandu Darurat"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-khaki/40 text-sm text-cokelat focus:outline-none focus:border-hijau"
                required
              />
            </div>

            <div>
              <label htmlFor="admin-materi-cat" className="block text-xs font-medium text-cokelat/80 mb-1">
                Kategori
              </label>
              <select
                id="admin-materi-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as MateriCategory)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-khaki/40 text-sm text-cokelat focus:outline-none focus:border-hijau"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="admin-materi-duration" className="block text-xs font-medium text-cokelat/80 mb-1">
                Estimasi Durasi
              </label>
              <input
                id="admin-materi-duration"
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="10 menit praktik"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-khaki/40 text-sm text-cokelat focus:outline-none focus:border-hijau"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-materi-summary" className="block text-xs font-medium text-cokelat/80 mb-1">
              Ringkasan Singkat
            </label>
            <textarea
              id="admin-materi-summary"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Jelaskan tujuan pembelajaran materi ini..."
              className="w-full px-3 py-2 rounded-xl bg-white border border-khaki/40 text-sm text-cokelat focus:outline-none focus:border-hijau"
              required
            />
          </div>

          <div>
            <label htmlFor="admin-materi-points" className="block text-xs font-medium text-cokelat/80 mb-1">
              Poin Kunci (pisahkan per baris)
            </label>
            <textarea
              id="admin-materi-points"
              rows={2}
              value={pointsText}
              onChange={(e) => setPointsText(e.target.value)}
              placeholder={'Gunakan dua tongkat bambu 160 cm\nIkat simpul pangkal di ujung tandu'}
              className="w-full px-3 py-2 rounded-xl bg-white border border-khaki/40 text-sm text-cokelat focus:outline-none focus:border-hijau"
            />
          </div>

          <div className="pt-1 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-hijau min-h-[16px]">
              {materiAddedMsg}
            </span>
            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-hijau text-krem text-xs font-semibold hover:bg-hijau/90 transition-colors whitespace-nowrap"
            >
              Tambahkan Materi
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
