import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  Bold,
  Check,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Save,
  Strikethrough,
  Underline,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { TOOLBOX_TOOLS } from '../data/initialData';
import {
  ContentModuleType,
  EditorTarget,
  KegiatanItem,
  KegiatanStatus,
  LabTaskItem,
  LabToolKey,
  MateriItem,
} from '../types/scout';
import {
  buildKegiatanDefaultHtml,
  buildLabTaskDefaultHtml,
  buildMateriDefaultHtml,
  escapeHtmlText,
  parseVideoEmbed,
  sanitizeRichHtml,
  sanitizeSafeHttpUrl,
  sanitizeSafeImageSrc,
  stripHtmlToText,
} from '../utils/richContent';

export interface SaveEditorPayload {
  mode: 'create' | 'edit';
  moduleType: ContentModuleType;
  itemId?: string;
  materiData?: Omit<MateriItem, 'id' | 'completed'>;
  kegiatanData?: Omit<KegiatanItem, 'id' | 'joined'>;
  labData?: Omit<LabTaskItem, 'id' | 'completed'>;
}

interface ContentEditorPageProps {
  target: EditorTarget;
  existingMateri?: MateriItem;
  existingKegiatan?: KegiatanItem;
  existingLabTask?: LabTaskItem;
  onSave: (payload: SaveEditorPayload) => void;
  onCancel: () => void;
}

type ModalKind = null | 'image' | 'video' | 'link';

const MODULE_LABELS: Record<ContentModuleType, string> = {
  materi: 'Materi',
  kegiatan: 'Kegiatan',
  lab: 'Lab',
};

const MATERI_CATEGORY_OPTIONS = [
  'Kepramukaan',
  'Pioneering & Sandi',
  'Kesehatan & Survival',
];

const KEGIATAN_CATEGORY_OPTIONS = [
  'Latihan Rutin',
  'Latihan Khusus',
  'Pelatihan Teknis',
  'Perkemahan',
  'Bakti Sosial',
  'Upacara',
  'Ujian SKU',
];

const LAB_CATEGORY_OPTIONS = [
  'Navigasi & Kompas',
  'Sandi & Isyarat',
  'Pertolongan Pertama (P3K)',
  'Tali-temali & Pionering',
];

const KEGIATAN_STATUS_OPTIONS: KegiatanStatus[] = ['Wajib', 'Terjadwal', 'Selesai'];

const FONT_FAMILIES = [
  { label: 'Default (DM Sans)', value: "'DM Sans', sans-serif" },
  { label: 'Modern (Jakarta Sans)', value: "'Plus Jakarta Sans', sans-serif" },
  { label: 'Klasik (Georgia Serif)', value: 'Georgia, serif' },
  { label: 'Kode / Sandi (Mono)', value: "'JetBrains Mono', monospace" },
];

const TEXT_STYLES = [
  { label: 'Teks Normal', value: 'p' },
  { label: 'Judul Besar (H1)', value: 'h1' },
  { label: 'Subjudul (H2)', value: 'h2' },
  { label: 'Bagian (H3)', value: 'h3' },
  { label: 'Kutipan', value: 'blockquote' },
  { label: 'Ukuran Kecil (13px)', value: 'size:13px' },
  { label: 'Ukuran Besar (18px)', value: 'size:18px' },
];

async function compressImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Gambar kosong.'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxWidth = 960;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(result);
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function ContentEditorPage({
  target,
  existingMateri,
  existingKegiatan,
  existingLabTask,
  onSave,
  onCancel,
}: ContentEditorPageProps) {
  const isEdit = target.mode === 'edit';
  const [moduleType, setModuleType] = useState<ContentModuleType>(target.moduleType);

  const initialTitle = useMemo(() => {
    if (!isEdit) return '';
    if (target.moduleType === 'materi') return existingMateri?.title || '';
    if (target.moduleType === 'kegiatan') return existingKegiatan?.title || '';
    return existingLabTask?.title || '';
  }, [isEdit, target.moduleType, existingMateri, existingKegiatan, existingLabTask]);

  const initialCategory = useMemo(() => {
    if (!isEdit) {
      if (target.moduleType === 'materi') return 'Kepramukaan';
      if (target.moduleType === 'kegiatan') return 'Latihan Rutin';
      return 'Navigasi & Kompas';
    }
    if (target.moduleType === 'materi') return existingMateri?.category || 'Kepramukaan';
    if (target.moduleType === 'kegiatan') return existingKegiatan?.category || 'Latihan Rutin';
    return existingLabTask?.category || 'Navigasi & Kompas';
  }, [isEdit, target.moduleType, existingMateri, existingKegiatan, existingLabTask]);

  const initialEditorHtml = useMemo(() => {
    if (!isEdit) return '';
    if (target.moduleType === 'materi' && existingMateri) {
      return sanitizeRichHtml(buildMateriDefaultHtml(existingMateri));
    }
    if (target.moduleType === 'kegiatan' && existingKegiatan) {
      return sanitizeRichHtml(buildKegiatanDefaultHtml(existingKegiatan));
    }
    if (target.moduleType === 'lab' && existingLabTask) {
      return sanitizeRichHtml(buildLabTaskDefaultHtml(existingLabTask));
    }
    return '';
  }, [isEdit, target.moduleType, existingMateri, existingKegiatan, existingLabTask]);

  const [title, setTitle] = useState(initialTitle);
  const [category, setCategory] = useState(initialCategory);

  // Module-specific compact fields
  const [duration, setDuration] = useState(existingMateri?.duration || '8 menit baca');
  const [kegDate, setKegDate] = useState(existingKegiatan?.date || '');
  const [kegTime, setKegTime] = useState(existingKegiatan?.time || '14.30 – 17.00 WIB');
  const [kegLocation, setKegLocation] = useState(existingKegiatan?.location || '');
  const [kegStatus, setKegStatus] = useState<KegiatanStatus>(
    existingKegiatan?.status || 'Terjadwal'
  );
  const [labTool, setLabTool] = useState<LabToolKey>(existingLabTask?.tool || 'kompas');
  const [labPoints, setLabPoints] = useState<number>(existingLabTask?.points || 20);

  // Rich text editor refs & state
  const editorRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const [hasBodyContent, setHasBodyContent] = useState<boolean>(
    () => stripHtmlToText(initialEditorHtml).length > 0 || /<(img|iframe|video)/i.test(initialEditorHtml)
  );
  const [fontFamily, setFontFamily] = useState(FONT_FAMILIES[0].value);
  const [textStyle, setTextStyle] = useState('p');
  const [formError, setFormError] = useState('');

  // Inline modals for Image, Video, Link
  const [activeModal, setActiveModal] = useState<ModalKind>(null);
  const [modalError, setModalError] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [imageAltInput, setImageAltInput] = useState('');
  const [imageDataPreview, setImageDataPreview] = useState('');
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [linkTextInput, setLinkTextInput] = useState('');
  const [linkUrlInput, setLinkUrlInput] = useState('');

  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = initialEditorHtml;
    }
  }, [initialEditorHtml]);

  const categorySuggestions = useMemo(() => {
    if (moduleType === 'materi') return MATERI_CATEGORY_OPTIONS;
    if (moduleType === 'kegiatan') return KEGIATAN_CATEGORY_OPTIONS;
    return LAB_CATEGORY_OPTIONS;
  }, [moduleType]);

  const handleModuleSwitch = (nextModule: ContentModuleType) => {
    setModuleType(nextModule);
    if (nextModule === 'materi' && !MATERI_CATEGORY_OPTIONS.includes(category)) {
      setCategory(MATERI_CATEGORY_OPTIONS[0]);
    } else if (nextModule === 'kegiatan' && !KEGIATAN_CATEGORY_OPTIONS.includes(category)) {
      setCategory(KEGIATAN_CATEGORY_OPTIONS[0]);
    } else if (nextModule === 'lab' && !LAB_CATEGORY_OPTIONS.includes(category)) {
      setCategory(LAB_CATEGORY_OPTIONS[0]);
    }
  };

  const syncBodyFlag = () => {
    const html = editorRef.current?.innerHTML || '';
    setHasBodyContent(
      stripHtmlToText(html).length > 0 || /<(img|iframe|video)/i.test(html)
    );
  };

  const saveSelectionRange = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !editorRef.current) return;
    const range = sel.getRangeAt(0);
    if (editorRef.current.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  };

  const restoreSelectionRange = () => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const sel = window.getSelection();
    if (!sel) return;
    if (savedRangeRef.current && editor.contains(savedRangeRef.current.commonAncestorContainer)) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    } else {
      const range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
    }
  };

  const runExecCommand = (command: string, value?: string) => {
    restoreSelectionRange();
    try {
      document.execCommand('styleWithCSS', false, 'true');
      document.execCommand(command, false, value);
    } catch {
      // Fallback ignored if command unsupported
    }
    saveSelectionRange();
    syncBodyFlag();
  };

  const insertHtmlAtCursor = (snippetHtml: string) => {
    restoreSelectionRange();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const temp = document.createElement('div');
      temp.innerHTML = snippetHtml;
      const frag = document.createDocumentFragment();
      let lastNode: Node | null = null;
      while (temp.firstChild) {
        lastNode = frag.appendChild(temp.firstChild);
      }
      range.insertNode(frag);
      if (lastNode) {
        const nextRange = document.createRange();
        nextRange.setStartAfter(lastNode);
        nextRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(nextRange);
        savedRangeRef.current = nextRange.cloneRange();
      }
    } else if (editorRef.current) {
      editorRef.current.insertAdjacentHTML('beforeend', snippetHtml);
    }
    syncBodyFlag();
  };

  const handleApplyFontFamily = (nextFont: string) => {
    setFontFamily(nextFont);
    restoreSelectionRange();
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) {
      const selectedText = sel.toString();
      if (selectedText) {
        insertHtmlAtCursor(
          `<span style="font-family: ${escapeHtmlText(nextFont)};">${escapeHtmlText(selectedText)}</span>`
        );
        return;
      }
    }
    runExecCommand('fontName', nextFont);
  };

  const handleApplyTextStyle = (nextStyle: string) => {
    setTextStyle(nextStyle);
    restoreSelectionRange();
    if (nextStyle.startsWith('size:')) {
      const sizeVal = nextStyle.replace('size:', '');
      const sel = window.getSelection();
      const selectedText = sel && !sel.isCollapsed ? sel.toString() : 'Teks';
      insertHtmlAtCursor(
        `<span style="font-size: ${escapeHtmlText(sizeVal)};">${escapeHtmlText(selectedText)}</span>`
      );
      return;
    }
    runExecCommand('formatBlock', nextStyle);
  };

  const openModal = (kind: ModalKind) => {
    saveSelectionRange();
    setModalError('');
    if (kind === 'link') {
      const selText = window.getSelection()?.toString().trim() || '';
      setLinkTextInput(selText);
      setLinkUrlInput('');
    } else if (kind === 'image') {
      setImageUrlInput('');
      setImageAltInput('');
      setImageDataPreview('');
    } else if (kind === 'video') {
      setVideoUrlInput('');
    }
    setActiveModal(kind);
  };

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setModalError('Pilih file gambar (JPG, PNG, WebP, atau GIF).');
      return;
    }
    try {
      setModalError('');
      const dataUrl = await compressImageFileToDataUrl(file);
      setImageDataPreview(dataUrl);
      setImageUrlInput('');
      if (!imageAltInput) {
        setImageAltInput(file.name.replace(/\.[^.]+$/, ''));
      }
    } catch {
      setModalError('Gambar gagal diproses. Coba file lain atau masukkan URL gambar.');
    }
  };

  const handleConfirmInsertImage = () => {
    const raw = imageDataPreview || imageUrlInput;
    const safeSrc = sanitizeSafeImageSrc(raw);
    if (!safeSrc) {
      setModalError('Masukkan URL gambar yang valid (https://...) atau unggah file gambar.');
      return;
    }
    const alt = escapeHtmlText(imageAltInput.trim() || title.trim() || 'Ilustrasi Pramuka');
    insertHtmlAtCursor(
      `<figure><img src="${safeSrc}" alt="${alt}" /></figure><p><br/></p>`
    );
    setActiveModal(null);
  };

  const handleConfirmInsertVideo = () => {
    const embed = parseVideoEmbed(videoUrlInput);
    if (!embed) {
      setModalError(
        'Gunakan tautan YouTube (youtube.com / youtu.be), Vimeo, atau URL langsung .mp4.'
      );
      return;
    }
    if (embed.type === 'iframe') {
      insertHtmlAtCursor(
        `<div data-scout-video="1"><iframe src="${embed.src}" title="Video Pembelajaran Pramuka" allowfullscreen="true"></iframe></div><p><br/></p>`
      );
    } else {
      insertHtmlAtCursor(
        `<video src="${embed.src}" controls="true"></video><p><br/></p>`
      );
    }
    setActiveModal(null);
  };

  const handleConfirmInsertLink = () => {
    const safeHref = sanitizeSafeHttpUrl(linkUrlInput);
    if (!safeHref) {
      setModalError('Masukkan URL tautan yang valid, misalnya https://pramuka.or.id.');
      return;
    }
    const label = escapeHtmlText(linkTextInput.trim() || safeHref);
    insertHtmlAtCursor(
      `<a href="${escapeHtmlText(safeHref)}" target="_blank" rel="noopener noreferrer">${label}</a>&nbsp;`
    );
    setActiveModal(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanTitle = title.trim();
    const cleanCategory = category.trim();
    if (!cleanTitle) {
      setFormError('Judul konten wajib diisi.');
      return;
    }
    if (!cleanCategory) {
      setFormError('Kategori wajib dipilih atau diisi.');
      return;
    }

    const rawHtml = editorRef.current?.innerHTML || '';
    const cleanHtml = sanitizeRichHtml(rawHtml);
    const plainText = stripHtmlToText(cleanHtml);
    const hasMedia = /<(img|iframe|video)/i.test(cleanHtml);

    if (!plainText && !hasMedia) {
      setFormError('Isi konten pada area editor tidak boleh kosong.');
      return;
    }

    if (moduleType === 'kegiatan' && (!kegDate.trim() || !kegLocation.trim())) {
      setFormError('Untuk kegiatan, isi juga Tanggal dan Lokasi pelaksanaan.');
      return;
    }

    const nowIso = new Date().toISOString();

    if (moduleType === 'materi') {
      const summaryText =
        plainText.slice(0, 180) + (plainText.length > 180 ? '...' : '') || cleanTitle;
      onSave({
        mode: target.mode,
        moduleType: 'materi',
        itemId: target.itemId,
        materiData: {
          title: cleanTitle,
          category: cleanCategory,
          duration: duration.trim() || '8 menit baca',
          summary: summaryText,
          points: existingMateri?.points?.length
            ? existingMateri.points
            : [summaryText],
          contentHtml: cleanHtml,
          updatedAt: nowIso,
        },
      });
      return;
    }

    if (moduleType === 'kegiatan') {
      onSave({
        mode: target.mode,
        moduleType: 'kegiatan',
        itemId: target.itemId,
        kegiatanData: {
          title: cleanTitle,
          date: kegDate.trim(),
          time: kegTime.trim() || '14.30 WIB',
          location: kegLocation.trim(),
          category: cleanCategory,
          status: kegStatus,
          contentHtml: cleanHtml,
          updatedAt: nowIso,
        },
      });
      return;
    }

    const instrText =
      plainText.slice(0, 160) + (plainText.length > 160 ? '...' : '') || cleanTitle;
    onSave({
      mode: target.mode,
      moduleType: 'lab',
      itemId: target.itemId,
      labData: {
        title: cleanTitle,
        category: cleanCategory,
        tool: labTool,
        instruction: instrText,
        points: Math.max(5, Number(labPoints) || 15),
        contentHtml: cleanHtml,
        updatedAt: nowIso,
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Header Editor Terpisah */}
      <section className="rounded-2xl bg-cokelat text-krem p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-krem/15 hover:bg-krem/25 text-krem text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kembali</span>
          </button>

          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#E8C597] uppercase tracking-wide">
              {isEdit ? 'Edit Konten' : 'Tambah Konten Baru'} · {MODULE_LABELS[moduleType]}
            </p>
            <h1 className="font-display text-base sm:text-lg font-bold text-krem truncate">
              {isEdit ? title || 'Sunting Item' : `Buat ${MODULE_LABELS[moduleType]} Baru`}
            </h1>
          </div>
        </div>

        <button
          type="submit"
          className="min-h-[42px] px-4 py-2 rounded-xl bg-hijau hover:bg-hijau/90 text-krem text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors shrink-0"
        >
          <Save className="w-4 h-4" aria-hidden="true" />
          <span>{isEdit ? 'Simpan Perubahan' : 'Terbitkan Konten'}</span>
        </button>
      </section>

      {formError && (
        <div className="rounded-2xl bg-merah/12 border border-merah/35 px-4 py-3 text-xs font-semibold text-merah dark:text-[#F28B82]">
          {formError}
        </div>
      )}

      {/* Baris Atas 2 Kolom: Kiri = Judul | Kanan = Kategori */}
      <section className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {/* Kolom Kiri: Judul */}
          <div>
            <label
              htmlFor="editor-judul"
              className="block text-xs font-semibold text-cokelat/85 dark:text-[#D9C7BF] mb-1.5"
            >
              Judul
            </label>
            <input
              id="editor-judul"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`Tulis judul ${MODULE_LABELS[moduleType].toLowerCase()} di sini...`}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm font-medium text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
              required
            />
          </div>

          {/* Kolom Kanan: Kategori & Jenis Modul */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="editor-kategori"
                className="block text-xs font-semibold text-cokelat/85 dark:text-[#D9C7BF]"
              >
                Kategori
              </label>
              {!isEdit && (
                <div className="flex items-center gap-1" role="group" aria-label="Pilih Modul">
                  {(['materi', 'kegiatan', 'lab'] as ContentModuleType[]).map((mod) => (
                    <button
                      key={mod}
                      type="button"
                      onClick={() => handleModuleSwitch(mod)}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors ${
                        moduleType === mod
                          ? 'bg-cokelat text-krem dark:bg-[#E8C597] dark:text-[#241712]'
                          : 'bg-krem dark:bg-[#1B1310] text-cokelat/75 dark:text-[#B8A39B] border border-khaki/30 dark:border-[#3E2D26]'
                      }`}
                    >
                      {MODULE_LABELS[mod]}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <select
                id="editor-kategori"
                value={categorySuggestions.includes(category) ? category : '__custom__'}
                onChange={(e) => {
                  if (e.target.value !== '__custom__') {
                    setCategory(e.target.value);
                  }
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
              >
                {categorySuggestions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
                <option value="__custom__">Kategori Lainnya...</option>
              </select>

              {(!categorySuggestions.includes(category) || moduleType === 'kegiatan') && (
                <input
                  type="text"
                  aria-label="Nama kategori khusus"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Ketik kategori..."
                  className="w-1/2 min-h-[44px] px-3 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/40 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                />
              )}
            </div>
          </div>
        </div>

        {/* Metadata Ringkas Sesuai Modul */}
        {moduleType === 'materi' && (
          <div className="pt-2 border-t border-khaki/25 dark:border-[#3E2D26] grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="editor-durasi"
                className="block text-xs font-medium text-cokelat/75 dark:text-[#B8A39B] mb-1"
              >
                Estimasi Durasi Baca / Latihan
              </label>
              <input
                id="editor-durasi"
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="Contoh: 10 menit baca"
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm text-cokelat dark:text-[#F5EFE8]"
              />
            </div>
          </div>
        )}

        {moduleType === 'kegiatan' && (
          <div className="pt-2 border-t border-khaki/25 dark:border-[#3E2D26] grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <div>
              <label htmlFor="editor-keg-date" className="block text-xs font-medium text-cokelat/75 dark:text-[#B8A39B] mb-1">
                Tanggal
              </label>
              <input
                id="editor-keg-date"
                type="text"
                value={kegDate}
                onChange={(e) => setKegDate(e.target.value)}
                placeholder="Sabtu, 19 Des 2026"
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm text-cokelat dark:text-[#F5EFE8]"
                required
              />
            </div>
            <div>
              <label htmlFor="editor-keg-time" className="block text-xs font-medium text-cokelat/75 dark:text-[#B8A39B] mb-1">
                Waktu
              </label>
              <input
                id="editor-keg-time"
                type="text"
                value={kegTime}
                onChange={(e) => setKegTime(e.target.value)}
                placeholder="14.30 – 17.00 WIB"
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm text-cokelat dark:text-[#F5EFE8]"
              />
            </div>
            <div>
              <label htmlFor="editor-keg-loc" className="block text-xs font-medium text-cokelat/75 dark:text-[#B8A39B] mb-1">
                Lokasi
              </label>
              <input
                id="editor-keg-loc"
                type="text"
                value={kegLocation}
                onChange={(e) => setKegLocation(e.target.value)}
                placeholder="Lapangan Utama"
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm text-cokelat dark:text-[#F5EFE8]"
                required
              />
            </div>
            <div>
              <label htmlFor="editor-keg-status" className="block text-xs font-medium text-cokelat/75 dark:text-[#B8A39B] mb-1">
                Status
              </label>
              <select
                id="editor-keg-status"
                value={kegStatus}
                onChange={(e) => setKegStatus(e.target.value as KegiatanStatus)}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm text-cokelat dark:text-[#F5EFE8]"
              >
                {KEGIATAN_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {moduleType === 'lab' && (
          <div className="pt-2 border-t border-khaki/25 dark:border-[#3E2D26] grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="editor-lab-tool" className="block text-xs font-medium text-cokelat/75 dark:text-[#B8A39B] mb-1">
                Alat Lab Terkait
              </label>
              <select
                id="editor-lab-tool"
                value={labTool}
                onChange={(e) => setLabTool(e.target.value as LabToolKey)}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm text-cokelat dark:text-[#F5EFE8]"
              >
                {TOOLBOX_TOOLS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label} ({t.shortDesc})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="editor-lab-pts" className="block text-xs font-medium text-cokelat/75 dark:text-[#B8A39B] mb-1">
                Bobot Poin Tugas
              </label>
              <input
                id="editor-lab-pts"
                type="number"
                min={5}
                max={100}
                value={labPoints}
                onChange={(e) => setLabPoints(Number(e.target.value))}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm font-mono text-cokelat dark:text-[#F5EFE8]"
              />
            </div>
          </div>
        )}
      </section>

      {/* Bagian Bawah: Rich Text Editor Bergaya Blogger */}
      <section className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] overflow-hidden">
        {/* Toolbar Blogger */}
        <div
          role="toolbar"
          aria-label="Toolbar Editor Konten"
          className="p-2.5 sm:p-3 bg-krem dark:bg-[#1B1310] border-b border-khaki/30 dark:border-[#3E2D26] flex flex-wrap items-center gap-1.5"
        >
          {/* Font Family */}
          <select
            aria-label="Jenis huruf"
            value={fontFamily}
            onMouseDown={saveSelectionRange}
            onChange={(e) => handleApplyFontFamily(e.target.value)}
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] text-xs font-medium text-cokelat dark:text-[#F5EFE8]"
          >
            {FONT_FAMILIES.map((ff) => (
              <option key={ff.value} value={ff.value}>
                {ff.label}
              </option>
            ))}
          </select>

          {/* Gaya / Ukuran Teks */}
          <select
            aria-label="Gaya dan ukuran teks"
            value={textStyle}
            onMouseDown={saveSelectionRange}
            onChange={(e) => handleApplyTextStyle(e.target.value)}
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] text-xs font-medium text-cokelat dark:text-[#F5EFE8]"
          >
            {TEXT_STYLES.map((ts) => (
              <option key={ts.value} value={ts.value}>
                {ts.label}
              </option>
            ))}
          </select>

          <span className="h-5 w-px bg-khaki/35 dark:bg-[#3E2D26] mx-0.5 hidden sm:inline-block" />

          {/* Format: Bold, Italic, Underline, Strikethrough */}
          <button
            type="button"
            title="Tebal (Bold)"
            aria-label="Tebal (Bold)"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('bold')}
            className="min-h-[36px] min-w-[36px] rounded-lg bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-cokelat dark:text-[#F5EFE8] flex items-center justify-center"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Miring (Italic)"
            aria-label="Miring (Italic)"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('italic')}
            className="min-h-[36px] min-w-[36px] rounded-lg bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-cokelat dark:text-[#F5EFE8] flex items-center justify-center"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Garis Bawah (Underline)"
            aria-label="Garis Bawah (Underline)"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('underline')}
            className="min-h-[36px] min-w-[36px] rounded-lg bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-cokelat dark:text-[#F5EFE8] flex items-center justify-center"
          >
            <Underline className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Coret (Strikethrough)"
            aria-label="Coret (Strikethrough)"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('strikeThrough')}
            className="min-h-[36px] min-w-[36px] rounded-lg bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-cokelat dark:text-[#F5EFE8] flex items-center justify-center"
          >
            <Strikethrough className="w-4 h-4" />
          </button>

          <span className="h-5 w-px bg-khaki/35 dark:bg-[#3E2D26] mx-0.5" />

          {/* Perataan Teks: Kiri, Tengah, Kanan, Penuh */}
          <button
            type="button"
            title="Rata Kiri"
            aria-label="Rata Kiri"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('justifyLeft')}
            className="min-h-[36px] min-w-[36px] rounded-lg bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-cokelat dark:text-[#F5EFE8] flex items-center justify-center"
          >
            <AlignLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Rata Tengah"
            aria-label="Rata Tengah"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('justifyCenter')}
            className="min-h-[36px] min-w-[36px] rounded-lg bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-cokelat dark:text-[#F5EFE8] flex items-center justify-center"
          >
            <AlignCenter className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Rata Kanan"
            aria-label="Rata Kanan"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('justifyRight')}
            className="min-h-[36px] min-w-[36px] rounded-lg bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-cokelat dark:text-[#F5EFE8] flex items-center justify-center"
          >
            <AlignRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Rata Penuh (Justify)"
            aria-label="Rata Penuh (Justify)"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('justifyFull')}
            className="min-h-[36px] min-w-[36px] rounded-lg bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-cokelat dark:text-[#F5EFE8] flex items-center justify-center"
          >
            <AlignJustify className="w-4 h-4" />
          </button>

          <span className="h-5 w-px bg-khaki/35 dark:bg-[#3E2D26] mx-0.5" />

          {/* Daftar Bullet & Angka */}
          <button
            type="button"
            title="Daftar Poin"
            aria-label="Daftar Poin"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('insertUnorderedList')}
            className="min-h-[36px] min-w-[36px] rounded-lg bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-cokelat dark:text-[#F5EFE8] flex items-center justify-center"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Daftar Bernomor"
            aria-label="Daftar Bernomor"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExecCommand('insertOrderedList')}
            className="min-h-[36px] min-w-[36px] rounded-lg bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-cokelat dark:text-[#F5EFE8] flex items-center justify-center"
          >
            <ListOrdered className="w-4 h-4" />
          </button>

          <span className="h-5 w-px bg-khaki/35 dark:bg-[#3E2D26] mx-0.5" />

          {/* Penyisipan Media & Tautan */}
          <button
            type="button"
            onClick={() => openModal('image')}
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] hover:border-hijau text-xs font-semibold text-cokelat dark:text-[#F5EFE8] flex items-center gap-1.5"
          >
            <ImageIcon className="w-3.5 h-3.5 text-hijau dark:text-[#81C784]" />
            <span>Gambar</span>
          </button>
          <button
            type="button"
            onClick={() => openModal('video')}
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] hover:border-merah text-xs font-semibold text-cokelat dark:text-[#F5EFE8] flex items-center gap-1.5"
          >
            <Video className="w-3.5 h-3.5 text-merah dark:text-[#F28B82]" />
            <span>Video</span>
          </button>
          <button
            type="button"
            onClick={() => openModal('link')}
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-xs font-semibold text-cokelat dark:text-[#F5EFE8] flex items-center gap-1.5"
          >
            <Link2 className="w-3.5 h-3.5 text-cokelat dark:text-[#E8C597]" />
            <span>Link</span>
          </button>
        </div>

        {/* Inline Modal Penyisipan Media / Tautan */}
        {activeModal && (
          <div className="p-4 bg-[#FAF8F5] dark:bg-[#1B1310] border-b border-khaki/30 dark:border-[#3E2D26] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-cokelat dark:text-[#F5EFE8]">
                {activeModal === 'image'
                  ? 'Sisipkan Gambar ke Isi Konten'
                  : activeModal === 'video'
                  ? 'Sisipkan Video (YouTube / Vimeo / MP4)'
                  : 'Sisipkan Tautan (Link)'}
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Tutup dialog penyisipan"
                className="min-h-[32px] min-w-[32px] rounded-lg hover:bg-khaki/20 flex items-center justify-center text-cokelat/70 dark:text-[#B8A39B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalError && (
              <p className="text-xs font-semibold text-merah dark:text-[#F28B82]">
                {modalError}
              </p>
            )}

            {activeModal === 'image' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1">
                    Unggah dari Perangkat
                  </label>
                  <label className="min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-[#241B18] border border-dashed border-khaki/60 dark:border-[#5D4339] text-xs font-semibold text-cokelat dark:text-[#F5EFE8] flex items-center justify-center gap-2 cursor-pointer hover:border-hijau">
                    <Upload className="w-4 h-4 text-hijau" />
                    <span>{imageDataPreview ? 'Ganti File Gambar' : 'Pilih File Gambar'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileChange}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div>
                  <label
                    htmlFor="modal-img-url"
                    className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1"
                  >
                    Atau URL Gambar (https://...)
                  </label>
                  <input
                    id="modal-img-url"
                    type="text"
                    value={imageUrlInput}
                    onChange={(e) => {
                      setImageUrlInput(e.target.value);
                      if (e.target.value) setImageDataPreview('');
                    }}
                    placeholder="https://contoh.id/foto-pramuka.jpg"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm text-cokelat dark:text-[#F5EFE8]"
                  />
                </div>

                <div className="sm:col-span-2 flex flex-col sm:flex-row items-stretch sm:items-end gap-2">
                  <div className="flex-1">
                    <label
                      htmlFor="modal-img-alt"
                      className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1"
                    >
                      Keterangan Gambar (Alt)
                    </label>
                    <input
                      id="modal-img-alt"
                      type="text"
                      value={imageAltInput}
                      onChange={(e) => setImageAltInput(e.target.value)}
                      placeholder="Contoh: Diagram simpul pangkal"
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm text-cokelat dark:text-[#F5EFE8]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleConfirmInsertImage}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-hijau text-krem text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Sisipkan Gambar</span>
                  </button>
                </div>
              </div>
            )}

            {activeModal === 'video' && (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2">
                <div className="flex-1">
                  <label
                    htmlFor="modal-video-url"
                    className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1"
                  >
                    Tautan Video (YouTube, youtu.be, Vimeo, atau URL .mp4)
                  </label>
                  <input
                    id="modal-video-url"
                    type="text"
                    value={videoUrlInput}
                    onChange={(e) => setVideoUrlInput(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm text-cokelat dark:text-[#F5EFE8]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleConfirmInsertVideo}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-hijau text-krem text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0"
                >
                  <Check className="w-4 h-4" />
                  <span>Sisipkan Video</span>
                </button>
              </div>
            )}

            {activeModal === 'link' && (
              <div className="grid grid-cols-1 sm:grid-cols-12 items-end gap-2">
                <div className="sm:col-span-5">
                  <label
                    htmlFor="modal-link-text"
                    className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1"
                  >
                    Teks yang Ditampilkan
                  </label>
                  <input
                    id="modal-link-text"
                    type="text"
                    value={linkTextInput}
                    onChange={(e) => setLinkTextInput(e.target.value)}
                    placeholder="Contoh: Unduh Buku Saku"
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm text-cokelat dark:text-[#F5EFE8]"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label
                    htmlFor="modal-link-url"
                    className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1"
                  >
                    URL Tujuan
                  </label>
                  <input
                    id="modal-link-url"
                    type="text"
                    value={linkUrlInput}
                    onChange={(e) => setLinkUrlInput(e.target.value)}
                    placeholder="https://pramuka.or.id"
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] text-xs sm:text-sm text-cokelat dark:text-[#F5EFE8]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="button"
                    onClick={handleConfirmInsertLink}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-hijau text-krem text-xs font-semibold flex items-center justify-center gap-1"
                  >
                    <Check className="w-4 h-4" />
                    <span>Pasang</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Kanvas Penulisan Konten */}
        <div className="relative p-4 sm:p-6">
          {!hasBodyContent && (
            <p
              aria-hidden="true"
              className="pointer-events-none absolute top-4 sm:top-6 left-4 sm:left-6 right-4 text-sm text-cokelat/45 dark:text-[#B8A39B]/55"
            >
              Tulis isi materi, panduan kegiatan, atau instruksi tugas di sini. Gunakan toolbar di atas untuk mengatur huruf, perataan, gambar, video, dan link...
            </p>
          )}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            role="textbox"
            aria-multiline="true"
            aria-label="Area penulisan konten rich text"
            onInput={syncBodyFlag}
            onMouseUp={saveSelectionRange}
            onKeyUp={saveSelectionRange}
            onBlur={saveSelectionRange}
            className="min-h-[320px] outline-none text-sm sm:text-[15px] leading-relaxed text-cokelat dark:text-[#FAF8F5]
              [&_h1]:font-display [&_h1]:text-xl [&_h1]:sm:text-2xl [&_h1]:font-bold [&_h1]:my-2
              [&_h2]:font-display [&_h2]:text-lg [&_h2]:sm:text-xl [&_h2]:font-bold [&_h2]:my-2
              [&_h3]:font-display [&_h3]:text-base [&_h3]:font-bold [&_h3]:my-1.5
              [&_p]:my-1.5
              [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2
              [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-2
              [&_blockquote]:border-l-4 [&_blockquote]:border-cokelat/40 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:my-2
              [&_a]:text-hijau [&_a]:dark:text-[#81C784] [&_a]:underline
              [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-xl [&_img]:my-3
              [&_video]:w-full [&_video]:rounded-xl [&_video]:my-3
              [&_[data-scout-video]]:relative [&_[data-scout-video]]:w-full [&_[data-scout-video]]:aspect-video [&_[data-scout-video]]:my-3 [&_[data-scout-video]]:overflow-hidden [&_[data-scout-video]]:rounded-xl
              [&_iframe]:w-full [&_iframe]:h-full [&_iframe]:border-0"
          />
        </div>

        <div className="px-4 py-3 bg-krem/70 dark:bg-[#1B1310] border-t border-khaki/25 dark:border-[#3E2D26] flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-cokelat/70 dark:text-[#B8A39B]">
            Perubahan langsung tersinkron ke halaman detail pengguna saat disimpan.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[40px] px-4 py-1.5 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] text-xs font-semibold text-cokelat dark:text-[#F5EFE8]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-[40px] px-4 py-1.5 rounded-xl bg-hijau hover:bg-hijau/90 text-krem text-xs font-semibold flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isEdit ? 'Simpan Perubahan' : 'Terbitkan Konten'}</span>
            </button>
          </div>
        </div>
      </section>
    </form>
  );
}
