import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Copy,
  Flag,
  HeartPulse,
  KeyRound,
  Play,
  Radio,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { ComponentType, useEffect, useMemo, useState } from 'react';
import { RichContentViewer } from '../components/RichContentViewer';
import {
  MORSE_DICT,
  P3K_SCENARIOS,
  SEMAPHORE_POSITIONS,
  TOOLBOX_TOOLS,
} from '../data/initialData';
import { LabTaskItem, LabToolKey, LabViewState } from '../types/scout';
import { buildLabTaskDefaultHtml } from '../utils/richContent';

interface LabPageProps {
  labView: LabViewState;
  labTasks: LabTaskItem[];
  isInstitutionMode: boolean;
  institutionName: string;
  soundEnabled?: boolean;
  onChangeLabView: (next: LabViewState) => void;
  onToggleLabTask: (id: string) => void;
}

const TOOL_ICONS: Record<LabToolKey, ComponentType<{ className?: string }>> = {
  kompas: Compass,
  sandi: KeyRound,
  p3k: HeartPulse,
  semaphore: Flag,
  morse: Radio,
};

const COMPASS_PRESETS = [
  { label: 'U', deg: 0 },
  { label: 'TL', deg: 45 },
  { label: 'T', deg: 90 },
  { label: 'TG', deg: 135 },
  { label: 'S', deg: 180 },
  { label: 'BD', deg: 225 },
  { label: 'B', deg: 270 },
  { label: 'BL', deg: 315 },
];

const QUICK_PHRASES = ['SALAM PRAMUKA', 'SIAP SEDIA', 'SATYA DARMA', 'REGU RAJAWALI'];

function getDirectionLabel(deg: number): string {
  const dirs = [
    'Utara (U)',
    'Timur Laut (TL)',
    'Timur (T)',
    'Tenggara (TG)',
    'Selatan (S)',
    'Barat Daya (BD)',
    'Barat (B)',
    'Barat Laut (BL)',
  ];
  const index = Math.round((deg % 360) / 45) % 8;
  return dirs[index];
}

function shiftText(text: string, shift: number): string {
  const normalizedShift = ((shift % 26) + 26) % 26;
  return text
    .toUpperCase()
    .split('')
    .map((char) => {
      const code = char.charCodeAt(0);
      if (code >= 65 && code <= 90) {
        return String.fromCharCode(((code - 65 + normalizedShift) % 26) + 65);
      }
      return char;
    })
    .join('');
}

function getArmEndpoint(degFromTop: number, length: number): { x: number; y: number } {
  const rad = ((degFromTop - 90) * Math.PI) / 180;
  return {
    x: 100 + Math.cos(rad) * length,
    y: 66 + Math.sin(rad) * length,
  };
}

export function LabPage({
  labView,
  labTasks,
  isInstitutionMode,
  institutionName,
  soundEnabled = true,
  onChangeLabView,
  onToggleLabTask,
}: LabPageProps) {
  const activeTool: LabToolKey = labView.mode === 'tool' ? labView.tool : 'kompas';
  const [bearing, setBearing] = useState(45);
  const backAzimuth = (bearing + 180) % 360;

  const [sandiInput, setSandiInput] = useState('SALAM PRAMUKA');
  const [sandiShift, setSandiShift] = useState(13);
  const [sandiMode, setSandiMode] = useState<'encode' | 'decode'>('encode');
  const [sandiCopied, setSandiCopied] = useState(false);

  const sandiOutput = useMemo(() => {
    const effectiveShift = sandiMode === 'encode' ? sandiShift : -sandiShift;
    return shiftText(sandiInput, effectiveShift);
  }, [sandiInput, sandiShift, sandiMode]);

  const [selectedP3kId, setSelectedP3kId] = useState(P3K_SCENARIOS[0].id);
  const [checkedP3kSteps, setCheckedP3kSteps] = useState<string[]>([]);
  const activeP3k = P3K_SCENARIOS.find((s) => s.id === selectedP3kId) ?? P3K_SCENARIOS[0];

  const [semaphoreWord, setSemaphoreWord] = useState('PRAMUKA');
  const [semaphoreIndex, setSemaphoreIndex] = useState(0);
  const [isAnimatingSemaphore, setIsAnimatingSemaphore] = useState(false);

  const cleanSemaphoreLetters = useMemo(() => {
    const letters = semaphoreWord
      .toUpperCase()
      .split('')
      .filter((ch) => Boolean(SEMAPHORE_POSITIONS[ch]));
    return letters.length > 0 ? letters : ['A'];
  }, [semaphoreWord]);

  const currentSemaphoreLetter =
    cleanSemaphoreLetters[Math.min(semaphoreIndex, cleanSemaphoreLetters.length - 1)] ?? 'A';
  const [rightHandDeg, leftHandDeg] = SEMAPHORE_POSITIONS[currentSemaphoreLetter] ?? [135, 180];

  useEffect(() => {
    if (!isAnimatingSemaphore) return;
    if (semaphoreIndex >= cleanSemaphoreLetters.length - 1) {
      const doneTimer = window.setTimeout(() => setIsAnimatingSemaphore(false), 900);
      return () => window.clearTimeout(doneTimer);
    }
    const timer = window.setTimeout(() => {
      setSemaphoreIndex((prev) => prev + 1);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [isAnimatingSemaphore, semaphoreIndex, cleanSemaphoreLetters.length]);

  const [morseInput, setMorseInput] = useState('SALAM PRAMUKA');
  const [isPlayingMorse, setIsPlayingMorse] = useState(false);
  const [morseCopied, setMorseCopied] = useState(false);

  const morseOutput = useMemo(() => {
    return morseInput
      .toUpperCase()
      .split('')
      .map((char) => {
        if (char === ' ') return '/';
        return MORSE_DICT[char] ?? '';
      })
      .filter(Boolean)
      .join(' ');
  }, [morseInput]);

  const morseBreakdown = useMemo(() => {
    return morseInput
      .toUpperCase()
      .split('')
      .filter((char) => char === ' ' || Boolean(MORSE_DICT[char]))
      .map((char, index) => ({
        id: `${char}-${index}`,
        char: char === ' ' ? 'SPASI' : char,
        code: char === ' ' ? '/' : MORSE_DICT[char],
      }));
  }, [morseInput]);

  const copyText = async (text: string, setFlag: (val: boolean) => void) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setFlag(true);
      window.setTimeout(() => setFlag(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  };

  const playMorseAudio = () => {
    if (!soundEnabled || isPlayingMorse || !morseOutput) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    setIsPlayingMorse(true);
    try {
      const ctx = new AudioCtx();
      let currentTime = ctx.currentTime + 0.05;
      const dotDuration = 0.08;

      for (const symbol of morseOutput) {
        if (symbol === '.' || symbol === '-') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(680, currentTime);
          gain.gain.setValueAtTime(0.18, currentTime);
          const length = symbol === '.' ? dotDuration : dotDuration * 3;
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(currentTime);
          osc.stop(currentTime + length);
          currentTime += length + dotDuration;
        } else if (symbol === ' ') {
          currentTime += dotDuration * 2;
        } else if (symbol === '/') {
          currentTime += dotDuration * 4;
        }
      }

      const totalMs = Math.max(300, Math.ceil((currentTime - ctx.currentTime) * 1000));
      window.setTimeout(() => {
        ctx.close().catch(() => {});
        setIsPlayingMorse(false);
      }, totalMs);
    } catch {
      setIsPlayingMorse(false);
    }
  };

  const toggleP3kStep = (stepKey: string) => {
    setCheckedP3kSteps((prev) =>
      prev.includes(stepKey) ? prev.filter((item) => item !== stepKey) : [...prev, stepKey]
    );
  };

  const rightArmEnd = getArmEndpoint(rightHandDeg, 44);
  const leftArmEnd = getArmEndpoint(leftHandDeg, 44);

  const selectedTask =
    labView.mode === 'task'
      ? labTasks.find((t) => t.id === labView.taskId) || null
      : null;

  // Tampilan Grid Ikon Minimalis Lab
  if (labView.mode === 'grid' || (labView.mode === 'task' && !selectedTask)) {
    return (
      <div className="space-y-4">
        <section className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-1">
          <p className="text-xs font-medium text-hijau dark:text-[#81C784]">
            {isInstitutionMode ? `Scout Lab · ${institutionName}` : 'Scout Lab · Alat & Tugas Praktik'}
          </p>
          <h1 className="font-display text-2xl font-bold text-cokelat dark:text-[#F5EFE8]">
            Toolbox & Tugas Kepramukaan
          </h1>
          <p className="text-sm text-cokelat/80 dark:text-[#D7C4B8]">
            Ketuk ikon alat praktik atau tugas pembina untuk membuka halaman lengkap.
          </p>
        </section>

        {/* Grid Ikon 5 Alat Praktik Lab */}
        <section className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm sm:text-base font-bold text-cokelat dark:text-[#F5EFE8]">
              Alat Praktik Interaktif
            </h2>
            <span className="text-xs text-cokelat/65 dark:text-[#B8A39B]">5 Alat</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {TOOLBOX_TOOLS.map((tool) => {
              const Icon = TOOL_ICONS[tool.id];
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onChangeLabView({ mode: 'tool', tool: tool.id })}
                  className="group min-h-[126px] p-4 rounded-2xl bg-krem dark:bg-[#1B1310] border border-khaki/30 dark:border-[#3E2D26] hover:border-cokelat dark:hover:border-[#E8C597] hover:bg-[#F3ECE2] dark:hover:bg-[#2B201C] transition-colors flex flex-col items-center justify-center text-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cokelat"
                >
                  <span className="w-11 h-11 rounded-xl bg-cokelat/10 dark:bg-[#E8C597]/12 text-cokelat dark:text-[#E8C597] group-hover:bg-cokelat group-hover:text-krem dark:group-hover:bg-[#E8C597] dark:group-hover:text-[#241712] flex items-center justify-center transition-colors shrink-0">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-display font-bold text-xs sm:text-sm text-cokelat dark:text-[#F5EFE8]">
                      {tool.label}
                    </p>
                    <p className="text-[11px] text-cokelat/65 dark:text-[#B8A39B]">
                      {tool.shortDesc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Grid Ikon Minimalis Tugas Praktik Lab */}
        <section className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm sm:text-base font-bold text-cokelat dark:text-[#F5EFE8]">
              {isInstitutionMode ? `Tugas Lab ${institutionName}` : 'Tugas Praktik Lab'}
            </h2>
            <span className="font-mono text-xs font-semibold text-hijau dark:text-[#81C784] tabular-nums">
              {labTasks.filter((t) => t.completed).length}/{labTasks.length} Selesai
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {labTasks.map((task) => {
              const Icon = TOOL_ICONS[task.tool] || Compass;
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => onChangeLabView({ mode: 'task', taskId: task.id })}
                  className="group relative min-h-[140px] p-4 rounded-2xl bg-krem dark:bg-[#1B1310] border border-khaki/30 dark:border-[#3E2D26] hover:border-cokelat dark:hover:border-[#E8C597] hover:bg-[#F3ECE2] dark:hover:bg-[#2B201C] transition-colors flex flex-col items-center justify-center text-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cokelat"
                >
                  {task.completed && (
                    <span
                      title="Tugas Selesai"
                      className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-hijau text-krem flex items-center justify-center"
                    >
                      <Check className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
                    </span>
                  )}

                  <span className="w-11 h-11 rounded-xl bg-hijau/12 dark:bg-[#81C784]/15 text-hijau dark:text-[#81C784] group-hover:bg-hijau group-hover:text-krem flex items-center justify-center transition-colors shrink-0">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>

                  <div className="space-y-1 min-w-0 w-full">
                    <p className="font-display font-bold text-xs sm:text-sm text-cokelat dark:text-[#F5EFE8] line-clamp-2 leading-snug">
                      {task.title}
                    </p>
                    <p className="text-[11px] font-mono font-semibold text-hijau dark:text-[#81C784]">
                      +{task.points} Poin · {task.tool.toUpperCase()}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // Halaman Detail Tugas Praktik Lab
  if (labView.mode === 'task' && selectedTask) {
    const TaskIcon = TOOL_ICONS[selectedTask.tool] || Compass;
    const toolMeta = TOOLBOX_TOOLS.find((t) => t.id === selectedTask.tool);
    const fullHtml = buildLabTaskDefaultHtml(selectedTask);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onChangeLabView({ mode: 'grid' })}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-cokelat dark:text-[#F5EFE8] text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Kembali ke Daftar Lab</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleLabTask(selectedTask.id)}
            aria-pressed={selectedTask.completed}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              selectedTask.completed
                ? 'bg-hijau text-krem hover:bg-hijau/90'
                : 'bg-cokelat text-krem dark:bg-[#E8C597] dark:text-[#241712] hover:opacity-95'
            }`}
          >
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{selectedTask.completed ? 'Tugas Selesai' : 'Tandai Selesai'}</span>
          </button>
        </div>

        <article className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-5 sm:p-6 space-y-5">
          <header className="space-y-3 pb-4 border-b border-khaki/25 dark:border-[#3E2D26]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-hijau dark:text-[#81C784] uppercase">
                <TaskIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {selectedTask.category || `Alat ${toolMeta?.label || selectedTask.tool}`}
                </span>
              </span>
              <span className="font-mono font-semibold text-cokelat dark:text-[#E8C597]">
                +{selectedTask.points} Poin
              </span>
            </div>

            <h1 className="font-display text-xl sm:text-2xl font-bold text-cokelat dark:text-[#F5EFE8] leading-snug">
              {selectedTask.title}
            </h1>
          </header>

          <RichContentViewer html={fullHtml} />

          <div className="pt-4 border-t border-khaki/25 dark:border-[#3E2D26] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-cokelat/75 dark:text-[#B8A39B]">
              Gunakan alat {toolMeta?.label || selectedTask.tool} untuk mempraktikkan tugas ini.
            </span>

            <button
              type="button"
              onClick={() => onChangeLabView({ mode: 'tool', tool: selectedTask.tool })}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-xs font-semibold text-cokelat dark:text-[#F5EFE8] flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Buka Alat {toolMeta?.label || selectedTask.tool}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </article>
      </div>
    );
  }

  // Halaman Khusus Simulator Alat Lab
  const activeToolMeta = TOOLBOX_TOOLS.find((t) => t.id === activeTool) ?? TOOLBOX_TOOLS[0];
  const ActiveToolIcon = TOOL_ICONS[activeTool];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onChangeLabView({ mode: 'grid' })}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/35 dark:border-[#3E2D26] hover:border-cokelat text-cokelat dark:text-[#F5EFE8] text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Kembali ke Daftar Lab</span>
        </button>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cokelat text-krem dark:bg-[#E8C597] dark:text-[#241712] text-xs font-semibold">
          <ActiveToolIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{activeToolMeta.label} · {activeToolMeta.shortDesc}</span>
        </span>
      </div>

      {/* Tool 1: Kompas */}
      {activeTool === 'kompas' && (
        <section className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-cokelat dark:text-[#F5EFE8]">
                Simulator Kompas & Azimut
              </h2>
              <p className="text-xs text-cokelat/75 dark:text-[#B8A39B]">
                Tentukan arah mata angin dan hitung back azimuth secara langsung
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-hijau dark:text-[#81C784] tabular-nums">
              Back Azimuth: {backAzimuth}°
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-5 flex flex-col items-center justify-center rounded-2xl bg-krem dark:bg-[#1B1310] border border-khaki/30 dark:border-[#3E2D26] p-6">
              <div className="relative w-40 h-40 rounded-full border-2 border-cokelat/35 dark:border-[#5D4339] bg-white dark:bg-[#241B18] flex items-center justify-center">
                <span className="absolute top-2 text-xs font-bold text-merah dark:text-[#F28B82]">U</span>
                <span className="absolute bottom-2 text-xs font-semibold text-cokelat/70 dark:text-[#B8A39B]">S</span>
                <span className="absolute right-2.5 text-xs font-semibold text-cokelat/70 dark:text-[#B8A39B]">T</span>
                <span className="absolute left-2.5 text-xs font-semibold text-cokelat/70 dark:text-[#B8A39B]">B</span>
                <div
                  className="w-2 h-24 flex flex-col items-center transition-transform duration-150"
                  style={{ transform: `rotate(${bearing}deg)` }}
                >
                  <div className="w-2.5 h-12 bg-merah rounded-t-full" />
                  <div className="w-2.5 h-12 bg-cokelat dark:bg-[#E8C597] rounded-b-full" />
                </div>
              </div>
              <p className="font-mono text-3xl font-bold text-cokelat dark:text-[#F5EFE8] tabular-nums mt-4">
                {bearing}°
              </p>
              <p className="text-sm font-semibold text-hijau dark:text-[#81C784] mt-0.5">
                {getDirectionLabel(bearing)}
              </p>
            </div>

            <div className="md:col-span-7 space-y-4">
              <div>
                <label
                  htmlFor="kompas-slider"
                  className="flex items-center justify-between text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-2"
                >
                  <span>Geser Sudut Azimut</span>
                  <span className="font-mono tabular-nums">{bearing}° / 359°</span>
                </label>
                <input
                  id="kompas-slider"
                  type="range"
                  min={0}
                  max={359}
                  value={bearing}
                  onChange={(e) => setBearing(Number(e.target.value))}
                  className="w-full accent-hijau cursor-pointer h-8"
                />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF]">
                  Pintasan 8 Arah Mata Angin
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {COMPASS_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setBearing(preset.deg)}
                      className={`min-h-[44px] rounded-xl border text-xs font-semibold tabular-nums transition-colors ${
                        bearing === preset.deg
                          ? 'bg-hijau border-hijau text-krem'
                          : 'bg-krem dark:bg-[#1B1310] border-khaki/30 dark:border-[#3E2D26] text-cokelat dark:text-[#F5EFE8] hover:bg-khaki/20'
                      }`}
                    >
                      {preset.label} ({preset.deg}°)
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Tool 2: Sandi Geser */}
      {activeTool === 'sandi' && (
        <section className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-cokelat dark:text-[#F5EFE8]">
                Sandi Geser (AN / Caesar)
              </h2>
              <p className="text-xs text-cokelat/75 dark:text-[#B8A39B]">
                Enkripsi atau dekripsi pesan regu dengan pergeseran alfabet 1–25 (default geser 13 =
                Sandi AN)
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/30 dark:border-[#3E2D26] self-start">
              <button
                type="button"
                onClick={() => setSandiMode('encode')}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  sandiMode === 'encode'
                    ? 'bg-cokelat text-krem dark:bg-[#E8C597] dark:text-[#241712]'
                    : 'text-cokelat/75 dark:text-[#B8A39B] hover:text-cokelat dark:hover:text-[#F5EFE8]'
                }`}
              >
                Sandi (Encode)
              </button>
              <button
                type="button"
                onClick={() => setSandiMode('decode')}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  sandiMode === 'decode'
                    ? 'bg-cokelat text-krem dark:bg-[#E8C597] dark:text-[#241712]'
                    : 'text-cokelat/75 dark:text-[#B8A39B] hover:text-cokelat dark:hover:text-[#F5EFE8]'
                }`}
              >
                Baca (Decode)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="sandi-input"
                className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1.5"
              >
                Teks Pesan
              </label>
              <input
                id="sandi-input"
                type="text"
                maxLength={80}
                value={sandiInput}
                onChange={(e) => setSandiInput(e.target.value)}
                placeholder="Ketik pesan rahasia regu..."
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-sm text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
              />
            </div>

            <div>
              <label
                htmlFor="sandi-shift"
                className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1.5"
              >
                Nilai Geser (1–25)
              </label>
              <input
                id="sandi-shift"
                type="number"
                min={1}
                max={25}
                value={sandiShift}
                onChange={(e) => {
                  const val = Math.max(1, Math.min(25, Number(e.target.value) || 1));
                  setSandiShift(val);
                }}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-sm font-mono text-cokelat dark:text-[#F5EFE8] tabular-nums focus:outline-none focus:border-hijau"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Sandi AN (Geser 13)', value: 13 },
              { label: 'Geser +3', value: 3 },
              { label: 'Geser +5', value: 5 },
              { label: 'Geser +7', value: 7 },
            ].map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => setSandiShift(preset.value)}
                className={`min-h-[36px] px-3 py-1 rounded-xl border text-xs font-medium transition-colors ${
                  sandiShift === preset.value
                    ? 'bg-hijau border-hijau text-krem'
                    : 'bg-krem dark:bg-[#1B1310] border-khaki/30 dark:border-[#3E2D26] text-cokelat dark:text-[#F5EFE8] hover:bg-khaki/20'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="rounded-2xl bg-cokelat dark:bg-[#1A110E] border border-transparent dark:border-[#4A352D] text-krem p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-krem/75">
                Hasil ({sandiMode === 'encode' ? `A → ${shiftText('A', sandiShift)}` : `Decode -${sandiShift}`})
              </p>
              <button
                type="button"
                onClick={() => copyText(sandiOutput, setSandiCopied)}
                className="min-h-[36px] px-3 py-1 rounded-xl bg-krem/15 hover:bg-krem/25 text-krem text-xs font-medium flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{sandiCopied ? 'Tersalin' : 'Salin'}</span>
              </button>
            </div>
            <p className="font-mono text-base sm:text-lg font-semibold tracking-wider break-words">
              {sandiOutput || '—'}
            </p>
          </div>
        </section>
      )}

      {/* Tool 3: P3K */}
      {activeTool === 'p3k' && (
        <section className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-cokelat dark:text-[#F5EFE8]">
              Panduan Cepat P3K Lapangan
            </h2>
            <p className="text-xs text-cokelat/75 dark:text-[#B8A39B]">
              Pilih kondisi darurat untuk melihat langkah pertolongan pertama dan daftar cek
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {P3K_SCENARIOS.map((scenario) => {
              const active = scenario.id === activeP3k.id;
              return (
                <button
                  key={scenario.id}
                  type="button"
                  onClick={() => setSelectedP3kId(scenario.id)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold text-left transition-colors ${
                    active
                      ? 'bg-cokelat border-cokelat text-krem dark:bg-[#E8C597] dark:border-[#E8C597] dark:text-[#241712]'
                      : 'bg-krem dark:bg-[#1B1310] border-khaki/30 dark:border-[#3E2D26] text-cokelat dark:text-[#F5EFE8] hover:bg-khaki/20'
                  }`}
                >
                  {scenario.title}
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl bg-krem dark:bg-[#1B1310] border border-khaki/30 dark:border-[#3E2D26] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-base text-cokelat dark:text-[#F5EFE8]">
                {activeP3k.title}
              </h3>
              <span className="text-xs font-semibold text-hijau dark:text-[#81C784] whitespace-nowrap">
                {activeP3k.urgency}
              </span>
            </div>

            <div className="space-y-2">
              {activeP3k.steps.map((step, index) => {
                const stepKey = `${activeP3k.id}-${index}`;
                const done = checkedP3kSteps.includes(stepKey);
                return (
                  <button
                    key={stepKey}
                    type="button"
                    onClick={() => toggleP3kStep(stepKey)}
                    className="w-full min-h-[44px] p-3 rounded-xl bg-white dark:bg-[#241B18] border border-khaki/25 dark:border-[#3E2D26] text-left flex items-start gap-3 hover:border-hijau/45 transition-colors"
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        done
                          ? 'bg-hijau border-hijau text-krem'
                          : 'bg-krem dark:bg-[#1B1310] border-khaki/50 dark:border-[#5D4339] text-transparent'
                      }`}
                      aria-hidden="true"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </span>
                    <span
                      className={`text-sm leading-relaxed ${
                        done
                          ? 'text-cokelat/60 dark:text-[#9D877E] line-through'
                          : 'text-cokelat dark:text-[#F5EFE8]'
                      }`}
                    >
                      {step}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl bg-merah/10 border border-merah/30 p-3 flex items-start gap-2.5 text-xs text-merah dark:text-[#F28B82]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="font-medium leading-relaxed">{activeP3k.warning}</p>
            </div>
          </div>
        </section>
      )}

      {/* Tool 4: Semaphore */}
      {activeTool === 'semaphore' && (
        <section className="rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-cokelat dark:text-[#F5EFE8]">
                Peraga Isyarat Semaphore
              </h2>
              <p className="text-xs text-cokelat/75 dark:text-[#B8A39B]">
                Ketuk huruf atau putar kata untuk melihat posisi bendera tangan kanan & kiri
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSemaphoreIndex(0);
                setIsAnimatingSemaphore(true);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-hijau text-krem hover:bg-hijau/90 text-xs font-semibold flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isAnimatingSemaphore ? 'Memutar...' : 'Putar Kata'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-5 rounded-2xl bg-krem dark:bg-[#1B1310] border border-khaki/30 dark:border-[#3E2D26] p-4 flex flex-col items-center">
              <svg
                viewBox="0 0 200 150"
                className="w-48 h-36"
                role="img"
                aria-label={`Posisi bendera Semaphore untuk huruf ${currentSemaphoreLetter}`}
              >
                <circle cx="100" cy="40" r="12" fill="#6D4C41" />
                <rect x="89" y="55" width="22" height="44" rx="8" fill="#6D4C41" />
                <line x1="95" y1="99" x2="90" y2="136" stroke="#6D4C41" strokeWidth="6" strokeLinecap="round" />
                <line x1="105" y1="99" x2="110" y2="136" stroke="#6D4C41" strokeWidth="6" strokeLinecap="round" />

                <line
                  x1="92"
                  y1="66"
                  x2={rightArmEnd.x}
                  y2={rightArmEnd.y}
                  stroke="#A1887F"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <circle cx={rightArmEnd.x} cy={rightArmEnd.y} r="6" fill="#C62828" />

                <line
                  x1="108"
                  y1="66"
                  x2={leftArmEnd.x}
                  y2={leftArmEnd.y}
                  stroke="#A1887F"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <circle cx={leftArmEnd.x} cy={leftArmEnd.y} r="6" fill="#2E7D32" />
              </svg>

              <div className="text-center space-y-0.5">
                <p className="font-mono text-2xl font-bold text-cokelat dark:text-[#F5EFE8]">
                  Huruf {currentSemaphoreLetter}
                </p>
                <p className="text-xs text-cokelat/75 dark:text-[#B8A39B] tabular-nums">
                  Posisi sudut: {rightHandDeg}° & {leftHandDeg}°
                </p>
              </div>
            </div>

            <div className="md:col-span-7 space-y-3">
              <div>
                <label
                  htmlFor="semaphore-word"
                  className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1.5"
                >
                  Kata Latihan
                </label>
                <input
                  id="semaphore-word"
                  type="text"
                  maxLength={24}
                  value={semaphoreWord}
                  onChange={(e) => {
                    setIsAnimatingSemaphore(false);
                    setSemaphoreIndex(0);
                    setSemaphoreWord(e.target.value);
                  }}
                  placeholder="Contoh: PRAMUKA"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-sm font-medium text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {cleanSemaphoreLetters.map((letter, idx) => (
                  <button
                    key={`${letter}-${idx}`}
                    type="button"
                    onClick={() => {
                      setIsAnimatingSemaphore(false);
                      setSemaphoreIndex(idx);
                    }}
                    className={`min-h-[40px] min-w-[40px] px-2.5 rounded-xl font-mono text-sm font-bold border transition-colors ${
                      idx === semaphoreIndex
                        ? 'bg-cokelat border-cokelat text-krem dark:bg-[#E8C597] dark:border-[#E8C597] dark:text-[#241712]'
                        : 'bg-krem dark:bg-[#1B1310] border-khaki/30 dark:border-[#3E2D26] text-cokelat dark:text-[#F5EFE8] hover:bg-khaki/20'
                    }`}
                  >
                    {letter}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Tool 5: Morse */}
      {activeTool === 'morse' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <section className="lg:col-span-7 bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] rounded-2xl p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-cokelat dark:text-[#F5EFE8]">
                  Teks ke Sandi Morse
                </h2>
                <p className="text-xs text-cokelat/75 dark:text-[#B8A39B]">
                  Mendukung huruf A–Z dan angka 0–9
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMorseInput('')}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-cokelat dark:text-[#F5EFE8] hover:bg-khaki/20 text-xs font-semibold flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={playMorseAudio}
                  disabled={!soundEnabled || isPlayingMorse || !morseOutput}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-hijau text-krem hover:bg-hijau/90 disabled:opacity-60 text-xs font-semibold flex items-center gap-2 whitespace-nowrap"
                >
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {!soundEnabled
                      ? 'Suara Dimatikan'
                      : isPlayingMorse
                      ? 'Memutar...'
                      : 'Bunyikan Peluit'}
                  </span>
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="morse-input"
                className="block text-xs font-medium text-cokelat/80 dark:text-[#D9C7BF] mb-1.5"
              >
                Masukkan Kalimat Latihan
              </label>
              <input
                id="morse-input"
                type="text"
                maxLength={60}
                value={morseInput}
                onChange={(e) => setMorseInput(e.target.value)}
                placeholder="Ketik pesan di sini..."
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/35 dark:border-[#3E2D26] text-sm font-medium text-cokelat dark:text-[#F5EFE8] focus:outline-none focus:border-hijau"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {QUICK_PHRASES.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => setMorseInput(phrase)}
                  className="min-h-[36px] px-3 py-1 rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/30 dark:border-[#3E2D26] hover:border-cokelat/50 text-xs font-medium text-cokelat dark:text-[#F5EFE8] transition-colors"
                >
                  {phrase}
                </button>
              ))}
            </div>

            <div className="rounded-2xl bg-cokelat dark:bg-[#1A110E] border border-transparent dark:border-[#4A352D] text-krem p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-krem/75">Hasil Konversi Morse</p>
                <button
                  type="button"
                  onClick={() => copyText(morseOutput, setMorseCopied)}
                  disabled={!morseOutput}
                  className="min-h-[36px] px-3 py-1 rounded-xl bg-krem/15 hover:bg-krem/25 text-krem text-xs font-medium flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{morseCopied ? 'Tersalin' : 'Salin'}</span>
                </button>
              </div>
              <p className="font-mono text-base sm:text-lg font-semibold tracking-widest break-words min-h-[28px]">
                {morseOutput || '—'}
              </p>
            </div>
          </section>

          <section className="lg:col-span-5 bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] rounded-2xl p-4 sm:p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-cokelat dark:text-[#F5EFE8]">
                Uraian Per Karakter
              </h2>
              <p className="text-xs text-cokelat/75 dark:text-[#B8A39B]">
                Potongan titik (.) dan garis (-) untuk setiap huruf
              </p>
            </div>

            {morseBreakdown.length === 0 ? (
              <div className="rounded-2xl bg-krem dark:bg-[#1B1310] border border-khaki/25 dark:border-[#3E2D26] p-5 text-sm text-cokelat/70 dark:text-[#B8A39B]">
                Ketik huruf atau angka pada kolom di samping untuk melihat uraian kode.
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-72 overflow-y-auto pr-1">
                {morseBreakdown.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-xl bg-krem dark:bg-[#1B1310] border border-khaki/25 dark:border-[#3E2D26] px-3 py-2 text-center"
                  >
                    <p className="font-display font-bold text-xs text-cokelat dark:text-[#F5EFE8]">
                      {entry.char}
                    </p>
                    <p className="font-mono text-xs font-semibold text-hijau dark:text-[#81C784] mt-0.5">
                      {entry.code}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

    </div>
  );
}
