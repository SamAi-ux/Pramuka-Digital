import { ArrowRight, Camera, Check, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { ChangeEvent, FormEvent, useRef, useState } from 'react';
import { AvatarCropper } from '../components/AvatarCropper';
import {
  formatKakakUsername,
  isPembinaTingkatan,
  stripKakakPrefix,
  TINGKATAN_OPTIONS,
} from '../data/initialData';
import { AuthSession, LoginMethod, TingkatanKey, UserProfile } from '../types/scout';
import {
  getShareableBrowserLoginUrl,
  isEmbeddedWebView,
  signInWithGoogleFirebase,
} from '../utils/cloudSync';

interface LoginPageProps {
  initialSession: AuthSession;
  initialUser: UserProfile;
  onCompleteAuth: (session: AuthSession, user: UserProfile) => void;
}

export function LoginPage({
  initialSession,
  initialUser,
  onCompleteAuth,
}: LoginPageProps) {
  const [step, setStep] = useState<'login' | 'biodata'>(
    initialSession.isLoggedIn && !initialSession.hasCompletedBiodata ? 'biodata' : 'login'
  );
  const [loginMethod, setLoginMethod] = useState<LoginMethod>(initialSession.loginMethod);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // Login Google quick fields
  const [googleEmail, setGoogleEmail] = useState(
    initialSession.email || initialUser.email || ''
  );
  const [googleName, setGoogleName] = useState(initialUser.name || '');

  // Login Manual fields
  const [manualNickname, setManualNickname] = useState(
    stripKakakPrefix(initialUser.usernameKakak) || 'Arya'
  );
  const [manualEmail, setManualEmail] = useState(initialUser.email || '');
  const [manualPassword, setManualPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [copiedWebUrl, setCopiedWebUrl] = useState(false);
  const inWebView = isEmbeddedWebView();

  // Step 2: Formulir Pengisian Data Diri
  const [tingkatan, setTingkatan] = useState<TingkatanKey>(initialUser.tingkatan);
  const [fullName, setFullName] = useState(initialUser.name || '');
  const [asalSekolah, setAsalSekolah] = useState(initialUser.asalSekolah || 'SMPN 1 Nusantara');
  const [nomorGudep, setNomorGudep] = useState(initialUser.nomorGudep || '04.012');
  const [pembinaNickname, setPembinaNickname] = useState(
    stripKakakPrefix(initialUser.usernameKakak) || 'Pembina'
  );
  const [adminPin, setAdminPin] = useState(initialUser.adminPin || '');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(initialUser.avatarUrl);
  const [pendingCropImg, setPendingCropImg] = useState<string | null>(null);
  const [biodataError, setBiodataError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isPembina = isPembinaTingkatan(tingkatan);

  const handleFirebaseGoogleLogin = async () => {
    setLoginError('');
    setIsGoogleLoading(true);
    try {
      const fbUser = await signInWithGoogleFirebase();
      const email = fbUser.email || googleEmail || '';
      const displayName = fbUser.displayName || googleName || '';
      setGoogleEmail(email);
      setGoogleName(displayName);
      setLoginMethod('google');
      if (displayName.trim()) {
        setFullName(displayName.trim());
        setPembinaNickname(stripKakakPrefix(displayName.trim().split(' ')[0] || 'Pramuka'));
      }
      setStep('biodata');
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('WEBVIEW_AUTH_UNSUPPORTED')) {
        setLoginError(
          'Login Google tidak didukung langsung di dalam WebView APK. Gunakan Login Manual di bawah, atau salin link aplikasi dan buka melalui browser Chrome.'
        );
      } else if (msg.includes('popup-blocked')) {
        setLoginError(
          'Pop-up login diblokir oleh browser. Izinkan pop-up untuk situs ini lalu ketuk Masuk dengan Google lagi, atau gunakan Login Manual di bawah.'
        );
      } else if (msg.includes('unauthorized-domain')) {
        setLoginError(
          'Domain aplikasi belum terdaftar di Firebase Auth untuk Login Google. Buka versi web resmi di Chrome atau gunakan Login Manual di bawah.'
        );
      } else if (msg.includes('popup-closed-by-user')) {
        setLoginError('Login Google dibatalkan. Silakan coba lagi atau gunakan Login Manual.');
      } else {
        setLoginError('Gagal terhubung ke Google Sign-In. Periksa koneksi internet atau gunakan Login Manual di bawah.');
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleCopyBrowserUrl = async () => {
    const url = getShareableBrowserLoginUrl();
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
      setCopiedWebUrl(true);
      window.setTimeout(() => setCopiedWebUrl(false), 2500);
    } catch {
      setLoginError(`Salin alamat ini lalu buka di Chrome: ${url}`);
    }
  };

  const handleManualLogin = (e: FormEvent) => {
    e.preventDefault();
    if (!manualNickname.trim()) {
      setLoginError('Isi nama panggilan setelah awalan Kakak.');
      return;
    }
    if (!manualEmail.trim() || !manualEmail.includes('@')) {
      setLoginError('Masukkan alamat email yang valid.');
      return;
    }
    if (manualPassword.trim().length < 4) {
      setLoginError('Kata sandi minimal 4 karakter.');
      return;
    }
    setLoginError('');
    setLoginMethod('manual');
    setPembinaNickname(manualNickname.trim());
    if (!fullName.trim()) {
      setFullName(manualNickname.trim());
    }
    setStep('biodata');
  };

  const handlePhotoFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setBiodataError('Pilih file foto berformat JPG, PNG, atau WebP.');
      return;
    }
    setBiodataError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPendingCropImg(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitBiodata = (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setBiodataError('Nama Lengkap wajib diisi.');
      return;
    }

    if (isPembina) {
      if (!pembinaNickname.trim()) {
        setBiodataError('Username panggilan setelah awalan Kakak wajib diisi.');
        return;
      }
      if (adminPin.trim().length < 4) {
        setBiodataError('Buat PIN Admin minimal 4 digit angka/karakter.');
        return;
      }
    } else {
      if (!asalSekolah.trim() || !nomorGudep.trim()) {
        setBiodataError('Asal Sekolah dan Nomor Gudep wajib diisi.');
        return;
      }
    }

    setBiodataError('');
    const activeEmail =
      loginMethod === 'google' ? googleEmail.trim() : manualEmail.trim();
    const resolvedUsername = isPembina
      ? formatKakakUsername(pembinaNickname)
      : formatKakakUsername(manualNickname || fullName.split(' ')[0] || 'Pramuka');

    const nextSession: AuthSession = {
      isLoggedIn: true,
      hasCompletedBiodata: true,
      loginMethod,
      email: activeEmail || initialUser.email,
    };

    const nextUser: UserProfile = {
      ...initialUser,
      name: fullName.trim(),
      usernameKakak: resolvedUsername,
      email: activeEmail || initialUser.email,
      tingkatan,
      asalSekolah: isPembina ? initialUser.asalSekolah : asalSekolah.trim(),
      nomorGudep: isPembina ? initialUser.nomorGudep : nomorGudep.trim(),
      role: isPembina ? 'pembina' : 'anggota',
      adminPin: isPembina ? adminPin.trim() : initialUser.adminPin,
      avatarUrl,
    };

    onCompleteAuth(nextSession, nextUser);
  };

  return (
    <div className="min-h-screen bg-krem dark:bg-[#181210] text-cokelat dark:text-[#F5EFE8] flex flex-col justify-center px-4 py-8">
      <div className="w-full max-w-md mx-auto space-y-4">
        {/* Identitas Atas */}
        <div className="flex items-center gap-3 px-1">
          <div className="w-10 h-10 rounded-xl bg-cokelat dark:bg-[#3A2720] text-krem font-display font-extrabold text-sm flex items-center justify-center shrink-0">
            PD
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-cokelat dark:text-[#F5EFE8] leading-tight">
              Pramuka Digital
            </h1>
            <p className="text-xs text-cokelat/75 dark:text-[#B8A39B]">
              {step === 'login'
                ? 'Masuk untuk memulai kegiatan kepramukaan'
                : 'Lengkapi data diri dan tingkatan kepramukaan'}
            </p>
          </div>
        </div>

        {step === 'login' ? (
          <div className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-5 space-y-5">
            {/* Metode 1: Login Google (Firebase Auth) */}
            {inWebView ? (
              <div className="rounded-xl bg-amber-500/12 border border-amber-500/30 p-3 text-xs text-amber-950 dark:text-amber-200 space-y-2">
                <p className="leading-relaxed">
                  Mode APK/WebView terdeteksi: gunakan <strong>Login Manual</strong> di bawah untuk langsung masuk di APK, atau salin link web untuk login Google melalui browser Chrome.
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopyBrowserUrl()}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white dark:bg-[#241B18] border border-amber-500/40 font-semibold text-cokelat dark:text-[#F5EFE8]"
                >
                  {copiedWebUrl ? 'Link Chrome Tersalin' : 'Salin Link Web (Chrome)'}
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={isGoogleLoading}
                  onClick={handleFirebaseGoogleLogin}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] hover:border-cokelat/50 text-cokelat dark:text-[#F5EFE8] font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
                    />
                  </svg>
                  <span>
                    {isGoogleLoading ? 'Menghubungkan ke Google...' : 'Masuk dengan Google'}
                  </span>
                </button>
                <p className="text-[11px] text-center text-cokelat/65 dark:text-[#B8A39B]">
                  Disarankan untuk sinkronisasi otomatis akun dan grup Pramuka Khusus di semua perangkat
                </p>
              </div>
            )}

            <div className="flex items-center gap-3 text-xs text-cokelat/60">
              <span className="h-px flex-1 bg-khaki/30" />
              <span>atau Login Manual</span>
              <span className="h-px flex-1 bg-khaki/30" />
            </div>

            {/* Metode 2: Login Manual dengan awalan paten Kakak */}
            <form onSubmit={handleManualLogin} className="space-y-3.5">
              <div>
                <label htmlFor="manual-username" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1.5">
                  Username / Panggilan
                </label>
                <div className="flex items-center rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] overflow-hidden focus-within:border-hijau focus-within:ring-2 focus-within:ring-hijau/20">
                  <span className="px-3 py-2.5 bg-cokelat/10 dark:bg-[#2C201B] border-r border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm font-bold text-cokelat dark:text-[#E8C597] select-none shrink-0">
                    Kakak
                  </span>
                  <input
                    id="manual-username"
                    type="text"
                    value={manualNickname}
                    onChange={(e) => setManualNickname(e.target.value)}
                    placeholder="nama panggilan"
                    className="w-full min-h-[44px] px-3 py-2 bg-transparent text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="manual-email" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1.5">
                  Email
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-cokelat/55 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="manual-email"
                    type="email"
                    value={manualEmail}
                    onChange={(e) => setManualEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau focus:ring-2 focus:ring-hijau/20"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="manual-password" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-cokelat/55 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="manual-password"
                    type="password"
                    value={manualPassword}
                    onChange={(e) => setManualPassword(e.target.value)}
                    placeholder="Minimal 4 karakter"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau focus:ring-2 focus:ring-hijau/20"
                    required
                  />
                </div>
              </div>

              {loginError && (
                <p className="rounded-xl bg-merah/10 border border-merah/30 px-3 py-2 text-xs font-medium text-merah">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-cokelat text-krem hover:bg-cokelat/90 text-sm font-semibold transition-colors flex items-center justify-center gap-2"
              >
                <span>Masuk Manual</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() =>
                  onCompleteAuth(
                    {
                      isLoggedIn: true,
                      hasCompletedBiodata: true,
                      loginMethod: 'manual',
                      email: initialUser.email || 'arya.pratama@pramuka.id',
                    },
                    initialUser
                  )
                }
                className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] hover:bg-khaki/20 text-cokelat dark:text-[#F5EFE8] text-xs font-semibold transition-colors"
              >
                Lihat Pratinjau Beranda Langsung
              </button>
            </form>
          </div>
        ) : (
          /* Step 2: Formulir Pengisian Data Diri & Tingkatan */
          <form
            onSubmit={handleSubmitBiodata}
            className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-khaki/25">
              <div>
                <p className="text-xs font-semibold text-hijau">
                  Login {loginMethod === 'google' ? 'Google' : 'Manual'} Berhasil
                </p>
                <h2 className="font-display text-lg font-bold text-cokelat dark:text-[#F5EFE8]">
                  Formulir Data Diri
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setStep('login')}
                className="text-xs font-medium text-cokelat/75 dark:text-[#B8A39B] hover:text-cokelat dark:hover:text-[#F5EFE8] underline"
              >
                Ganti Akun
              </button>
            </div>

            {/* Pilihan 6 Tingkatan */}
            <div>
              <span className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-2">
                Pilih Tingkatan
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {TINGKATAN_OPTIONS.map((opt) => {
                  const active = tingkatan === opt;
                  const pembinaOpt = isPembinaTingkatan(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setTingkatan(opt);
                        setBiodataError('');
                      }}
                      className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-xs font-semibold transition-colors flex items-center justify-center gap-1 ${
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

            {isPembina ? (
              /* Formulir Pembina & Pembina Damping */
              <div className="space-y-3.5">
                <div>
                  <label htmlFor="bio-pembina-name" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1.5">
                    Nama Lengkap
                  </label>
                  <input
                    id="bio-pembina-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="bio-pembina-user" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1.5">
                    Username Pembina
                  </label>
                  <div className="flex items-center rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] overflow-hidden focus-within:border-hijau">
                    <span className="px-3 py-2.5 bg-cokelat/10 dark:bg-[#2C201B] border-r border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm font-bold text-cokelat dark:text-[#E8C597] select-none shrink-0">
                      Kakak
                    </span>
                    <input
                      id="bio-pembina-user"
                      type="text"
                      value={pembinaNickname}
                      onChange={(e) => setPembinaNickname(e.target.value)}
                      placeholder="nama panggilan"
                      className="w-full min-h-[44px] px-3 py-2 bg-transparent text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="bio-pembina-pin" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1.5">
                    Buat PIN untuk Akses Dashboard Admin
                  </label>
                  <input
                    id="bio-pembina-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    value={adminPin}
                    onChange={(e) => setAdminPin(e.target.value)}
                    placeholder="Minimal 4 digit (misal: 1234)"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm font-mono text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                    required
                  />
                </div>
              </div>
            ) : (
              /* Formulir Siaga - Pandega */
              <div className="space-y-3.5">
                <div>
                  <label htmlFor="bio-student-name" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1.5">
                    Nama Lengkap
                  </label>
                  <input
                    id="bio-student-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Arya Pratama"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="bio-school" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1.5">
                      Asal Sekolah
                    </label>
                    <input
                      id="bio-school"
                      type="text"
                      value={asalSekolah}
                      onChange={(e) => setAsalSekolah(e.target.value)}
                      placeholder="SMPN 1 Nusantara"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="bio-gudep" className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1.5">
                      Nomor Gudep
                    </label>
                    <input
                      id="bio-gudep"
                      type="text"
                      value={nomorGudep}
                      onChange={(e) => setNomorGudep(e.target.value)}
                      placeholder="04.012"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm font-mono text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                      required
                    />
                  </div>
                </div>

                {/* Upload Foto */}
                <div className="space-y-2.5">
                  <span className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF]">
                    Upload Foto Profil (Opsional)
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoFileChange}
                    className="hidden"
                  />

                  <div className="flex items-center gap-3">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt="Pratinjau foto profil"
                        className="w-12 h-12 rounded-xl object-cover border border-khaki/35 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] flex items-center justify-center text-cokelat/60 shrink-0">
                        <User className="w-5 h-5" aria-hidden="true" />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] hover:bg-khaki/20 text-xs font-semibold text-cokelat dark:text-[#F5EFE8] flex items-center gap-2"
                    >
                      <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{avatarUrl ? 'Ganti Foto' : 'Pilih Foto'}</span>
                    </button>
                  </div>

                  {pendingCropImg && (
                    <AvatarCropper
                      imageSrc={pendingCropImg}
                      onSave={(cropped) => {
                        setAvatarUrl(cropped);
                        setPendingCropImg(null);
                      }}
                      onCancel={() => setPendingCropImg(null)}
                    />
                  )}
                </div>
              </div>
            )}

            {biodataError && (
              <p className="rounded-xl bg-merah/10 border border-merah/30 px-3 py-2 text-xs font-medium text-merah">
                {biodataError}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-hijau text-krem hover:bg-hijau/90 text-sm font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Simpan & Masuk ke Aplikasi</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
