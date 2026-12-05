import {
  ChatMessage,
  InstitutionConfig,
  KegiatanItem,
  MateriItem,
} from '../types/scout';

export const CHAT_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
export const CHAT_WARNING_WINDOW_MS = 24 * 60 * 60 * 1000;

export function createSevenDayExpiryIso(fromMs = Date.now()): string {
  return new Date(fromMs + CHAT_RETENTION_MS).toISOString();
}

export function isPermanentChatMessage(msg: ChatMessage): boolean {
  if (msg.starred) return true;
  if (msg.downloaded && (msg.kind === 'image' || msg.kind === 'file')) {
    return true;
  }
  return false;
}

export function isWithin24HoursOfExpiry(
  msg: ChatMessage,
  nowMs = Date.now()
): boolean {
  if (isPermanentChatMessage(msg)) return false;
  const expiresMs = Date.parse(msg.expiresAt);
  if (Number.isNaN(expiresMs)) return false;
  const remaining = expiresMs - nowMs;
  return remaining > 0 && remaining <= CHAT_WARNING_WINDOW_MS;
}

export function isChatMessageExpired(
  msg: ChatMessage,
  nowMs = Date.now()
): boolean {
  if (isPermanentChatMessage(msg)) return false;
  const expiresMs = Date.parse(msg.expiresAt);
  if (Number.isNaN(expiresMs)) return false;
  return expiresMs <= nowMs;
}

export function pruneExpiredChatMessages(
  messages: ChatMessage[],
  nowMs = Date.now()
): { kept: ChatMessage[]; removed: ChatMessage[] } {
  const kept: ChatMessage[] = [];
  const removed: ChatMessage[] = [];
  for (const msg of messages) {
    if (isChatMessageExpired(msg, nowMs)) {
      removed.push(msg);
    } else {
      kept.push(msg);
    }
  }
  return { kept, removed };
}

/**
 * Format label kecil: "Akan dihapus dd/mm/jj" (dd=tanggal, mm=bulan, jj=jam).
 */
export function formatChatExpiryLabel(expiresAtIso: string): string {
  const ts = Date.parse(expiresAtIso);
  if (Number.isNaN(ts)) return 'Akan dihapus 7 hari';
  const d = new Date(ts);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const jj = String(d.getHours()).padStart(2, '0');
  return `Akan dihapus ${dd}/${mm}/${jj}`;
}

export interface AutoReplyResult {
  replyText: string;
  forwardedToPembina: boolean;
  senderLabel: string;
}

export function buildChatAutoReply(
  userInput: string,
  context: {
    institution: InstitutionConfig;
    kegiatanList: KegiatanItem[];
    materiList: MateriItem[];
  }
): AutoReplyResult {
  const q = userInput.trim().toLowerCase();
  if (!q) {
    return {
      replyText:
        'Pesan diterima. Pembina dapat meninjau lampiran atau pertanyaan Anda di ruang chat ini.',
      forwardedToPembina: false,
      senderLabel: 'Asisten Pramuka',
    };
  }

  // 1. Sapaan singkat
  if (/^(halo|hai|assalamu|selamat\s+(pagi|siang|sore|malam)|salam\s+pramuka)/.test(q)) {
    return {
      replyText: `Salam Pramuka! Ada yang bisa dibantu terkait kegiatan ${context.institution.namaPramukaKhusus}, materi, SKU, atau pengumuman Pembina?`,
      forwardedToPembina: false,
      senderLabel: 'Asisten Pramuka',
    };
  }

  // 2. Pengumuman / tugas khusus pembina
  if (q.includes('pengumuman') || q.includes('tugas khusus') || q.includes('instruksi')) {
    return {
      replyText: `Pengumuman aktif (${context.institution.pengumumanJudul}): ${context.institution.pengumumanIsi}`,
      forwardedToPembina: false,
      senderLabel: 'Asisten Pramuka',
    };
  }

  // 3. Jadwal / agenda kegiatan
  if (
    q.includes('jadwal') ||
    q.includes('kegiatan') ||
    q.includes('latihan') ||
    q.includes('persami') ||
    q.includes('acara')
  ) {
    const upcoming = context.kegiatanList.filter((k) => k.status !== 'Selesai');
    if (upcoming.length > 0) {
      const top = upcoming[0];
      return {
        replyText: `Agenda terdekat: "${top.title}" pada ${top.date} (${top.time}) di ${top.location}. Cek tab Kegiatan untuk detail lengkapnya.`,
        forwardedToPembina: false,
        senderLabel: 'Asisten Pramuka',
      };
    }
  }

  // 4. Materi / file / unduh dokumen
  if (
    q.includes('materi') ||
    q.includes('modul') ||
    q.includes('pdf') ||
    q.includes('word') ||
    q.includes('excel') ||
    q.includes('unduh') ||
    q.includes('download')
  ) {
    const publishedCount = context.materiList.filter((m) => m.isPublished !== false).length;
    return {
      replyText: `Saat ini tersedia ${publishedCount} materi terbit di tab Materi (termasuk folder & dokumen Word/Excel/PDF). Ketuk salah satu item untuk membaca langsung atau menekan tombol "Unduh File Asli".`,
      forwardedToPembina: false,
      senderLabel: 'Asisten Pramuka',
    };
  }

  // 5. Check-in harian & poin
  if (q.includes('check-in') || q.includes('checkin') || q.includes('poin') || q.includes('berita')) {
    return {
      replyText:
        'Check-in Harian tersedia di halaman Beranda (+10 poin per hari). Setelah diklaim, kartu Check-in otomatis berganti menjadi kartu Berita Pramuka Nasional.',
      forwardedToPembina: false,
      senderLabel: 'Asisten Pramuka',
    };
  }

  // 6. SKU
  if (q.includes('sku') || q.includes('syarat kecakapan')) {
    return {
      replyText:
        'Daftar butir SKU Tahap 1 ada di tab Materi → sub-tab SKU Tahap 1. Ketuk setiap butir untuk menandai capaian uji Pembina.',
      forwardedToPembina: false,
      senderLabel: 'Asisten Pramuka',
    };
  }

  // 7. Sandi, Morse, Semaphore, Kompas, P3K
  if (q.includes('morse') || q.includes('sandi') || q.includes('semaphore') || q.includes('kompas')) {
    return {
      replyText:
        'Gunakan tab Lab (Kompas, Sandi Geser, P3K, Semaphore, Morse) atau buka langsung dari Toolbox di Beranda untuk latihan interaktif.',
      forwardedToPembina: false,
      senderLabel: 'Asisten Pramuka',
    };
  }

  if (q.includes('p3k') || q.includes('keseleo') || q.includes('rice') || q.includes('luka')) {
    return {
      replyText:
        'Untuk keseleo ringan gunakan metode RICE (Rest, Ice, Compression, Elevation). Panduan lengkap skenario P3K tersedia di Lab → P3K.',
      forwardedToPembina: false,
      senderLabel: 'Asisten Pramuka',
    };
  }

  // 8. Tidak ada di FAQ -> teruskan ke Pembina
  return {
    replyText:
      'Pertanyaan Anda di luar panduan otomatis dan telah diteruskan ke Pembina. Pembina akan meninjau serta membalas pesan ini secepatnya. (Tandai bintang jika pesan ini penting agar tidak terhapus otomatis setelah 7 hari.)',
    forwardedToPembina: true,
    senderLabel: 'Sistem · Diteruskan ke Pembina',
  };
}

export function createInitialPembinaChatMessages(
  institution: InstitutionConfig
): ChatMessage[] {
  const now = Date.now();
  return [
    {
      id: `chat-welcome-${institution.id}`,
      institutionId: institution.id,
      sender: 'bot',
      senderLabel: 'Asisten Pramuka',
      kind: 'text',
      text: `Selamat datang di Live Chat Khusus ${institution.namaPramukaKhusus}. Tanyakan jadwal, SKU, materi, atau kirim foto/suara/file untuk Pembina. Pesan biasa otomatis dihapus setelah 7 hari kecuali dibintangi atau file sudah diunduh.`,
      status: 'read',
      starred: true,
      downloaded: false,
      createdAt: new Date(now - 60 * 60 * 1000).toISOString(),
      expiresAt: createSevenDayExpiryIso(now),
    },
    {
      id: `chat-notice-${institution.id}`,
      institutionId: institution.id,
      sender: 'pembina',
      senderLabel: `Pembina ${institution.nomorGudep}`,
      kind: 'text',
      text: `Pengingat latihan: ${institution.pengumumanIsi}`,
      status: 'read',
      starred: false,
      downloaded: false,
      createdAt: new Date(now - (6 * 24 + 6) * 60 * 60 * 1000).toISOString(),
      // ~18 jam sebelum kedaluwarsa agar peringatan 24 jam terlihat langsung
      expiresAt: new Date(now + 18 * 60 * 60 * 1000).toISOString(),
    },
  ];
}
