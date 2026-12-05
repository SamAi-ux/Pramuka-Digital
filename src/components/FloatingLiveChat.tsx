import {
  AlertTriangle,
  Check,
  CheckCheck,
  Download,
  FileText,
  Forward,
  Image as ImageIcon,
  MessageCircle,
  Mic,
  Paperclip,
  Send,
  Square,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  ChatMessage,
  InstitutionConfig,
  KegiatanItem,
  MateriItem,
  UserProfile,
} from '../types/scout';
import {
  buildChatAutoReply,
  createSevenDayExpiryIso,
  formatChatExpiryLabel,
  isPermanentChatMessage,
  isWithin24HoursOfExpiry,
  pruneExpiredChatMessages,
} from '../utils/chatBot';
import {
  deleteStoredFile,
  formatFileSize,
  loadStoredFile,
  readFileAsDataUrl,
  saveStoredFile,
  triggerFileDownload,
} from '../utils/fileStorage';

interface FloatingLiveChatProps {
  isInstitutionMode: boolean;
  user: UserProfile;
  institution: InstitutionConfig;
  kegiatanList: KegiatanItem[];
  materiList: MateriItem[];
  messages: ChatMessage[];
  onChangeMessages: (updater: (prev: ChatMessage[]) => ChatMessage[]) => void;
}

function ChatAttachmentPreview({
  message,
  onDownload,
}: {
  message: ChatMessage;
  onDownload: (msg: ChatMessage, resolvedUrl: string) => void;
}) {
  const [dataUrl, setDataUrl] = useState<string>(
    message.attachmentInlineUrl || ''
  );

  useEffect(() => {
    let active = true;
    if (message.attachmentInlineUrl) {
      setDataUrl(message.attachmentInlineUrl);
      return;
    }
    if (message.attachmentStorageKey) {
      loadStoredFile(message.attachmentStorageKey).then((rec) => {
        if (active && rec?.dataUrl) {
          setDataUrl(rec.dataUrl);
        }
      });
    }
    return () => {
      active = false;
    };
  }, [message.attachmentInlineUrl, message.attachmentStorageKey]);

  if (message.kind === 'image') {
    return (
      <div className="space-y-2 mt-1.5">
        {dataUrl ? (
          <img
            src={dataUrl}
            alt={message.attachmentName || 'Foto lampiran chat'}
            className="w-full max-h-48 object-cover rounded-xl border border-khaki/30 dark:border-[#3E2D26]"
          />
        ) : (
          <div className="h-24 rounded-xl bg-krem dark:bg-[#1B1310] flex items-center justify-center text-xs text-cokelat/60 dark:text-[#B8A39B]">
            Memuat foto...
          </div>
        )}
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="truncate opacity-80">
            {message.attachmentName || 'Foto'}
            {message.attachmentSize
              ? ` · ${formatFileSize(message.attachmentSize)}`
              : ''}
          </span>
          <button
            type="button"
            disabled={!dataUrl}
            onClick={() => onDownload(message, dataUrl)}
            className="px-2 py-1 rounded-lg bg-black/10 dark:bg-white/10 hover:bg-black/20 font-semibold flex items-center gap-1 shrink-0 disabled:opacity-40"
          >
            <Download className="w-3 h-3" aria-hidden="true" />
            <span>{message.downloaded ? 'Sudah Diunduh' : 'Unduh'}</span>
          </button>
        </div>
      </div>
    );
  }

  if (message.kind === 'audio') {
    return (
      <div className="space-y-1.5 mt-1.5">
        <div className="flex items-center justify-between text-[11px] font-medium">
          <span className="inline-flex items-center gap-1">
            <Mic className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Rekaman Suara</span>
          </span>
          {typeof message.audioDurationSec === 'number' && (
            <span className="font-mono">{message.audioDurationSec} detik</span>
          )}
        </div>
        {dataUrl ? (
          <audio controls src={dataUrl} className="w-full h-9" />
        ) : (
          <p className="text-[11px] opacity-75">Memuat audio...</p>
        )}
      </div>
    );
  }

  if (message.kind === 'file') {
    return (
      <div className="mt-1.5 rounded-xl bg-black/5 dark:bg-white/10 p-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-semibold truncate">
              {message.attachmentName || 'Dokumen'}
            </p>
            {message.attachmentSize && (
              <p className="text-[10px] opacity-75">
                {formatFileSize(message.attachmentSize)}
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          disabled={!dataUrl}
          onClick={() => onDownload(message, dataUrl)}
          className="px-2.5 py-1.5 rounded-lg bg-hijau text-krem text-[11px] font-semibold flex items-center gap-1 shrink-0 disabled:opacity-40"
        >
          <Download className="w-3 h-3" aria-hidden="true" />
          <span>{message.downloaded ? 'Tersimpan' : 'Unduh'}</span>
        </button>
      </div>
    );
  }

  return null;
}

export function FloatingLiveChat({
  isInstitutionMode,
  user,
  institution,
  kegiatanList,
  materiList,
  messages,
  onChangeMessages,
}: FloatingLiveChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [chatNotice, setChatNotice] = useState('');

  // Perekam suara
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordDurationRef = useRef(0);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const listBottomRef = useRef<HTMLDivElement | null>(null);
  const scopedMessages = messages.filter(
    (m) => m.institutionId === institution.id
  );
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  // Pembersihan otomatis pesan yang melewati batas 7 hari
  useEffect(() => {
    if (!isInstitutionMode) return;
    const runCleanup = () => {
      const { kept, removed } = pruneExpiredChatMessages(messagesRef.current);
      if (removed.length > 0) {
        for (const item of removed) {
          if (item.attachmentStorageKey) {
            deleteStoredFile(item.attachmentStorageKey).catch(() => {});
          }
        }
        onChangeMessages(() => kept);
      }
    };

    runCleanup();
    const timer = window.setInterval(runCleanup, 30000);
    return () => window.clearInterval(timer);
  }, [isInstitutionMode, onChangeMessages]);

  useEffect(() => {
    if (isInstitutionMode && isOpen) {
      setUnreadCount(0);
      listBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isInstitutionMode, isOpen, scopedMessages.length, isTyping]);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) {
        window.clearInterval(recordTimerRef.current);
      }
    };
  }, []);

  // Aturan tegas: hanya tampil di Pramuka Khusus (kode pembina valid)
  if (!isInstitutionMode) {
    return null;
  }

  const showTempNotice = (msg: string) => {
    setChatNotice(msg);
    window.setTimeout(() => setChatNotice(''), 3500);
  };

  const triggerBotOrPembinaReply = (
    userMsgId: string,
    queryText: string,
    kindLabel: 'text' | 'image' | 'audio' | 'file'
  ) => {
    setIsTyping(true);

    // Simulasi status pesan berubah dari Terkirim (1 centang) -> Dibaca (2 centang)
    window.setTimeout(() => {
      onChangeMessages((prev) =>
        prev.map((m) => (m.id === userMsgId ? { ...m, status: 'read' } : m))
      );
    }, 500);

    window.setTimeout(() => {
      const now = Date.now();
      let replyText: string;
      let forwarded = false;
      let senderLabel = 'Asisten Pramuka';

      if (kindLabel === 'text') {
        const res = buildChatAutoReply(queryText, {
          institution,
          kegiatanList,
          materiList,
        });
        replyText = res.replyText;
        forwarded = res.forwardedToPembina;
        senderLabel = res.senderLabel;
      } else {
        replyText =
          kindLabel === 'image'
            ? 'Foto Anda telah diterima dan diteruskan ke Pembina. Unduh foto atau tandai bintang bila ingin menyimpannya permanen.'
            : kindLabel === 'audio'
            ? 'Rekaman suara Anda telah diterima dan diteruskan ke Pembina. Tandai bintang agar tidak terhapus otomatis setelah 7 hari.'
            : 'Dokumen Anda telah diterima dan diteruskan ke Pembina. Unduh file atau tandai bintang untuk penyimpanan permanen.';
        forwarded = true;
        senderLabel = 'Sistem · Diteruskan ke Pembina';
      }

      const replyMsg: ChatMessage = {
        id: `chat-reply-${now}`,
        institutionId: institution.id,
        sender: forwarded ? 'pembina' : 'bot',
        senderLabel,
        kind: 'text',
        text: replyText,
        status: 'read',
        forwardedToPembina: forwarded,
        starred: false,
        downloaded: false,
        createdAt: new Date(now).toISOString(),
        expiresAt: createSevenDayExpiryIso(now),
      };

      onChangeMessages((prev) => [...prev, replyMsg]);
      setIsTyping(false);
      if (!isOpen) {
        setUnreadCount((c) => c + 1);
      }
    }, 1050);
  };

  const handleSendText = (e: FormEvent) => {
    e.preventDefault();
    const clean = draftText.trim();
    if (!clean) return;

    const now = Date.now();
    const msgId = `chat-u-${now}`;
    const newMsg: ChatMessage = {
      id: msgId,
      institutionId: institution.id,
      sender: 'user',
      senderLabel: user.usernameKakak || user.name,
      kind: 'text',
      text: clean,
      status: 'sent',
      starred: false,
      downloaded: false,
      createdAt: new Date(now).toISOString(),
      expiresAt: createSevenDayExpiryIso(now),
    };

    onChangeMessages((prev) => [...prev, newMsg]);
    setDraftText('');
    triggerBotOrPembinaReply(msgId, clean, 'text');
  };

  const handlePickAttachment = async (
    e: ChangeEvent<HTMLInputElement>,
    kind: 'image' | 'file'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const dataUrl = await readFileAsDataUrl(file);
      const storageKey = `chat-att-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 7)}`;
      await saveStoredFile({
        key: storageKey,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        size: file.size,
        dataUrl,
        savedAt: new Date().toISOString(),
      });

      const now = Date.now();
      const msgId = `chat-att-${now}`;
      const newMsg: ChatMessage = {
        id: msgId,
        institutionId: institution.id,
        sender: 'user',
        senderLabel: user.usernameKakak || user.name,
        kind,
        text: kind === 'image' ? 'Mengirim foto' : `Mengirim file: ${file.name}`,
        attachmentName: file.name,
        attachmentSize: file.size,
        attachmentMime: file.type,
        attachmentStorageKey: storageKey,
        status: 'sent',
        starred: false,
        downloaded: false,
        createdAt: new Date(now).toISOString(),
        expiresAt: createSevenDayExpiryIso(now),
      };

      onChangeMessages((prev) => [...prev, newMsg]);
      triggerBotOrPembinaReply(msgId, '', kind);
    } catch {
      showTempNotice('Gagal membaca lampiran. Coba pilih file yang lebih kecil.');
    }
  };

  const handleStartVoiceRecord = async () => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      showTempNotice(
        'Perekam mikrofon tidak tersedia di browser ini. Anda bisa mengirim file audio lewat ikon klip.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordChunksRef.current = [];
      recordDurationRef.current = 0;
      setRecordSeconds(0);
      setIsRecording(true);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (recordTimerRef.current) {
          window.clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        setIsRecording(false);

        const blob = new Blob(recordChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size === 0) return;

        const file = new File([blob], `rekaman-${Date.now()}.webm`, {
          type: blob.type || 'audio/webm',
        });
        const dataUrl = await readFileAsDataUrl(file);
        const storageKey = `chat-aud-${Date.now()}`;
        await saveStoredFile({
          key: storageKey,
          fileName: file.name,
          mimeType: file.type,
          size: file.size,
          dataUrl,
          savedAt: new Date().toISOString(),
        });

        const now = Date.now();
        const msgId = `chat-aud-${now}`;
        const newMsg: ChatMessage = {
          id: msgId,
          institutionId: institution.id,
          sender: 'user',
          senderLabel: user.usernameKakak || user.name,
          kind: 'audio',
          attachmentName: file.name,
          attachmentSize: file.size,
          attachmentMime: file.type,
          attachmentStorageKey: storageKey,
          audioDurationSec: Math.max(1, recordDurationRef.current),
          status: 'sent',
          starred: false,
          downloaded: false,
          createdAt: new Date(now).toISOString(),
          expiresAt: createSevenDayExpiryIso(now),
        };
        onChangeMessages((prev) => [...prev, newMsg]);
        triggerBotOrPembinaReply(msgId, '', 'audio');
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      recordTimerRef.current = window.setInterval(() => {
        recordDurationRef.current += 1;
        setRecordSeconds(recordDurationRef.current);
      }, 1000);
    } catch {
      setIsRecording(false);
      showTempNotice(
        'Izin mikrofon ditolak atau perangkat audio tidak aktif.'
      );
    }
  };

  const handleStopVoiceRecord = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleToggleStar = (id: string) => {
    onChangeMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, starred: !m.starred } : m))
    );
  };

  const handleDownloadAttachment = (msg: ChatMessage, resolvedUrl: string) => {
    if (!resolvedUrl) return;
    triggerFileDownload(
      resolvedUrl,
      msg.attachmentName || `lampiran-${msg.id}`
    );
    onChangeMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, downloaded: true } : m))
    );
    showTempNotice(
      'File diunduh dan ditandai tersimpan permanen (tidak terhapus otomatis).'
    );
  };

  const handleDeleteSingleMessage = (msg: ChatMessage) => {
    if (msg.attachmentStorageKey) {
      deleteStoredFile(msg.attachmentStorageKey).catch(() => {});
    }
    onChangeMessages((prev) => prev.filter((m) => m.id !== msg.id));
  };

  const nowMs = Date.now();

  return (
    <>
      {/* Tombol Gelembung Chat Mengambang — Kanan Bawah Layar (Hanya di Pramuka Khusus) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Buka Live Chat Pembina"
          className="fixed bottom-20 right-4 z-40 min-h-[54px] px-4 rounded-full bg-gradient-to-r from-[#C62828] to-[#EA580C] hover:brightness-105 text-white shadow-lg border-2 border-[#FBC02D] flex items-center gap-2 transition-transform active:scale-95"
        >
          <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="text-xs font-bold tracking-tight">Live Chat</span>
          {unreadCount > 0 && (
            <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#FBC02D] text-[#3E2723] text-[11px] font-bold flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </button>
      )}

      {/* Jendela Live Chat Mengambang */}
      {isOpen && (
        <section
          aria-label="Live Chat Pramuka Khusus"
          className="fixed inset-x-3 bottom-20 sm:left-auto sm:right-5 sm:w-[400px] h-[510px] max-h-[75vh] z-50 rounded-2xl bg-white dark:bg-[#241B18] border border-[#EA580C]/40 dark:border-[#5E3B2E] shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header Chat */}
          <header className="px-4 py-3 bg-gradient-to-r from-[#C62828] via-[#E65100] to-[#F59E0B] text-white flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <p className="font-display font-bold text-sm truncate">
                Live Chat · {institution.namaPramukaKhusus}
              </p>
              <p className="text-[11px] text-[#FFF8E7] truncate">
                {isTyping
                  ? 'Sedang mengetik...'
                  : 'Asisten Otomatis & Pembina Aktif'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Tutup Live Chat"
              className="min-h-[36px] min-w-[36px] rounded-xl bg-black/20 hover:bg-black/30 flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </header>

          {/* Info aturan 7 hari vs permanen */}
          <div className="px-3.5 py-2 bg-[#FFF7ED] dark:bg-[#1B1310] border-b border-khaki/25 dark:border-[#3E2D26] text-[10px] text-cokelat/80 dark:text-[#D7C4B8] flex flex-wrap items-center justify-between gap-1 shrink-0">
            <span>🔴 Hapus otomatis 7 hari (teks, suara, belum diunduh)</span>
            <span className="text-hijau dark:text-[#81C784] font-semibold">
              🟢 Bintang / diunduh: Permanen
            </span>
          </div>

          {chatNotice && (
            <div className="px-3.5 py-1.5 bg-hijau/15 text-hijau dark:text-[#81C784] text-[11px] font-medium shrink-0">
              {chatNotice}
            </div>
          )}

          {/* Daftar Pesan */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#FAF8F5] dark:bg-[#181210]">
            {scopedMessages.length === 0 ? (
              <p className="text-center text-xs text-cokelat/60 dark:text-[#B8A39B] py-10">
                Belum ada percakapan untuk {institution.namaPramukaKhusus}. Mulai kirim pesan, foto, rekaman suara, atau file.
              </p>
            ) : (
              scopedMessages.map((msg) => {
                const isUser = msg.sender === 'user';
                const permanent = isPermanentChatMessage(msg);
                const nearExpiry = isWithin24HoursOfExpiry(msg, nowMs);
                const timeStr = new Date(msg.createdAt).toLocaleTimeString(
                  'id-ID',
                  { hour: '2-digit', minute: '2-digit' }
                );

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      isUser ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs space-y-1.5 border ${
                        isUser
                          ? 'bg-[#4E342E] text-[#FAF8F5] border-[#4E342E] dark:bg-[#3A2822]'
                          : 'bg-white dark:bg-[#241B18] text-[#4E342E] dark:text-[#F5EFE8] border-khaki/30 dark:border-[#3E2D26]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 text-[10px] opacity-80">
                        <span className="font-semibold flex items-center gap-1">
                          {msg.forwardedToPembina && (
                            <Forward className="w-3 h-3" aria-hidden="true" />
                          )}
                          <span>{msg.senderLabel}</span>
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleStar(msg.id)}
                            aria-label={
                              msg.starred
                                ? 'Hapus bintang penting'
                                : 'Bintangi pesan agar tersimpan permanen'
                            }
                            title={
                              msg.starred
                                ? 'Tersimpan permanen (Dibintangi)'
                                : 'Bintangi agar tidak terhapus otomatis'
                            }
                            className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                msg.starred
                                  ? 'fill-[#FBC02D] text-[#FBC02D]'
                                  : ''
                              }`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSingleMessage(msg)}
                            aria-label="Hapus pesan ini"
                            className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 opacity-70 hover:opacity-100"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {msg.text && (
                        <p className="leading-relaxed whitespace-pre-wrap">
                          {msg.text}
                        </p>
                      )}

                      {msg.kind !== 'text' && (
                        <ChatAttachmentPreview
                          message={msg}
                          onDownload={handleDownloadAttachment}
                        />
                      )}

                      {/* Peringatan 24 jam sebelum terhapus */}
                      {nearExpiry && (
                        <div className="rounded-lg bg-merah/15 dark:bg-merah/25 text-merah dark:text-[#FCA5A5] px-2 py-1 text-[10px] font-semibold flex items-center gap-1">
                          <AlertTriangle
                            className="w-3 h-3 shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            Pesan ini akan kedaluwarsa dalam 24 jam lagi
                          </span>
                        </div>
                      )}

                      {/* Footer status baca & label retensi 7 hari vs permanen */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[10px] opacity-85">
                        <span
                          className={
                            permanent
                              ? isUser
                                ? 'text-[#A5D6A7] font-semibold'
                                : 'text-hijau dark:text-[#81C784] font-semibold'
                              : ''
                          }
                        >
                          {permanent
                            ? msg.starred
                              ? '🟢 Tersimpan (Dibintangi)'
                              : '🟢 Tersimpan (Sudah diunduh)'
                            : `🔴 ${formatChatExpiryLabel(msg.expiresAt)}`}
                        </span>

                        <span className="inline-flex items-center gap-1 font-mono">
                          <span>{timeStr}</span>
                          {isUser &&
                            (msg.status === 'read' ? (
                              <span
                                className="inline-flex items-center gap-0.5 text-[#81C784] font-sans font-semibold"
                                title="Dibaca"
                              >
                                <CheckCheck
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                <span>Dibaca</span>
                              </span>
                            ) : (
                              <span
                                className="inline-flex items-center gap-0.5 font-sans"
                                title="Terkirim"
                              >
                                <Check
                                  className="w-3 h-3"
                                  aria-hidden="true"
                                />
                                <span>Terkirim</span>
                              </span>
                            ))}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            {isTyping && (
              <div className="flex items-start">
                <div className="rounded-2xl px-3.5 py-2 bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] text-xs text-cokelat/75 dark:text-[#B8A39B] italic">
                  Sedang mengetik...
                </div>
              </div>
            )}

            <div ref={listBottomRef} />
          </div>

          {/* Bar Input Composer */}
          <form
            onSubmit={handleSendText}
            className="p-2.5 bg-white dark:bg-[#241B18] border-t border-khaki/25 dark:border-[#3E2D26] space-y-2 shrink-0"
          >
            {isRecording && (
              <div className="px-3 py-1.5 rounded-xl bg-merah/10 text-merah dark:text-[#FCA5A5] text-xs font-semibold flex items-center justify-between">
                <span>Merekam suara... {recordSeconds} detik</span>
                <button
                  type="button"
                  onClick={handleStopVoiceRecord}
                  className="px-2.5 py-1 rounded-lg bg-merah text-white text-[11px] flex items-center gap-1"
                >
                  <Square className="w-3 h-3" />
                  <span>Selesai & Kirim</span>
                </button>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handlePickAttachment(e, 'image')}
                className="sr-only"
              />
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,audio/*,*/*"
                onChange={(e) => handlePickAttachment(e, 'file')}
                className="sr-only"
              />

              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                aria-label="Kirim foto"
                title="Kirim foto"
                className="min-h-[38px] min-w-[36px] rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-cokelat dark:text-[#F5EFE8] flex items-center justify-center shrink-0"
              >
                <ImageIcon className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Kirim file dokumen"
                title="Kirim file"
                className="min-h-[38px] min-w-[36px] rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-cokelat dark:text-[#F5EFE8] flex items-center justify-center shrink-0"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={
                  isRecording ? handleStopVoiceRecord : handleStartVoiceRecord
                }
                aria-label={isRecording ? 'Hentikan rekaman suara' : 'Rekam suara'}
                title="Rekam suara"
                className={`min-h-[38px] min-w-[36px] rounded-xl border flex items-center justify-center shrink-0 ${
                  isRecording
                    ? 'bg-merah text-white border-merah'
                    : 'bg-krem dark:bg-[#1B1310] border-khaki/35 dark:border-[#3E2D26] text-cokelat dark:text-[#F5EFE8]'
                }`}
              >
                {isRecording ? (
                  <Square className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>

              <input
                type="text"
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder="Tulis pesan untuk Pembina..."
                className="flex-1 min-w-0 min-h-[38px] px-3 py-1.5 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-xs text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-[#EA580C]"
              />

              <button
                type="submit"
                disabled={!draftText.trim()}
                aria-label="Kirim pesan"
                className="min-h-[38px] min-w-[40px] rounded-xl bg-[#FBC02D] hover:brightness-95 disabled:opacity-45 text-[#3E2723] font-bold flex items-center justify-center shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </section>
      )}
    </>
  );
}
