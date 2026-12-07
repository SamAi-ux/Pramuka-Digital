import {
  AppSettings,
  AuthSession,
  DailyCheckinState,
  GudepProfile,
  InstitutionConfig,
  KegiatanItem,
  LabTaskItem,
  LabToolKey,
  MateriFolder,
  MateriItem,
  P3kScenario,
  SkuItem,
  TingkatanKey,
  UserProfile,
} from '../types/scout';

export const TINGKATAN_OPTIONS: TingkatanKey[] = [
  'Siaga',
  'Penggalang',
  'Penegak',
  'Pandega',
  'Pembina Damping',
  'Pembina',
];

export function isPembinaTingkatan(tingkatan: TingkatanKey): boolean {
  return tingkatan === 'Pembina' || tingkatan === 'Pembina Damping';
}

export function isStudentTingkatan(tingkatan: TingkatanKey): boolean {
  return !isPembinaTingkatan(tingkatan);
}

export function formatKakakUsername(raw: string): string {
  const cleaned = raw.trim().replace(/^kakak\s+/i, '').trim();
  return cleaned ? `Kakak ${cleaned}` : 'Kakak Pramuka';
}

export function stripKakakPrefix(fullUsername: string): string {
  return fullUsername.replace(/^kakak\s+/i, '').trim();
}

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentWeekDays(referenceDate = new Date()): Array<{
  dateKey: string;
  label: string;
  isToday: boolean;
}> {
  const labels = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  const dayOfWeek = referenceDate.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(referenceDate);
  monday.setDate(referenceDate.getDate() + diffToMonday);
  const todayKey = getLocalDateKey(referenceDate);

  return labels.map((label, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const dateKey = getLocalDateKey(d);
    return {
      dateKey,
      label,
      isToday: dateKey === todayKey,
    };
  });
}

function buildInitialWeeklyDates(): string[] {
  const now = new Date();
  const result: string[] = [];
  for (let offset = 3; offset >= 1; offset--) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    result.push(getLocalDateKey(d));
  }
  return result;
}

export const INITIAL_AUTH_SESSION: AuthSession = {
  isLoggedIn: true,
  hasCompletedBiodata: true,
  loginMethod: 'manual',
  email: 'arya.pratama@pramuka.id',
};

export const INITIAL_APP_SETTINGS: AppSettings = {
  theme: 'light',
  soundEnabled: true,
  notificationsEnabled: true,
};

export const INITIAL_CHECKIN_STATE: DailyCheckinState = {
  streak: 3,
  points: 30,
  lastCheckinDate: null,
  weeklyDates: buildInitialWeeklyDates(),
};

export const INITIAL_GUDEP_PROFILE: GudepProfile = {
  nomorGudep: '04.012',
  namaPangkalan: 'SMPN 1 Nusantara',
  kota: 'Kota Bogor',
};

export const INITIAL_USER_PROFILE: UserProfile = {
  name: 'Arya Pratama',
  usernameKakak: 'Kakak Arya',
  email: 'arya.pratama@pramuka.id',
  tingkatan: 'Penggalang',
  asalSekolah: 'SMPN 1 Nusantara',
  nomorGudep: '04.012',
  regu: 'Regu Rajawali',
  tahap: 'Tahap 1',
  role: 'anggota',
  adminPin: '1234',
};

export const TOOLBOX_TOOLS: Array<{
  id: LabToolKey;
  label: string;
  shortDesc: string;
}> = [
  { id: 'kompas', label: 'Kompas', shortDesc: 'Simulasi azimut' },
  { id: 'sandi', label: 'Sandi', shortDesc: 'Sandi geser' },
  { id: 'p3k', label: 'P3K', shortDesc: 'Panduan cepat' },
  { id: 'semaphore', label: 'Semaphore', shortDesc: 'Bendera isyarat' },
  { id: 'morse', label: 'Morse', shortDesc: 'Titik & garis' },
];

export const INITIAL_MATERI_FOLDERS: MateriFolder[] = [
  {
    id: 'folder-dasar',
    name: 'Dasar Kepramukaan',
    description: 'Tri Satya, Dasa Darma, dan seragam pasukan',
    institutionId: null,
    createdAt: '2026-11-15T08:00:00.000Z',
  },
  {
    id: 'folder-teknis',
    name: 'Keterampilan, Sandi & P3K',
    description: 'Simpul, sandi Morse, pertolongan pertama, dan navigasi',
    institutionId: null,
    createdAt: '2026-11-18T08:00:00.000Z',
  },
  {
    id: 'folder-inst-rajawali',
    name: 'Modul Pasukan Rajawali 04.012',
    description: 'Materi khusus internal Gudep SMPN 1 Nusantara',
    institutionId: 'inst-rajawali-04012',
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'folder-inst-elang',
    name: 'Modul Ambalan Elang 07.021',
    description: 'Materi khusus internal Gudep SMAN 3 Harapan',
    institutionId: 'inst-elang-07021',
    createdAt: '2026-12-01T08:00:00.000Z',
  },
];

export const INITIAL_MATERI: MateriItem[] = [
  {
    id: 'mat-1',
    title: 'Tri Satya, Dasa Darma & Sejarah Kepanduan',
    category: 'Kepramukaan',
    duration: '8 menit baca',
    summary:
      'Memahami kode kehormatan Penggalang serta nilai sejarah Bapak Pandu Dunia dan Gerakan Pramuka Indonesia.',
    points: [
      'Tri Satya adalah janji sukarela Pramuka kepada Tuhan, NKRI, dan sesama.',
      'Dasa Darma memuat sepuluh pedoman moral dari takwa hingga suci dalam pikiran, perkataan, dan perbuatan.',
      'Gerakan Pramuka Indonesia diresmikan pada 14 Agustus 1961 melalui Keppres No. 238 Tahun 1961.',
    ],
    sourceType: 'manual',
    folderId: 'folder-dasar',
    isPublished: true,
    createdAt: '2026-11-20T08:00:00.000Z',
    completed: true,
  },
  {
    id: 'mat-2',
    title: 'Atribut Seragam & Struktur Regu Penggalang',
    category: 'Kepramukaan',
    duration: '6 menit baca',
    summary:
      'Mengenal tata letak tanda pelantikan, tanda lokasi Gudep, papan nama regu, dan peran Pinru.',
    points: [
      'Tanda pelantikan dipasang di saku kiri (putra) atau kerah kiri (putri).',
      'Satu regu Penggalang beranggotakan 6 hingga 8 orang dipimpin oleh Pemimpin Regu (Pinru).',
      'Setangan leher merah putih melambangkan keberanian dan kesucian jiwa muda.',
    ],
    sourceType: 'manual',
    folderId: 'folder-dasar',
    isPublished: true,
    createdAt: '2026-11-22T08:00:00.000Z',
    completed: false,
  },
  {
    id: 'mat-3',
    title: 'Simpul Mati, Pangkal, Jangkar & Ikatan Palang',
    category: 'Pioneering & Sandi',
    duration: '12 menit praktik',
    summary:
      'Keterampilan tali-temali inti untuk mendirikan tiang bendera, menara pandang sederhana, dan tandu.',
    points: [
      'Simpul mati menyambung dua utas tali sama besar yang kering.',
      'Simpul pangkal mengawali dan mengakhiri ikatan palang maupun silang pada tongkat.',
      'Ikatan palang mengikat dua tongkat yang bersilangan tegak lurus 90 derajat.',
    ],
    sourceType: 'manual',
    folderId: 'folder-teknis',
    isPublished: true,
    createdAt: '2026-11-24T08:00:00.000Z',
    completed: false,
  },
  {
    id: 'mat-4',
    title: 'Sandi Morse, Peluit & Sandi Geser Dasar',
    category: 'Pioneering & Sandi',
    duration: '10 menit latihan',
    summary:
      'Teknik pengiriman berita jarak jauh menggunakan kombinasi titik-garis serta pola pergeseran huruf.',
    points: [
      'Titik (.) bernilai 1 ketukan pendek dan garis (-) bernilai 3 ketukan panjang.',
      'Spasi antar huruf memakai jeda 3 ketukan, antar kata memakai tanda pemisah (/).',
      'Gunakan Scout Lab di aplikasi ini untuk berlatih Sandi Morse dan Sandi Geser.',
    ],
    sourceType: 'manual',
    folderId: 'folder-teknis',
    isPublished: true,
    createdAt: '2026-11-26T08:00:00.000Z',
    completed: false,
  },
  {
    id: 'mat-5',
    title: 'Pertolongan Pertama Lapangan & Bivak Darurat',
    category: 'Kesehatan & Survival',
    duration: '11 menit praktik',
    summary:
      'Langkah cepat menangani luka ringan, keseleo, dehidrasi, serta mendirikan bivak pelindung hujan.',
    points: [
      'Bersihkan luka lecet dengan air bersih mengalir sebelum menutup dengan kasa steril.',
      'Terapkan prinsip RICE (Rest, Ice, Compression, Elevation) pada cedera keseleo ringan.',
      'Pilih lokasi bivak yang datar, jauh dari alur air hujan, dan bebas ranting rapuh di atasnya.',
    ],
    sourceType: 'manual',
    folderId: 'folder-teknis',
    isPublished: true,
    createdAt: '2026-11-28T08:00:00.000Z',
    completed: false,
  },
  {
    id: 'mat-6',
    title: 'Kompas Bidik & Orientasi Peta Topografi',
    category: 'Kesehatan & Survival',
    duration: '9 menit baca',
    summary:
      'Membaca sudut azimuth 0–359 derajat dan menyamakan arah utara peta dengan utara kompas.',
    points: [
      'Arah Utara pada 0°/360°, Timur 90°, Selatan 180°, dan Barat 270°.',
      'Back azimuth dihitung dengan menambah atau mengurangi 180 derajat dari sudut bidik.',
      'Jauhkan kompas dari benda besi atau magnet ponsel saat membidik titik acuan.',
    ],
    sourceType: 'manual',
    folderId: 'folder-teknis',
    isPublished: true,
    createdAt: '2026-11-30T08:00:00.000Z',
    completed: false,
  },
];

export const INITIAL_SKU: SkuItem[] = [
  {
    id: 'sku-1',
    number: 1,
    title: 'Ketaatan Ibadah & Toleransi Beragama',
    category: 'Spiritual',
    requirement:
      'Selalu taat menjalankan ibadah sesuai agamanya serta menghargai teman yang berbeda keyakinan.',
    achieved: true,
  },
  {
    id: 'sku-2',
    number: 2,
    title: 'Hafal & Mengamalkan Tri Satya serta Dasa Darma',
    category: 'Emosional',
    requirement:
      'Mampu mengucapkan Tri Satya dan Dasa Darma Penggalang dengan lancar beserta contoh penerapannya.',
    achieved: true,
  },
  {
    id: 'sku-3',
    number: 3,
    title: 'Mengenal Salam Pramuka & Lambang Tunas Kelapa',
    category: 'Sosial',
    requirement:
      'Menjelaskan tiga jenis salam Pramuka dan makna filosofis lambang Gerakan Pramuka.',
    achieved: false,
  },
  {
    id: 'sku-4',
    number: 4,
    title: 'Menunjukkan 8 Arah Mata Angin dengan Kompas',
    category: 'Intelektual',
    requirement:
      'Mampu membidik sudut azimuth dasar dan menyebutkan 8 arah mata angin di lapangan terbuka.',
    achieved: false,
  },
  {
    id: 'sku-5',
    number: 5,
    title: 'Membuat 4 Simpul Dasar Pionering',
    category: 'Intelektual',
    requirement:
      'Dapat mempraktikkan simpul mati, simpul hidup, simpul pangkal, dan simpul anyam dengan benar.',
    achieved: false,
  },
  {
    id: 'sku-6',
    number: 6,
    title: 'Pengiriman Berita Sandi Morse & Semaphore',
    category: 'Intelektual',
    requirement:
      'Mampu membaca dan menyusun minimal 1 kalimat singkat dalam Sandi Morse atau isyarat Semaphore.',
    achieved: false,
  },
  {
    id: 'sku-7',
    number: 7,
    title: 'Peraturan Baris-Berbaris (PBB) Dasar',
    category: 'Fisik',
    requirement:
      'Melaksanakan aba-aba sikap sempurna, hadap kanan/kiri, balik kanan, dan penghormatan dengan tepat.',
    achieved: false,
  },
];

export const INITIAL_KEGIATAN: KegiatanItem[] = [
  {
    id: 'keg-1',
    title: 'Latihan Rutin Mingguan & Uji Simpul Dasar',
    date: 'Sabtu, 5 Des 2026',
    time: '14.30 – 17.00 WIB',
    location: 'Lapangan Utama Gudep 04.012',
    category: 'Latihan Rutin',
    status: 'Wajib',
    joined: true,
  },
  {
    id: 'keg-2',
    title: 'Klinik Sandi Morse & Pengenalan Kompas Bidik',
    date: 'Rabu, 9 Des 2026',
    time: '15.30 – 17.00 WIB',
    location: 'Sanggar Pramuka Pangkalan',
    category: 'Pelatihan Teknis',
    status: 'Terjadwal',
    joined: false,
  },
  {
    id: 'keg-3',
    title: 'Perkemahan Sabtu-Minggu (Persami) Tahap 1',
    date: '19–20 Des 2026',
    time: '07.00 WIB – Selesai',
    location: 'Bumi Perkemahan Cibubur',
    category: 'Perkemahan',
    status: 'Wajib',
    joined: false,
  },
  {
    id: 'keg-4',
    title: 'Aksi Bersih Taman & Penanaman Pohon Regu',
    date: 'Minggu, 27 Des 2026',
    time: '06.30 – 09.30 WIB',
    location: 'Taman Kota Nusantara',
    category: 'Bakti Sosial',
    status: 'Terjadwal',
    joined: false,
  },
  {
    id: 'keg-5',
    title: 'Upacara Pembukaan Latihan Semester Ganjil',
    date: 'Sabtu, 21 Nov 2026',
    time: '07.30 – 09.30 WIB',
    location: 'Lapangan Utama Gudep 04.012',
    category: 'Upacara',
    status: 'Selesai',
    joined: true,
  },
];

export const INITIAL_LAB_TASKS: LabTaskItem[] = [
  {
    id: 'lab-task-1',
    title: 'Uji Bidik Sudut Timur Laut (45°) & Back Azimuth',
    tool: 'kompas',
    instruction:
      'Arahkan kompas ke sudut 45°, catat arah mata anginnya, lalu hitung nilai back azimuth.',
    points: 15,
    completed: false,
  },
  {
    id: 'lab-task-2',
    title: 'Kirim Sandi Morse "SIAP SEDIA"',
    tool: 'morse',
    instruction:
      'Ubah kalimat SIAP SEDIA ke kode titik-garis dan putar bunyi peluit untuk latihan pendengaran.',
    points: 20,
    completed: false,
  },
  {
    id: 'lab-task-3',
    title: 'Simulasi Penanganan Keseleo Metode RICE',
    tool: 'p3k',
    instruction:
      'Pelajari dan centang seluruh 4 langkah penanganan cedera keseleo pada panduan P3K.',
    points: 15,
    completed: false,
  },
];

export function createFutureIsoTimestamp(hoursFromNow: number): string {
  return new Date(Date.now() + hoursFromNow * 60 * 60 * 1000).toISOString();
}

export const NATIONAL_SCOUT_NEWS_URL =
  'https://www.google.com/search?q=Berita+Pramuka+Nasional+Terkini';

export const INITIAL_INSTITUTION_CONFIG: InstitutionConfig = {
  id: 'inst-rajawali-04012',
  namaPramukaKhusus: 'Pramuka Rajawali 04.012',
  namaGudep: 'SMPN 1 Nusantara',
  nomorGudep: '04.012',
  kota: 'Kota Bogor',
  pinAkses: '04012',
  pengumumanJudul: 'Pengumuman Khusus Pembina Rajawali',
  pengumumanIsi:
    'Bawa peralatan P3K, tali pramuka 5 meter, dan buku SKU untuk latihan rutin hari Sabtu pukul 14.30 WIB.',
  pengumumanExpiresAt: createFutureIsoTimestamp(24),
  accessExpiresAt: createFutureIsoTimestamp(24 * 365),
  materi: [
    {
      id: 'inst-mat-1',
      title: 'Tata Tertib & Adat Pasukan Rajawali 04.012',
      category: 'Kepramukaan',
      duration: '7 menit baca',
      summary:
        'Pedoman disiplin apel sore, tata cara penggunaan setangan leher, dan tradisi regu di SMPN 1 Nusantara.',
      points: [
        'Apel pembukaan latihan dimulai tepat pukul 14.30 WIB di lapangan utama.',
        'Setiap regu wajib membawa buku SKU, peluit, dan tali pramuka minimal 5 meter.',
        'Pemimpin Regu melaporkan kesiapan anggota kepada Pembina Damping sebelum latihan.',
      ],
      sourceType: 'manual',
      folderId: 'folder-inst-rajawali',
      isPublished: true,
      createdAt: '2026-12-01T08:00:00.000Z',
      completed: false,
    },
    {
      id: 'inst-mat-2',
      title: 'Modul Pionering Tiang Bendera Regu Rajawali',
      category: 'Pioneering & Sandi',
      duration: '15 menit praktik',
      summary:
        'Panduan khusus pangkalan 04.012 untuk mendirikan tiang bendera 3 tongkat dengan ikatan kaki tiga.',
      points: [
        'Siapkan 3 tongkat bambu 160 cm dan 2 utas tali 5 meter.',
        'Gunakan ikatan kaki tiga di puncak sambungan dan simpul pangkal sebagai pengunci.',
        'Uji kekokohan tiang sebelum mengibarkan bendera regu.',
      ],
      sourceType: 'manual',
      folderId: 'folder-inst-rajawali',
      isPublished: true,
      createdAt: '2026-12-02T08:00:00.000Z',
      completed: false,
    },
  ],
  kegiatan: [
    {
      id: 'inst-keg-1',
      title: 'Latihan Khusus Pasukan Rajawali · Persiapan Lomba Tingkat',
      date: 'Sabtu, 12 Des 2026',
      time: '14.00 – 17.30 WIB',
      location: 'Lapangan SMPN 1 Nusantara',
      category: 'Latihan Khusus',
      status: 'Wajib',
      joined: false,
    },
    {
      id: 'inst-keg-2',
      title: 'Uji Kenaikan SKU & TKK Khusus Pangkalan 04.012',
      date: 'Sabtu, 19 Des 2026',
      time: '08.00 – 12.00 WIB',
      location: 'Sanggar Rajawali 04.012',
      category: 'Ujian SKU',
      status: 'Terjadwal',
      joined: false,
    },
  ],
  labTasks: [
    {
      id: 'inst-lab-1',
      title: 'Tugas Rajawali: Dekode Sandi AN Pesan Pembina',
      tool: 'sandi',
      instruction:
        'Gunakan alat Sandi Geser (geser 13) untuk memecahkan pesan "ENWNJNYV FVNC" dari Pembina.',
      points: 25,
      completed: false,
    },
    {
      id: 'inst-lab-2',
      title: 'Tugas Rajawali: Peraga Semaphore Kata "RAJAWALI"',
      tool: 'semaphore',
      instruction:
        'Ketik kata RAJAWALI pada alat Semaphore dan putar animasi huruf satu per satu.',
      points: 20,
      completed: false,
    },
  ],
};

export const INITIAL_INSTITUTIONS: InstitutionConfig[] = [
  INITIAL_INSTITUTION_CONFIG,
  {
    id: 'inst-elang-07021',
    namaPramukaKhusus: 'Pramuka Elang 07.021',
    namaGudep: 'SMAN 3 Harapan',
    nomorGudep: '07.021',
    kota: 'Kota Bandung',
    pinAkses: '07021',
    pengumumanJudul: 'Instruksi Ambalan Elang 07.021',
    pengumumanIsi:
      'Persiapkan perlengkapan navigasi kompas dan laporan giat bakti untuk musyawarah Ambalan hari Minggu.',
    pengumumanExpiresAt: createFutureIsoTimestamp(24),
    accessExpiresAt: createFutureIsoTimestamp(24 * 365),
    materi: [
      {
        id: 'inst-elang-mat-1',
        title: 'Adat & Sandi Ambalan Elang SMAN 3 Harapan',
        category: 'Kepramukaan',
        duration: '9 menit baca',
        summary:
          'Tata adat Dewan Ambalan, tradisi renungan api unggun, dan tata kelola sangga Penegak 07.021.',
        points: [
          'Sangga terdiri atas Sangga Perintis, Penegas, Pencoba, Pendobrak, dan Pelaksana.',
          'Pemangku Adat menjaga jalannya musyawarah serta tradisi pembukaan latihan.',
          'Setiap anggota wajib mencatat log kegiatan bakti masyarakat di buku log sangga.',
        ],
        sourceType: 'manual',
        folderId: 'folder-inst-elang',
        isPublished: true,
        createdAt: '2026-12-03T08:00:00.000Z',
        completed: false,
      },
      {
        id: 'inst-elang-mat-2',
        title: 'Navigasi Gunung Hutan & Peta Kontur Ambalan Elang',
        category: 'Kesehatan & Survival',
        duration: '14 menit baca',
        summary:
          'Teknik membaca garis kontur, resection dua titik puncak, serta manajemen perbekalan pendakian.',
        points: [
          'Garis kontur rapat menandakan lereng terjal; kontur renggang berarti landai.',
          'Gunakan dua titik acuan berbeda minimal bersudut 30 derajat untuk resection akurat.',
        ],
        sourceType: 'manual',
        folderId: 'folder-inst-elang',
        isPublished: true,
        createdAt: '2026-12-04T08:00:00.000Z',
        completed: false,
      },
    ],
    kegiatan: [
      {
        id: 'inst-elang-keg-1',
        title: 'Pengembaraan & Navigasi Darat Ambalan Elang 07.021',
        date: 'Minggu, 13 Des 2026',
        time: '06.30 – 16.00 WIB',
        location: 'Hutan Raya Juanda, Bandung',
        category: 'Pelatihan Teknis',
        status: 'Wajib',
        joined: false,
      },
    ],
    labTasks: [
      {
        id: 'inst-elang-lab-1',
        title: 'Tugas Elang: Bidik Kompas Resection 120°',
        tool: 'kompas',
        instruction:
          'Set kompas pada sudut 120 derajat dan tentukan back azimuth untuk jalur kembali.',
        points: 30,
        completed: false,
      },
    ],
  },
];

export const MORSE_DICT: Record<string, string> = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
  '0': '-----',
  '1': '.----',
  '2': '..---',
  '3': '...--',
  '4': '....-',
  '5': '.....',
  '6': '-....',
  '7': '--...',
  '8': '---..',
  '9': '----.',
};

export const SEMAPHORE_POSITIONS: Record<string, [number, number]> = {
  A: [135, 180],
  B: [90, 180],
  C: [45, 180],
  D: [0, 180],
  E: [180, 315],
  F: [180, 270],
  G: [180, 225],
  H: [90, 135],
  I: [45, 135],
  J: [0, 270],
  K: [135, 0],
  L: [135, 315],
  M: [135, 270],
  N: [135, 225],
  O: [45, 90],
  P: [90, 0],
  Q: [90, 315],
  R: [90, 270],
  S: [90, 225],
  T: [45, 0],
  U: [45, 315],
  V: [0, 225],
  W: [270, 315],
  X: [225, 315],
  Y: [45, 270],
  Z: [225, 270],
};

export const P3K_SCENARIOS: P3kScenario[] = [
  {
    id: 'luka-lecet',
    title: 'Luka Lecet & Goresan',
    urgency: 'Penanganan Ringan',
    steps: [
      'Cuci tangan terlebih dahulu atau gunakan sarung tangan medis bersih.',
      'Bilas area luka dengan air bersih mengalir selama 2–3 menit untuk membuang pasir atau kotoran.',
      'Keringkan tepi luka dengan kasa steril, lalu oleskan antiseptik secukupnya.',
      'Tutup luka dengan plester atau kasa steril agar terhindar dari debu saat berkegiatan.',
    ],
    warning: 'Segera rujuk ke fasilitas kesehatan bila luka dalam, terus berdarah, atau berisiko infeksi.',
  },
  {
    id: 'keseleo',
    title: 'Keseleo / Terkilir (RICE)',
    urgency: 'Perlu Imobilisasi',
    steps: [
      'Rest: Hentikan aktivitas berjalan dan istirahatkan sendi yang cedera.',
      'Ice: Kompres dingin terbungkus kain selama 15 menit untuk meredakan bengkak.',
      'Compression: Balut perlahan dengan perban elastis tanpa membuat kesemutan.',
      'Elevation: Posisikan bagian cedera lebih tinggi dari jantung saat beristirahat.',
    ],
    warning: 'Jangan memijat atau memaksa sendi bergerak bila terlihat perubahan bentuk tulang.',
  },
  {
    id: 'pingsan',
    title: 'Pingsan / Kelelahan Panas',
    urgency: 'Prioritas Tinggi',
    steps: [
      'Pindahkan anggota ke tempat teduh dengan sirkulasi udara lancar.',
      'Baringkan terlentang dan tinggikan kedua kaki sekitar 20–30 cm.',
      'Longgarkan ikat pinggang, setangan leher, dan kancing kerah seragam.',
      'Setelah sadar penuh, berikan air minum sedikit demi sedikit.',
    ],
    warning: 'Hubungi pembina dan layanan darurat medis jika tidak sadar dalam 2 menit atau sesak napas.',
  },
  {
    id: 'mimisan',
    title: 'Mimisan Saat Panas Terik',
    urgency: 'Penanganan Cepat',
    steps: [
      'Dudukkan anggota dengan badan sedikit condong ke depan (jangan menengadah).',
      'Jepit bagian lunak hidung menggunakan ibu jari dan telunjuk selama 10 menit.',
      'Minta bernapas perlahan lewat mulut dan beri kompres dingin di pangkal hidung.',
      'Hindari meniup atau mengorek hidung selama beberapa jam setelah darah berhenti.',
    ],
    warning: 'Perlu pemeriksaan medis bila perdarahan berlanjut lebih dari 20 menit.',
  },
];
