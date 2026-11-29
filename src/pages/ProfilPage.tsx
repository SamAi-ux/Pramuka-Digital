import { Camera, Check, ShieldCheck, Trash2, User } from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { AdminDashboard } from '../components/AdminDashboard';
import { AvatarCropper } from '../components/AvatarCropper';
import { GudepProfile, MateriItem, UserProfile, UserRole } from '../types/scout';

interface ProfilPageProps {
  user: UserProfile;
  gudep: GudepProfile;
  skuAchievedCount: number;
  skuTotalCount: number;
  storageNotice: string;
  onSaveUser: (updated: UserProfile) => void;
  onUpdateGudep: (updated: GudepProfile) => void;
  onAddMateri: (newItem: Omit<MateriItem, 'id' | 'completed'>) => void;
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
  skuAchievedCount,
  skuTotalCount,
  storageNotice,
  onSaveUser,
  onUpdateGudep,
  onAddMateri,
}: ProfilPageProps) {
  const [name, setName] = useState(user.name);
  const [regu, setRegu] = useState(user.regu);
  const [role, setRole] = useState<UserRole>(user.role);
  const [savedNotice, setSavedNotice] = useState('');
  const [pendingCropImage, setPendingCropImage] = useState<string | null>(null);
  const [fileError, setFileError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setName(user.name);
    setRegu(user.regu);
    setRole(user.role);
  }, [user]);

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
    onSaveUser({
      ...user,
      name: name.trim() || user.name,
      regu: regu.trim() || user.regu,
      role,
    });
    setSavedNotice('Data profil & mode peran disimpan.');
    window.setTimeout(() => setSavedNotice(''), 3000);
  };

  return (
    <div className="space-y-4">
      {/* Kartu Identitas & Unggah Foto Profil */}
      <section className="rounded-2xl bg-white border border-khaki/30 p-4 sm:p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-khaki/25">
          <div className="flex items-center gap-4 min-w-0">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={`Foto profil ${user.name}`}
                className="w-16 h-16 rounded-2xl object-cover border border-khaki/35 shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-cokelat text-krem font-display font-bold text-lg flex items-center justify-center shrink-0">
                {getInitials(user.name)}
              </div>
            )}

            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-medium text-hijau">
                {user.golongan} {user.tahap} · {user.role === 'pembina' ? 'Pembina' : 'Anggota'}
              </p>
              <h1 className="font-display text-xl font-bold text-cokelat truncate">{user.name}</h1>
              <p className="text-xs text-cokelat/75 truncate">
                {user.regu} · Gudep {gudep.nomorGudep} ({skuAchievedCount}/{skuTotalCount} SKU)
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
                className="min-h-[44px] px-3 py-2 rounded-xl bg-krem border border-khaki/40 text-cokelat hover:bg-merah/10 hover:text-merah hover:border-merah/30 text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap"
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

        {/* Editor Crop 1:1 Interaktif */}
        {pendingCropImage && (
          <AvatarCropper
            imageSrc={pendingCropImage}
            onSave={handleSaveCroppedAvatar}
            onCancel={handleCancelCrop}
          />
        )}

        {/* Form Identitas & Mode Peran */}
        <form onSubmit={handleProfileSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="profil-name" className="block text-xs font-medium text-cokelat/80 mb-1.5">
                Nama Lengkap
              </label>
              <input
                id="profil-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem border border-khaki/35 text-sm text-cokelat focus:outline-none focus:border-hijau focus:ring-2 focus:ring-hijau/20"
                required
              />
            </div>

            <div>
              <label htmlFor="profil-regu" className="block text-xs font-medium text-cokelat/80 mb-1.5">
                Regu / Sangga
              </label>
              <input
                id="profil-regu"
                type="text"
                value={regu}
                onChange={(e) => setRegu(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem border border-khaki/35 text-sm text-cokelat focus:outline-none focus:border-hijau focus:ring-2 focus:ring-hijau/20"
                required
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-cokelat/80 mb-1.5">
              Mode Peran Aplikasi
            </span>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-krem border border-khaki/30">
              <button
                type="button"
                onClick={() => setRole('anggota')}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  role === 'anggota'
                    ? 'bg-cokelat text-krem'
                    : 'text-cokelat/75 hover:text-cokelat hover:bg-white/75'
                }`}
              >
                <User className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Anggota</span>
              </button>
              <button
                type="button"
                onClick={() => setRole('pembina')}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  role === 'pembina'
                    ? 'bg-merah text-krem'
                    : 'text-cokelat/75 hover:text-cokelat hover:bg-white/75'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Pembina</span>
              </button>
            </div>
            <p className="text-xs text-cokelat/70 mt-1.5 leading-relaxed">
              Mode Pembina menampilkan Dashboard Admin untuk memperbarui identitas Gudep dan menambah materi baru.
            </p>
          </div>

          <div className="pt-2 border-t border-khaki/25 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-hijau min-h-[16px] flex items-center gap-1">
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
              Simpan Perubahan
            </button>
          </div>
        </form>
      </section>

      {/* Dashboard Admin khusus Pembina */}
      {user.role === 'pembina' && (
        <AdminDashboard
          gudep={gudep}
          onUpdateGudep={onUpdateGudep}
          onAddMateri={onAddMateri}
        />
      )}
    </div>
  );
}
