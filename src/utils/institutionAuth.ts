import { AccessActivationResult, InstitutionConfig } from '../types/scout';

export function normalizeSpecialName(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function getInstitutionRemainingSeconds(
  expiresAtIso: string,
  nowMs = Date.now()
): number {
  const target = Date.parse(expiresAtIso);
  if (Number.isNaN(target)) return 0;
  return Math.max(0, Math.floor((target - nowMs) / 1000));
}

export function validateInstitutionAccess(
  institutions: InstitutionConfig[],
  namaPramukaKhusus: string,
  pinAkses: string,
  nowMs = Date.now()
): {
  result: AccessActivationResult;
  matchedInstitution?: InstitutionConfig;
  remainingSeconds: number;
} {
  const cleanName = normalizeSpecialName(namaPramukaKhusus);
  const cleanPin = pinAkses.trim();

  if (!cleanName || !cleanPin) {
    return {
      result: {
        ok: false,
        status: 'invalid',
        message:
          '❌ Nama Pramuka Khusus atau Pin Akses tidak cocok. Periksa kembali atau hubungi Pembina.',
      },
      remainingSeconds: 0,
    };
  }

  const matched = institutions.find(
    (inst) =>
      normalizeSpecialName(inst.namaPramukaKhusus) === cleanName &&
      inst.pinAkses.trim() === cleanPin
  );

  if (!matched) {
    return {
      result: {
        ok: false,
        status: 'invalid',
        message:
          '❌ Nama Pramuka Khusus atau Pin Akses tidak cocok. Periksa kembali atau hubungi Pembina.',
      },
      remainingSeconds: 0,
    };
  }

  const secs = getInstitutionRemainingSeconds(matched.pengumumanExpiresAt, nowMs);
  if (secs <= 0) {
    return {
      result: {
        ok: false,
        status: 'expired',
        institutionName: matched.namaPramukaKhusus,
        message: `✅ Kode benar untuk ${matched.namaPramukaKhusus}, tetapi masa berlaku akses sudah berakhir. Silakan hubungi Pembina untuk memperbarui.`,
      },
      matchedInstitution: matched,
      remainingSeconds: 0,
    };
  }

  return {
    result: {
      ok: true,
      status: 'active',
      institutionName: matched.namaPramukaKhusus,
      message: `✅ Berhasil masuk ke lingkungan ${matched.namaPramukaKhusus}.`,
    },
    matchedInstitution: matched,
    remainingSeconds: secs,
  };
}
