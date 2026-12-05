import { Check, MoreVertical, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { isPembinaTingkatan } from '../data/initialData';
import { GudepProfile, InstitutionConfig, UserProfile } from '../types/scout';

interface HeaderProps {
  user: UserProfile;
  gudep: GudepProfile;
  institution: InstitutionConfig;
  isInstitutionMode: boolean;
  hasUnreadNotifications?: boolean;
  onOpenMenu: () => void;
  onOpenProfile: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Header({
  user,
  gudep,
  institution,
  isInstitutionMode,
  hasUnreadNotifications = false,
  onOpenMenu,
  onOpenProfile,
}: HeaderProps) {
  const isPembina = isPembinaTingkatan(user.tingkatan);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user.avatarUrl]);

  const showAvatarImg = Boolean(user.avatarUrl) && !avatarFailed;
  const appTitle = isInstitutionMode
    ? institution.namaPramukaKhusus
    : 'Pramuka Digital';
  const activeNomorGudep = isInstitutionMode
    ? institution.nomorGudep
    : user.nomorGudep || gudep.nomorGudep;
  const activeNamaGudep = isInstitutionMode
    ? institution.namaGudep
    : user.asalSekolah || gudep.namaPangkalan;

  const userSubtitle = isPembina
    ? `${user.usernameKakak} · ${user.tingkatan}`
    : `${user.name} · ${user.tingkatan}`;

  return (
    <header
      className={`sticky top-0 z-30 transition-colors ${
        isInstitutionMode
          ? 'bg-gradient-to-r from-[#C62828] via-[#E65100] to-[#F59E0B] dark:from-[#8C1D18] dark:via-[#B84308] dark:to-[#B45309] text-white border-b border-[#9E1C1C]'
          : 'bg-[#4E342E] dark:bg-[#221713] text-[#FAF8F5] border-b border-[#3A241E] dark:border-[#3E2D26]'
      }`}
    >
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2.5 sm:gap-4">
        {/* Kiri: Tombol menu tiga titik + Nama aplikasi & info pengguna */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Buka menu navigasi"
            className={`relative min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
              isInstitutionMode
                ? 'bg-black/20 hover:bg-black/30 text-white'
                : 'bg-[#FAF8F5]/10 hover:bg-[#FAF8F5]/20 text-[#FAF8F5]'
            }`}
          >
            <MoreVertical className="w-5 h-5" aria-hidden="true" />
            {hasUnreadNotifications && (
              <span
                aria-label="Notifikasi belum dibaca"
                className={`absolute top-2.5 right-2.5 w-2 h-2 rounded-full ring-2 ${
                  isInstitutionMode
                    ? 'bg-[#FDE047] ring-[#C62828]'
                    : 'bg-[#E6A23C] ring-[#4E342E] dark:ring-[#221713]'
                }`}
              />
            )}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="font-display font-bold text-sm sm:text-base tracking-tight text-white truncate leading-tight">
                {appTitle}
              </h1>
              {isInstitutionMode && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#B71C1C] border border-white/40 text-white text-[10px] font-bold shrink-0">
                  <Check className="w-2.5 h-2.5 stroke-[3]" aria-hidden="true" />
                  <span>Pembina</span>
                </span>
              )}
            </div>
            <p className="text-[11px] sm:text-xs text-white/85 truncate">
              {userSubtitle} · Gudep {activeNomorGudep} · {activeNamaGudep}
            </p>
          </div>
        </div>

        {/* Kanan: Tombol Profil */}
        <button
          type="button"
          onClick={onOpenProfile}
          aria-label={`Buka profil ${user.name}`}
          className={`min-h-[44px] pl-1.5 pr-3 py-1.5 rounded-xl transition-colors duration-150 flex items-center gap-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
            isInstitutionMode
              ? 'bg-white text-[#991B1B] hover:bg-[#FFF8E1] dark:bg-[#2B1410] dark:text-[#FDE68A] dark:border dark:border-[#F59E0B]/40'
              : 'bg-[#FAF8F5] text-[#4E342E] hover:bg-[#EFE7DC] dark:bg-[#33241E] dark:text-[#FAF8F5] dark:hover:bg-[#3F2D26] dark:border dark:border-[#523D34]'
          }`}
        >
          {showAvatarImg ? (
            <img
              src={user.avatarUrl}
              alt={`Foto profil ${user.name}`}
              onError={() => setAvatarFailed(true)}
              className="w-7 h-7 rounded-lg object-cover border border-[#A1887F]/40 shrink-0"
            />
          ) : (
            <span
              className={`w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0 ${
                isInstitutionMode
                  ? 'bg-[#C62828] text-white'
                  : 'bg-[#4E342E] text-[#FAF8F5] dark:bg-[#FAF8F5]/15'
              }`}
            >
              {user.name.trim() ? (
                getInitials(user.name)
              ) : (
                <User className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </span>
          )}
          <span>Profil</span>
        </button>
      </div>
    </header>
  );
}
