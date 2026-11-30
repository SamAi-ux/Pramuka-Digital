import { ShieldCheck, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { isPembinaTingkatan } from '../data/initialData';
import { GudepProfile, InstitutionConfig, UserProfile } from '../types/scout';

interface HeaderProps {
  user: UserProfile;
  gudep: GudepProfile;
  institution: InstitutionConfig;
  isInstitutionMode: boolean;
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
  onOpenProfile,
}: HeaderProps) {
  const isPembina = isPembinaTingkatan(user.tingkatan);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user.avatarUrl]);

  const showAvatarImg = Boolean(user.avatarUrl) && !avatarFailed;
  const appTitle = isInstitutionMode ? institution.namaPramukaKhusus : 'Pramuka Digital';
  const activeNomorGudep = isInstitutionMode
    ? institution.nomorGudep
    : user.nomorGudep || gudep.nomorGudep;
  const activeNamaGudep = isInstitutionMode
    ? institution.namaGudep
    : user.asalSekolah || gudep.namaPangkalan;

  return (
    <header className="sticky top-0 z-30 bg-krem/95 backdrop-blur-md border-b border-khaki/30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            aria-hidden="true"
            className="w-9 h-9 rounded-xl bg-cokelat text-krem font-display font-extrabold text-sm tracking-tight flex items-center justify-center shrink-0"
          >
            {isInstitutionMode ? getInitials(institution.namaPramukaKhusus) : 'PD'}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-base sm:text-lg tracking-tight text-cokelat truncate">
                {appTitle}
              </span>
              {isPembina && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-merah text-krem text-[11px] font-semibold whitespace-nowrap shrink-0">
                  <ShieldCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{user.tingkatan}</span>
                </span>
              )}
              {isInstitutionMode && !isPembina && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-hijau text-krem text-[11px] font-semibold whitespace-nowrap shrink-0">
                  Khusus
                </span>
              )}
            </div>
            <p className="text-xs text-cokelat/75 truncate">
              Gudep {activeNomorGudep} · {activeNamaGudep}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenProfile}
          aria-label={`Buka profil ${user.name}`}
          className="min-h-[44px] pl-1.5 pr-3.5 py-1.5 rounded-xl bg-white border border-khaki/40 text-cokelat hover:bg-cokelat hover:text-krem hover:border-cokelat transition-colors duration-150 flex items-center gap-2 text-sm font-medium whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hijau"
        >
          {showAvatarImg ? (
            <img
              src={user.avatarUrl}
              alt={`Foto profil ${user.name}`}
              onError={() => setAvatarFailed(true)}
              className="w-7 h-7 rounded-lg object-cover border border-khaki/30 shrink-0"
            />
          ) : (
            <span className="w-7 h-7 rounded-lg bg-krem border border-khaki/35 text-cokelat flex items-center justify-center text-[11px] font-bold shrink-0">
              {user.name.trim() ? getInitials(user.name) : <User className="w-3.5 h-3.5" aria-hidden="true" />}
            </span>
          )}
          <span>Profil</span>
        </button>
      </div>
    </header>
  );
}
