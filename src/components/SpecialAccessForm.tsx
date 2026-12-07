import { Check, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';
import { FormEvent, useId, useState } from 'react';
import { AccessActivationResult } from '../types/scout';

interface SpecialAccessFormProps {
  onActivateInstitution: (
    namaPramukaKhusus: string,
    pinAkses: string
  ) => Promise<AccessActivationResult> | AccessActivationResult;
  onSuccess?: (result: AccessActivationResult) => void;
  onCancel?: () => void;
  compact?: boolean;
}

export function SpecialAccessForm({
  onActivateInstitution,
  onSuccess,
  onCancel,
  compact = false,
}: SpecialAccessFormProps) {
  const [namaPramukaKhusus, setNamaPramukaKhusus] = useState('');
  const [pinAkses, setPinAkses] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [feedback, setFeedback] = useState<AccessActivationResult | null>(null);

  const nameId = useId();
  const pinId = useId();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isChecking) return;
    setIsChecking(true);
    setFeedback(null);
    try {
      const res = await onActivateInstitution(namaPramukaKhusus, pinAkses);
      setFeedback(res);
      if (res.ok) {
        setNamaPramukaKhusus('');
        setPinAkses('');
        onSuccess?.(res);
      }
    } catch {
      setFeedback({
        ok: false,
        status: 'invalid',
        message:
          '❌ Gagal memverifikasi akses Pramuka Khusus. Periksa koneksi internet dan coba lagi.',
      });
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-xl bg-white dark:bg-[#261D19] border border-[#A1887F]/30 dark:border-[#3E2D26] space-y-3 ${
        compact ? 'p-3.5' : 'p-4'
      }`}
    >
      <div>
        <label
          htmlFor={nameId}
          className="block text-xs font-semibold text-[#4E342E] dark:text-[#F5EFE8] mb-1.5"
        >
          Nama Pramuka Khusus
        </label>
        <input
          id={nameId}
          type="text"
          value={namaPramukaKhusus}
          onChange={(e) => {
            setNamaPramukaKhusus(e.target.value);
            if (feedback) setFeedback(null);
          }}
          placeholder="Contoh: Pramuka Rajawali 04.012"
          autoComplete="off"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FAF8F5] dark:bg-[#1A1310] border border-[#A1887F]/40 dark:border-[#4A372F] text-sm text-[#4E342E] dark:text-[#F5EFE8] focus:outline-none focus:border-[#C62828]"
          required
        />
      </div>

      <div>
        <label
          htmlFor={pinId}
          className="block text-xs font-semibold text-[#4E342E] dark:text-[#F5EFE8] mb-1.5"
        >
          PIN Akses
        </label>
        <div className="relative flex items-center">
          <input
            id={pinId}
            type={showPin ? 'text' : 'password'}
            maxLength={64}
            value={pinAkses}
            onChange={(e) => {
              setPinAkses(e.target.value);
              if (feedback) setFeedback(null);
            }}
            placeholder="Masukkan PIN dari Pembina"
            autoComplete="off"
            className="w-full min-h-[44px] pl-3.5 pr-10 py-2 rounded-xl bg-[#FAF8F5] dark:bg-[#1A1310] border border-[#A1887F]/40 dark:border-[#4A372F] text-sm font-mono text-[#4E342E] dark:text-[#F5EFE8] focus:outline-none focus:border-[#C62828]"
            required
          />
          <button
            type="button"
            onClick={() => setShowPin((v) => !v)}
            aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
            className="absolute right-2 min-h-[34px] min-w-[34px] rounded-lg text-[#4E342E]/65 dark:text-[#B8A39B] hover:text-[#4E342E] dark:hover:text-[#F5EFE8] flex items-center justify-center"
          >
            {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        <p className="mt-1 text-[11px] text-[#4E342E]/65 dark:text-[#B8A39B]">
          Terbuka untuk seluruh anggota terdaftar dari Gmail, sekolah, maupun wilayah mana saja selama Nama &amp; PIN benar.
        </p>
      </div>

      {feedback?.message && (
        <p
          role="status"
          className={`rounded-xl px-3 py-2 text-xs font-medium leading-relaxed border ${
            feedback.status === 'active'
              ? 'bg-[#2E7D32]/12 border-[#2E7D32]/30 text-[#2E7D32] dark:text-[#81C784]'
              : feedback.status === 'expired' || feedback.errorCode === 'network'
              ? 'bg-amber-500/12 border-amber-500/35 text-amber-900 dark:text-amber-200'
              : 'bg-[#C62828]/10 border-[#C62828]/30 text-[#C62828] dark:text-[#FCA5A5]'
          }`}
        >
          {feedback.message}
        </p>
      )}

      <div className="flex items-center justify-end gap-2 pt-0.5">
        {onCancel && (
          <button
            type="button"
            disabled={isChecking}
            onClick={onCancel}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FAF8F5] dark:bg-[#1A1310] border border-[#A1887F]/35 dark:border-[#3E2D26] text-xs font-semibold text-[#4E342E] dark:text-[#F5EFE8] disabled:opacity-50"
          >
            Batal
          </button>
        )}
        <button
          type="submit"
          disabled={isChecking}
          className={`${
            onCancel ? 'flex-1 sm:flex-initial px-6' : 'w-full px-4'
          } min-h-[44px] py-2 rounded-xl bg-[#4E342E] hover:bg-[#3E2723] dark:bg-[#FBC02D] dark:hover:bg-[#FDD835] text-[#FAF8F5] dark:text-[#3B1A08] text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60`}
        >
          {isChecking ? (
            <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />
          ) : feedback?.ok ? (
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{isChecking ? 'Memeriksa akses...' : 'Masuk'}</span>
        </button>
      </div>
    </form>
  );
}
