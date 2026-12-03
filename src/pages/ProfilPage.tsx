import {
  ArrowRight,
  Camera,
  Check,
  KeyRound,
  LogOut,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { AvatarCropper } from '../components/AvatarCropper';
import {
  formatKakakUsername,
  isPembinaTingkatan,
  stripKakakPrefix,
  TINGKATAN_OPTIONS,
} from '../data/initialData';
import {
  GudepProfile,
  InstitutionConfig,
  TingkatanKey,
  UserProfile,
} from '../types/scout';

interface ProfilPageProps {
  user: UserProfile;
  gudep: GudepProfile;
  institution: InstitutionConfig;
  isInstitutionMode: boolean;
  skuAchievedCount: number;
  skuTotalCount: number;
  storageNotice: string;
  onSaveUser: (updated: UserProfile) => void;
  onOpenAdminDashboard: () => void;
  onActivateInstitution: (pin: string) => { ok: boolean; message?: string };
  onExitInstitution: () => void;
  onLogout: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function ProfilPage({
  user,
  gudep,
  institution,
  isInstitutionMode,
  skuAchievedCount,
  skuTotalCount,
  storageNotice,
  onSaveUser,
  onOpenAdminDashboard,
  onActivateInstitution,
  onExitInstitution,
  onLogout,
}: ProfilPageProps) {
  const [name, setName] = useState(user.name);
  const [tingkatan, setTingkatan] = useState<TingkatanKey>(user.tingkatan);
  const [asalSekolah, setAsalSekolah] = useState(user.asalSekolah);
  const [nomorGudep, setNomorGudep] = useState(user.nomorGudep);
  const [nicknameKakak, setNicknameKakak] = useState(stripKakakPrefix(user.usernameKakak));
  const [adminPinField, setAdminPinField] = useState(user.adminPin);

  const [savedNotice, setSavedNotice] = useState('');
  const [pendingCropImage, setPendingCropImage] = useState<string | null>(null);
  const [fileError, setFileError] = useState('');

  // State khusus verifikasi PIN Admin Pembina
  const [showAdminPinBox, setShowAdminPinBox] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState('');
  const [adminPinError, setAdminPinError] = useState('');

  // State khusus siswa masuk Mode Pramuka Khusus
  const [showSpecialAccessBox, setShowSpecialAccessBox] = useState(false);
  const [specialPinInput, setSpecialPinInput] = useState('');
  const [specialNameFilter, setSpecialNameFilter] = useState('');
  const [specialPinError, setSpecialPinError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setName(user.name);
    setTingkatan(user.tingkatan);
    setAsalSekolah(user.asalSekolah);
    setNomorGudep(user.nomorGudep);
    setNicknameKakak(stripKakakPrefix(user.usernameKakak));
    setAdminPinField(user.adminPin);
  }, [user]);

  const isCurrentPembina = isPembinaTingkatan(user.tingkatan);
  const isEditingPembina = isPembinaTingkatan(tingkatan);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFileError('Pilih file gambar yang valid (JPG, PNG, atau WebP).');
      return;
    }

    setFileError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPendingCropImage(reader.result);
      } else {
        setFileError('Gagal membaca file gambar.');
      }
    };
    reader.onerror = () => {
      setFileError('Terjadi kesalahan saat membaca file gambar.');
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCroppedAvatar = (croppedDataUrl: string) => {
    onSaveUser({
      ...user,
      avatarUrl: croppedDataUrl,
    });
    setPendingCropImage(null);
    setSavedNotice('Foto profil tersimpan.');
    window.setTimeout(() => setSavedNotice(''), 3000);
  };

  const handleCancelCrop = () => {
    setPendingCropImage(null);
    setFileError('');
  };

  const handleRemoveAvatar = () => {
    onSaveUser({
      ...user,
      avatarUrl: undefined,
    });
    setPendingCropImage(null);
    setSavedNotice('Foto profil direset ke inisial.');
    window.setTimeout(() => setSavedNotice(''), 3000);
  };

  const handleProfileSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isEditingPembina && adminPinField.trim().length < 4) {
      setFileError('PIN Dashboard Admin minimal 4 digit.');
      return;
    }
    setFileError('');
    onSaveUser({
      ...user,
      name: name.trim() || user.name,
      tingkatan,
      asalSekolah: isEditingPembina ? user.asalSekolah : asalSekolah.trim() || user.asalSekolah,
      nomorGudep: isEditingPembina ? user.nomorGudep : nomorGudep.trim() || user.nomorGudep,
      usernameKakak: formatKakakUsername(nicknameKakak || name.split(' ')[0] || 'Pramuka'),
      role: isEditingPembina ? 'pembina' : 'anggota',
      adminPin: isEditingPembina ? adminPinField.trim() : user.adminPin,
    });
    setShowAdminPinBox(false);
    setAdminPinError('');
    setSavedNotice('Data diri & tingkatan tersimpan.');
    window.setTimeout(() => setSavedNotice(''), 3000);
  };

  const handleVerifyAdminPin = (e: FormEvent) => {
    e.preventDefault();
    if (!isCurrentPembina) return;
    if (adminPinInput.trim() !== user.adminPin.trim()) {
      setAdminPinError('PIN Pembina tidak cocok. Periksa kembali PIN Anda.');
      return;
    }
    setAdminPinError('');
    setAdminPinInput('');
    setShowAdminPinBox(false);
    onOpenAdminDashboard();
  };

  const handleSubmitSpecialAccess = (e: FormEvent) => {
    e.preventDefault();
    if (
      specialNameFilter.trim() &&
      !institution.namaPramukaKhusus
        .toLowerCase()
        .includes(specialNameFilter.trim().toLowerCase())
    ) {
      setSpecialPinError('Nama Pramuka Khusus tidak ditemukan.');
      return;
    }
    const result = onActivateInstitution(specialPinInput.trim());
    if (!result.ok) {
      setSpecialPinError(
        result.message ||
          'PIN Akses Pramuka Khusus salah. Minta PIN resmi dari Pembina.'
      );
      return;
    }
    setSpecialPinError('');
    setSpecialPinInput('');
    setSpecialNameFilter('');
    setShowSpecialAccessBox(false);
  };

  return (
    <div className="space-y-4">
      {/* Kartu Biodata & Upload Foto Profil */}
      <section className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-khaki/25 dark:border-[#3E2D26]">
          <div className="flex items-center gap-4 min-w-0">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={`Foto profil ${user.name}`}
                className="w-16 h-16 rounded-2xl object-cover border border-khaki/35 dark:border-[#3E2D26] shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-cokelat text-krem font-display font-bold text-lg flex items-center justify-center shrink-0">
                {getInitials(user.name)}
              </div>
            )}

            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-medium text-hijau dark:text-[#81C784]">
                {user.tingkatan} · {user.usernameKakak}
              </p>
              <h1 className="font-display text-xl font-bold text-cokelat dark:text-[#F5EFE8] truncate">{user.name}</h1>
              <p className="text-xs text-cokelat/75 dark:text-[#D7C4B8] truncate">
                {isCurrentPembina
                  ? `Gudep ${gudep.nomorGudep} · ${gudep.namaPangkalan}`
                  : `${user.asalSekolah} · Gudep ${user.nomorGudep} (${skuAchievedCount}/${skuTotalCount} SKU)`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Pilih file foto profil"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-cokelat text-krem hover:bg-cokelat/90 text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{user.avatarUrl ? 'Ganti Foto' : 'Unggah Foto'}</span>
            </button>

            {user.avatarUrl && !pendingCropImage && (
              <button
                type="button"
                onClick={handleRemoveAvatar}
                aria-label="Hapus foto profil"
                className="min-h-[44px] px-3 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-cokelat dark:text-[#F5EFE8] hover:bg-merah/10 hover:text-merah hover:border-merah/30 text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Reset Foto</span>
              </button>
            )}
          </div>
        </div>

        {fileError && (
          <p className="rounded-xl bg-merah/10 border border-merah/30 px-3.5 py-2.5 text-xs font-medium text-merah">
            {fileError}
          </p>
        )}

        {storageNotice && (
          <p className="rounded-xl bg-merah/10 border border-merah/30 px-3.5 py-2.5 text-xs font-medium text-merah">
            {storageNotice}
          </p>
        )}

        {pendingCropImage && (
          <AvatarCropper
            imageSrc={pendingCropImage}
            onSave={handleSaveCroppedAvatar}
            onCancel={handleCancelCrop}
          />
        )}

        {/* Form Biodata & Tingkatan */}
        <form onSubmit={handleProfileSubmit} className="space-y-4">
          <div>
            <span className="block text-xs font-medium text-cokelat/80 dark:text-[#D7C4B8] mb-2">
              Tingkatan Kepramukaan
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {TINGKATAN_OPTIONS.map((opt) => {
                const active = tingkatan === opt;
                const pembinaOpt = isPembinaTingkatan(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setTingkatan(opt)}
                    className={`min-h-[40px] px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors flex items-center justify-center gap-1 ${
                      active
                        ? pembinaOpt
                          ? 'bg-merah border-merah text-krem'
                          : 'bg-hijau border-hijau text-krem'
                        : 'bg-krem dark:bg-[#1B1310] border-khaki/35 dark:border-[#3E2D26] text-cokelat dark:text-[#F5EFE8] hover:bg-khaki/20'
                    }`}
                  >
                    {pembinaOpt ? (
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate">{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="profil-name" className="block text-xs font-medium text-cokelat/80 dark:text-[#D7C4B8] mb-1.5">
                Nama Lengkap
              </label>
              <input
                id="profil-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                required
              />
            </div>

            {isEditingPembina ? (
              <>
                <div>
                  <label htmlFor="profil-kakak" className="block text-xs font-medium text-cokelat/80 dark:text-[#D7C4B8] mb-1.5">
                    Username Pembina
                  </label>
                  <div className="flex items-center rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] overflow-hidden focus-within:border-hijau">
                    <span className="px-3 py-2.5 bg-cokelat/10 dark:bg-[#2C201B] border-r border-khaki/35 dark:border-[#3E2D26] text-xs font-bold text-cokelat dark:text-[#E8C597] select-none shrink-0">
                      Kakak
                    </span>
                    <input
                      id="profil-kakak"
                      type="text"
                      value={nicknameKakak}
                      onChange={(e) => setNicknameKakak(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 bg-transparent text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="profil-admin-pin" className="block text-xs font-medium text-cokelat/80 dark:text-[#D7C4B8] mb-1.5">
                    PIN Dashboard Admin
                  </label>
                  <input
                    id="profil-admin-pin"
                    type="password"
                    maxLength={8}
                    value={adminPinField}
                    onChange={(e) => setAdminPinField(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-sm font-mono text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                    required
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="profil-sekolah" className="block text-xs font-medium text-cokelat/80 dark:text-[#D7C4B8] mb-1.5">
                    Asal Sekolah
                  </label>
                  <input
                    id="profil-sekolah"
                    type="text"
                    value={asalSekolah}
                    onChange={(e) => setAsalSekolah(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="profil-gudep" className="block text-xs font-medium text-cokelat/80 dark:text-[#D7C4B8] mb-1.5">
                    Nomor Gudep
                  </label>
                  <input
                    id="profil-gudep"
                    type="text"
                    value={nomorGudep}
                    onChange={(e) => setNomorGudep(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-sm font-mono text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                    required
                  />
                </div>
              </>
            )}
          </div>

          <div className="pt-2 border-t border-khaki/25 dark:border-[#3E2D26] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-hijau dark:text-[#81C784] min-h-[16px] flex items-center gap-1">
              {savedNotice && (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{savedNotice}</span>
                </>
              )}
            </span>

            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-hijau text-krem text-sm font-semibold hover:bg-hijau/90 transition-colors whitespace-nowrap"
            >
              Simpan Biodata
            </button>
          </div>
        </form>
      </section>

      {/* Akses Khusus Berdasarkan Tingkatan */}
      {isCurrentPembina ? (
        /* HANYA TAMPIL UNTUK PEMBINA: Tombol membuka halaman Dashboard Admin terpisah */
        <section className="rounded-2xl bg-white dark:bg-[#241B18] border border-merah/30 dark:border-merah/45 p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-merah dark:text-[#F28B82] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Otoritas {user.tingkatan}</span>
              </p>
              <h2 className="font-display text-base sm:text-lg font-bold text-cokelat dark:text-[#F5EFE8]">
                Dashboard Admin Lembaga
              </h2>
              <p className="text-xs text-cokelat/75 dark:text-[#D7C4B8]">
                Kelola Gudep, Nama & PIN Pramuka Khusus, Materi, Kegiatan, dan Tugas Lab di halaman terpisah.
              </p>
            </div>

            {!showAdminPinBox && (
              <button
                type="button"
                onClick={() => {
                  setAdminPinError('');
                  setShowAdminPinBox(true);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-merah text-krem hover:bg-merah/90 text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <span>Buka Dashboard Admin</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {showAdminPinBox && (
            <form
              onSubmit={handleVerifyAdminPin}
              className="rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] p-3.5 space-y-3"
            >
              <label htmlFor="verify-admin-pin" className="block text-xs font-semibold text-cokelat dark:text-[#F5EFE8]">
                Masukkan PIN Admin ({user.usernameKakak})
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="verify-admin-pin"
                  type="password"
                  maxLength={8}
                  value={adminPinInput}
                  onChange={(e) => setAdminPinInput(e.target.value)}
                  placeholder="Masukkan PIN Admin Anda"
                  className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/40 dark:border-[#3E2D26] text-sm font-mono text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                  required
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAdminPinBox(false)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/40 dark:border-[#3E2D26] text-xs font-semibold text-cokelat dark:text-[#F5EFE8]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-merah text-krem text-xs font-semibold hover:bg-merah/90"
                  >
                    Verifikasi & Masuk
                  </button>
                </div>
              </div>
              {adminPinError && (
                <p className="text-xs font-medium text-merah">{adminPinError}</p>
              )}
            </form>
          )}
        </section>
      ) : (
        /* KHUSUS PELAJAR (Siaga - Pandega): Tombol Masuk Akses Pramuka Khusus dengan PIN Pembina */
        <section className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-3">
          {isInstitutionMode ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-hijau dark:text-[#81C784]">Mode Pramuka Khusus Aktif</p>
                <h2 className="font-display text-base sm:text-lg font-bold text-cokelat dark:text-[#F5EFE8]">
                  {institution.namaPramukaKhusus}
                </h2>
                <p className="text-xs text-cokelat/75 dark:text-[#D7C4B8]">
                  Gudep {institution.nomorGudep} · {institution.namaGudep} ({institution.kota})
                </p>
              </div>
              <button
                type="button"
                onClick={onExitInstitution}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-merah text-krem hover:bg-merah/90 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Keluar / Kembali ke Umum
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-hijau dark:text-[#81C784] flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Mode Lembaga Terhubung</span>
                  </p>
                  <h2 className="font-display text-base font-bold text-cokelat dark:text-[#F5EFE8]">
                    Akses Pramuka Khusus
                  </h2>
                  <p className="text-xs text-cokelat/75 dark:text-[#D7C4B8]">
                    Masukkan PIN dari Pembina untuk menampilkan materi, kegiatan, dan tugas lab khusus sekolah Anda.
                  </p>
                </div>

                {!showSpecialAccessBox && (
                  <button
                    type="button"
                    onClick={() => {
                      setSpecialPinError('');
                      setShowSpecialAccessBox(true);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-cokelat text-krem hover:bg-cokelat/90 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    Masuk Akses Pramuka Khusus
                  </button>
                )}
              </div>

              {showSpecialAccessBox && (
                <form
                  onSubmit={handleSubmitSpecialAccess}
                  className="rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] p-3.5 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="special-name-filter" className="block text-xs font-medium text-cokelat/80 dark:text-[#D7C4B8] mb-1">
                        Nama Pramuka Khusus (Opsional)
                      </label>
                      <input
                        id="special-name-filter"
                        type="text"
                        value={specialNameFilter}
                        onChange={(e) => setSpecialNameFilter(e.target.value)}
                        placeholder={institution.namaPramukaKhusus}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                      />
                    </div>
                    <div>
                      <label htmlFor="special-pin-input" className="block text-xs font-medium text-cokelat/80 dark:text-[#D7C4B8] mb-1">
                        PIN Akses dari Pembina
                      </label>
                      <input
                        id="special-pin-input"
                        type="password"
                        maxLength={10}
                        value={specialPinInput}
                        onChange={(e) => setSpecialPinInput(e.target.value)}
                        placeholder="Masukkan PIN khusus"
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/40 dark:border-[#3E2D26] text-sm font-mono text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                        required
                      />
                    </div>
                  </div>

                  {specialPinError && (
                    <p className="text-xs font-medium text-merah dark:text-[#F28B82]">{specialPinError}</p>
                  )}

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSpecialAccessBox(false)}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/40 dark:border-[#3E2D26] text-xs font-semibold text-cokelat dark:text-[#F5EFE8]"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="min-h-[40px] px-4 py-1.5 rounded-xl bg-hijau text-krem text-xs font-semibold hover:bg-hijau/90"
                    >
                      Aktifkan Mode Khusus
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </section>
      )}

      {/* Tombol Keluar Akun */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onLogout}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/40 dark:border-[#3E2D26] text-cokelat dark:text-[#F5EFE8] hover:bg-merah/10 hover:text-merah hover:border-merah/30 text-xs font-semibold transition-colors flex items-center gap-2"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Keluar / Ganti Akun</span>
        </button>
      </div>
    </div>
  );
}
