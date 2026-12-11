import {
  Assignment,
  Course,
  EventItem,
  ExamSchedule,
  Material,
  ModuleQuiz,
  NewsArticle,
  Quiz,
  SubscriptionPlan,
} from '../types/lms';
import { EXPANDED_STARTER_MATERIALS } from './curriculumModules';
import {
  COMPREHENSIVE_FINAL_EXAMS,
  STARTER_MODULE_ASSIGNMENTS,
  STARTER_MODULE_QUIZZES as MODULE_QUIZZES_DATA,
} from './moduleAssessments';

export const STARTER_MODULE_QUIZZES: Record<string, ModuleQuiz[]> = MODULE_QUIZZES_DATA;

export const HERO_IMAGE_URL = '/src/assets/images/hero_lms_workspace_1794918361238.jpg';

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'starter',
    name: 'Pemula',
    targetAudience: 'Untuk pengajar mandiri yang mulai berbagi materi',
    priceMonthly: 0,
    maxCourses: 2,
    maxStudentsLabel: 'Hingga 50 siswa per kursus',
    analyticsLevel: 'Ringkasan progres & skor dasar',
    apiAccessLabel: 'REST API mode baca (Read-Only)',
    highlights: [
      'Maksimal 2 kursus aktif',
      'Unggah materi unduhan hingga 10 modul',
      'Pembuat kuis pilihan ganda daring',
      'Forum diskusi terintegrasi',
    ],
  },
  {
    id: 'pro',
    name: 'Kreator Pro',
    targetAudience: 'Untuk instruktur aktif & mentor profesional',
    priceMonthly: 149000,
    maxCourses: 15,
    maxStudentsLabel: 'Hingga 1.000 siswa aktif',
    analyticsLevel: 'Analitik per butir soal & corong kelulusan',
    apiAccessLabel: 'REST API Read & Write + Ekspor CSV',
    highlights: [
      'Hingga 15 kursus di berbagai kategori',
      'Penjadwalan ujian & pengingat push PWA',
      'Evaluasi materi & analisis kesulitan soal',
      'Kunci API khusus untuk sinkronisasi LMS luar',
    ],
  },
  {
    id: 'enterprise',
    name: 'Akademi Enterprise',
    targetAudience: 'Untuk lembaga pelatihan, kampus, dan korporasi',
    priceMonthly: 499000,
    maxCourses: 999,
    maxStudentsLabel: 'Kapasitas siswa tanpa batas',
    analyticsLevel: 'Analitik lengkap kohort & audit performa',
    apiAccessLabel: 'REST API penuh + Webhook sinkronisasi massal',
    highlights: [
      'Kursus & modul unduhan tanpa batas',
      'Prioritas sinkronisasi Moodle / Canvas / Siakad',
      'Ekspor laporan performa seluruh peserta',
      'Dukungan multi-kunci integrasi eksternal',
    ],
  },
];

export const STARTER_INSTRUCTOR_IDS = [
  'starter-instructor-hipmi',
  'starter-instructor-1',
  'starter-instructor-2',
  'starter-instructor-3',
  'starter-instructor-4',
] as const;

export const STARTER_COURSES: Course[] = [
  {
    id: 'course-bisnis-hipmi',
    title: 'Bisnis dari Nol sampai Expert BY HIPMI',
    subtitle:
      'Kurikulum bisnis lengkap mulai validasi ide & legalitas usaha hingga strategi scale-up, pendanaan investor, dan ekspansi korporasi BY HIPMI.',
    description:
      'Program pembinaan wirausaha berjenjang dari titik nol hingga level mahir (expert) yang disusun bersama praktisi dan mentor jaringan pengusaha muda. Peserta mempelajari validasi masalah pasar & MVP, perancangan Business Model Canvas dan unit economics, pengurusan legalitas NIB/PT/HAKI, pemasaran omnichannel & penjualan B2B, penyusunan SOP operasional serta tata kelola SDM, hingga pembuatan pitch deck investor, ekspansi multi-cabang, dan kesiapan ekspor.',
    category: 'Bisnis',
    level: 'Dasar',
    thumbnailUrl: '/src/assets/images/course_bisnis_hipmi_1794924776258.jpg',
    instructorId: 'starter-instructor-hipmi',
    instructorName: 'Akademi Pengusaha Muda BY HIPMI',
    published: true,
    materialCount: EXPANDED_STARTER_MATERIALS['course-bisnis-hipmi'].length,
    maxQuota: 60,
    isStarter: true,
  },
  {
    id: 'course-web-modern',
    title: 'Arsitektur Web Modern & Sistem Terdistribusi',
    subtitle: 'Pelajari pola desain API, caching, antrean pesan, dan skalabilitas aplikasi web.',
    description:
      'Kursus komprehensif untuk memahami bagaimana sistem web modern dirancang agar tangguh, cepat, dan mudah dipelihara. Mencakup pola RESTful, strategi caching multi-lapis, serta praktik keamanan autentikasi.',
    category: 'Teknologi',
    level: 'Menengah',
    thumbnailUrl: '/src/assets/images/course_web_engineering_1794918362759.jpg',
    instructorId: 'starter-instructor-1',
    instructorName: 'Dr. Raka Pratama',
    published: true,
    materialCount: EXPANDED_STARTER_MATERIALS['course-web-modern'].length,
    maxQuota: 40,
    isStarter: true,
  },
  {
    id: 'course-uiux-system',
    title: 'Desain Sistem & Pengalaman Pengguna (UI/UX)',
    subtitle: 'Bangun sistem desain konsisten, hierarki tipografi, dan alur pengguna yang intuitif.',
    description:
      'Panduan praktis merancang produk digital dari riset pengguna, wireframe, token warna 60-30-10, hingga komponen antarmuka yang memenuhi standar aksesibilitas WCAG AA.',
    category: 'Desain',
    level: 'Dasar',
    thumbnailUrl: '/src/assets/images/course_uiux_design_1794918360952.jpg',
    instructorId: 'starter-instructor-2',
    instructorName: 'Nadia Kusuma, M.Ds',
    published: true,
    materialCount: EXPANDED_STARTER_MATERIALS['course-uiux-system'].length,
    maxQuota: 40,
    isStarter: true,
  },
  {
    id: 'course-business-data',
    title: 'Analisis Data Bisnis & Pengambilan Keputusan',
    subtitle: 'Ubah data operasional menjadi strategi pertumbuhan dan metrik kinerja yang terukur.',
    description:
      'Pelajari cara membaca laporan keuangan operasional, menyusun KPI utama, melakukan analisis kohort pelanggan, dan mempresentasikan temuan data secara meyakinkan kepada pemangku kepentingan.',
    category: 'Bisnis',
    level: 'Menengah',
    thumbnailUrl: '/src/assets/images/course_business_analytics_1794918362482.jpg',
    instructorId: 'starter-instructor-3',
    instructorName: 'Hendra Wijaya, MBA',
    published: true,
    materialCount: EXPANDED_STARTER_MATERIALS['course-business-data'].length,
    maxQuota: 50,
    isStarter: true,
  },
  {
    id: 'course-science-biotech',
    title: 'Bioteknologi Terapan & Metode Riset Ilmiah',
    subtitle: 'Eksplorasi metodologi eksperimen laboratorium, analisis data biologis, dan etika riset.',
    description:
      'Dirancang untuk mahasiswa dan peneliti lintas disiplin ilmu hayati. Membahas teknik preparasi sampel, validasi statistik hasil eksperimen, serta penulisan publikasi ilmiah berstandar internasional.',
    category: 'Sains',
    level: 'Mahir',
    thumbnailUrl: '/src/assets/images/course_science_biotech_1794918363562.jpg',
    instructorId: 'starter-instructor-4',
    instructorName: 'Prof. Sinta Dewi',
    published: true,
    materialCount: EXPANDED_STARTER_MATERIALS['course-science-biotech'].length,
    maxQuota: 30,
    isStarter: true,
  },
];

export const STARTER_MATERIALS: Record<string, Material[]> = EXPANDED_STARTER_MATERIALS;

export const STARTER_QUIZZES: Record<string, Quiz> = COMPREHENSIVE_FINAL_EXAMS;

export function getInitialExamSchedules(): ExamSchedule[] {
  const now = Date.now();
  return [
    {
      id: 'exam-bisnis-hipmi',
      courseId: 'course-bisnis-hipmi',
      courseTitle: 'Bisnis dari Nol sampai Expert BY HIPMI',
      instructorId: 'starter-instructor-hipmi',
      title: 'Sertifikasi Akhir & Bedah Kasus Bisnis BY HIPMI',
      scheduledAt: new Date(now + 4 * 24 * 60 * 60 * 1000).toISOString(),
      durationMinutes: 90,
    },
    {
      id: 'exam-web-midterm',
      courseId: 'course-web-modern',
      courseTitle: 'Arsitektur Web Modern & Sistem Terdistribusi',
      instructorId: 'starter-instructor-1',
      title: 'Ujian Tengah Modul: Perancangan API & Caching',
      scheduledAt: new Date(now + 2 * 60 * 60 * 1000).toISOString(), // 2 jam lagi
      durationMinutes: 60,
    },
    {
      id: 'exam-uiux-cert',
      courseId: 'course-uiux-system',
      courseTitle: 'Desain Sistem & Pengalaman Pengguna (UI/UX)',
      instructorId: 'starter-instructor-2',
      title: 'Sertifikasi Akhir Desain Sistem & Aksesibilitas',
      scheduledAt: new Date(now + 26 * 60 * 60 * 1000).toISOString(), // besok
      durationMinutes: 45,
    },
    {
      id: 'exam-biz-case',
      courseId: 'course-business-data',
      courseTitle: 'Analisis Data Bisnis & Pengambilan Keputusan',
      instructorId: 'starter-instructor-3',
      title: 'Evaluasi Studi Kasus KPI & Analisis Kohort',
      scheduledAt: new Date(now + 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 hari lagi
      durationMinutes: 90,
    },
    {
      id: 'exam-sci-glp',
      courseId: 'course-science-biotech',
      courseTitle: 'Bioteknologi Terapan & Metode Riset Ilmiah',
      instructorId: 'starter-instructor-4',
      title: 'Ujian Komprehensif Biostatistika & Protokol Lab',
      scheduledAt: new Date(now + 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 hari lagi
      durationMinutes: 75,
    },
  ];
}

export function getInitialEvents(): EventItem[] {
  const now = Date.now();
  return [
    {
      id: 'evt-past-orientation',
      title: 'Webinar Orientasi Akademik & Inkubasi Bisnis Mahasiswa HIPMI-PT ITG',
      description:
        'Sesi orientasi kurikulum terpadu, program akselerator startup kampus ITG, dan kiat penyusunan proposal pendanaan bersama tim HIPMI.',
      category: 'Webinar',
      courseId: 'course-bisnis-hipmi',
      courseTitle: 'Bisnis dari Nol sampai Expert BY HIPMI',
      hostId: 'starter-instructor-hipmi',
      hostName: 'Akademi Pengusaha Muda BY HIPMI',
      facilitatorName: 'Mentor Bisnis BPC HIPMI',
      meetUrl: 'https://meet.google.com/hip-mi01-bus',
      scheduledAt: new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString(),
      durationMinutes: 90,
      capacity: 300,
      isStarter: true,
    },
    {
      id: 'evt-past-git',
      title: 'Live Class · Praktik Git Workflow, Branching & Pull Request ITG',
      description:
        'Sesi langsung bedah praktik git branching model, penyelesaian konflik merge, serta code review terstandar.',
      category: 'Live Class (ILT)',
      courseId: 'course-web-modern',
      courseTitle: 'Arsitektur Web Modern & Sistem Terdistribusi',
      hostId: 'starter-instructor-1',
      hostName: 'Dr. Raka Pratama',
      facilitatorName: 'Dr. Raka Pratama',
      meetUrl: 'https://meet.google.com/web-ilt-2026',
      scheduledAt: new Date(now - 1 * 24 * 60 * 60 * 1000).toISOString(),
      durationMinutes: 60,
      capacity: 100,
      isStarter: true,
    },
    {
      id: 'evt-hipmi-mentoring',
      title: 'Mentoring Bisnis BY HIPMI · Bedah Business Model & Pitch Deck',
      description:
        'Sesi mentoring interaktif via Google Meet bersama praktisi pengusaha muda untuk mengulas validasi pasar, struktur HPP, serta kesiapan pendanaan investor.',
      category: 'Mentoring',
      courseId: 'course-bisnis-hipmi',
      courseTitle: 'Bisnis dari Nol sampai Expert BY HIPMI',
      hostId: 'starter-instructor-hipmi',
      hostName: 'Akademi Pengusaha Muda BY HIPMI',
      facilitatorName: 'Mentor Bisnis BPC HIPMI',
      meetUrl: 'https://meet.google.com/hip-mi01-bus',
      scheduledAt: new Date(now + 3 * 60 * 60 * 1000).toISOString(),
      durationMinutes: 90,
      capacity: 250,
      isStarter: true,
    },
    {
      id: 'evt-web-ilt-01',
      title: 'ILT-01 · Arsitektur REST API, Caching & Live Code Review',
      description:
        'Kelas tatap maya terpandu (Instructor-Led Training) membedah pola caching multi-lapis dan praktik audit keamanan endpoint.',
      category: 'Live Class (ILT)',
      courseId: 'course-web-modern',
      courseTitle: 'Arsitektur Web Modern & Sistem Terdistribusi',
      hostId: 'starter-instructor-1',
      hostName: 'Dr. Raka Pratama',
      facilitatorName: 'Dr. Raka Pratama',
      meetUrl: 'https://meet.google.com/web-ilt-2026',
      scheduledAt: new Date(now + 22 * 60 * 60 * 1000).toISOString(),
      durationMinutes: 75,
      capacity: 150,
      isStarter: true,
    },
    {
      id: 'evt-uiux-konsultasi',
      title: 'Sesi Konsultasi · Desain Sistem 60-30-10 & Review Wireframe',
      description:
        'Konsultasi langsung portofolio dan konsistensi token desain antarmuka bersama fasilitator desain.',
      category: 'Konsultasi',
      courseId: 'course-uiux-system',
      courseTitle: 'Desain Sistem & Pengalaman Pengguna (UI/UX)',
      hostId: 'starter-instructor-2',
      hostName: 'Nadia Kusuma, M.Ds',
      facilitatorName: 'Nadia Kusuma, M.Ds',
      meetUrl: 'https://meet.google.com/uiux-kons-03',
      scheduledAt: new Date(now + 2 * 24 * 60 * 60 * 1000).toISOString(),
      durationMinutes: 60,
      capacity: 60,
      isStarter: true,
    },
    {
      id: 'evt-biz-webinar',
      title: 'Webinar Analisis Kohort Pelanggan & Audit Arus Kas UMKM',
      description:
        'Sesi diskusi studi kasus membaca retensi pelanggan bulanan (MRR/Churn) serta menjaga siklus konversi kas sehat.',
      category: 'Webinar',
      courseId: 'course-business-data',
      courseTitle: 'Analisis Data Bisnis & Pengambilan Keputusan',
      hostId: 'starter-instructor-3',
      hostName: 'Hendra Wijaya, MBA',
      facilitatorName: 'Hendra Wijaya, MBA',
      meetUrl: 'https://meet.google.com/biz-data-404',
      scheduledAt: new Date(now + 4 * 24 * 60 * 60 * 1000).toISOString(),
      durationMinutes: 90,
      capacity: 300,
      isStarter: true,
    },
    {
      id: 'evt-sci-workshop',
      title: 'Workshop Metode Riset & Biostatistika Terapan (GLP)',
      description:
        'Pendampingan praktik desain eksperimen terkontrol, pemilihan uji ANOVA, serta standar pelaporan data riset.',
      category: 'Workshop',
      courseId: 'course-science-biotech',
      courseTitle: 'Bioteknologi Terapan & Metode Riset Ilmiah',
      hostId: 'starter-instructor-4',
      hostName: 'Prof. Sinta Dewi',
      facilitatorName: 'Prof. Sinta Dewi',
      meetUrl: 'https://meet.google.com/sci-lab-505',
      scheduledAt: new Date(now + 6 * 24 * 60 * 60 * 1000).toISOString(),
      durationMinutes: 90,
      capacity: 120,
      isStarter: true,
    },
  ];
}

export const STARTER_ASSIGNMENTS: Record<string, Assignment[]> = STARTER_MODULE_ASSIGNMENTS;

export function getInitialNewsArticles(): NewsArticle[] {
  const now = Date.now();
  return [
    {
      id: 'news-juara-p2mw-2026',
      title: 'Tim Tenant LIK ITG Raih Juara 1 Kompetisi Bisnis Digital Nasional',
      category: 'Prestasi & Juara',
      achievementLabel: 'Juara 1 Nasional',
      winnerNames: 'Tim AgroSmart ITG (Fauzan Adhitia & Tim)',
      summary:
        'Inovasi rantai pasok pangan lokal binaan Inkubator Bisnis LIK ITG × HIPMI PT ITG berhasil meraih Juara 1 Kategori Bisnis Digital.',
      contentHtml:
        '<h2>Prestasi Mahasiswa Wirausaha ITG</h2><p>Tim binaan Lembaga Inovasi dan Kewirausahaan (LIK) Institut Teknologi Garut bersama mentor HIPMI PT ITG resmi meraih <strong>Juara 1 Kompetisi Bisnis Digital Nasional 2026</strong>.</p><ul><li>Validasi lebih dari 45 mitra petani lokal di Kabupaten Garut</li><li>Peningkatan omzet 3x selama masa inkubasi 4 bulan</li><li>Siap melaju ke pendanaan hilirisasi tahap lanjut</li></ul>',
      pinned: true,
      authorId: 'starter-instructor-hipmi',
      authorName: 'Hendra Wijaya, MBA',
      publishedAtIso: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAtIso: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(),
      isStarter: true,
    },
    {
      id: 'news-info-inkubasi-2026',
      title: 'Info Pendaftaran Program Inkubasi Tenant & Akselerasi P2MW',
      category: 'Info & Pengumuman',
      achievementLabel: 'Info Resmi',
      summary:
        'Dibuka pendaftaran batch terbaru untuk mahasiswa ITG yang memiliki prototipe produk atau usaha rintisan siap dikembangkan.',
      contentHtml:
        '<h2>Jadwal &amp; Syarat Pendaftaran</h2><p>LIK ITG membuka pendaftaran <strong>Program Inkubasi Tenant Batch Baru</strong> dengan pendampingan intensif mentor praktisi HIPMI.</p><ol><li>Mahasiswa aktif Institut Teknologi Garut</li><li>Memiliki tim 2–5 orang dengan ide/usaha berjalan</li><li>Menyelesaikan kelas dasar di LIK Academy</li></ol>',
      pinned: false,
      authorId: 'starter-instructor-1',
      authorName: 'Dr. Raka Pratama, S.T., M.Kom',
      publishedAtIso: new Date(now - 4 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAtIso: new Date(now - 4 * 24 * 60 * 60 * 1000).toISOString(),
      isStarter: true,
    },
    {
      id: 'news-demo-day-hipmi',
      title: 'Demo Day Startup & Pitching Bersama Investor HIPMI PT ITG',
      category: 'Liputan Kegiatan',
      achievementLabel: 'Kegiatan',
      winnerNames: '12 Startup Tenant Terpilih LIK ITG',
      summary:
        'Dua belas tim tenant mempresentasikan model bisnis dan traksi pasar di hadapan juri praktisi serta jaringan pengusaha muda.',
      contentHtml:
        '<p>Sebanyak <strong>12 startup mahasiswa ITG</strong> menampilkan hasil pengembangan produk selama satu semester di hadapan panel juri BPC HIPMI Garut.</p><p>Tiga tim terbaik mendapatkan dukungan mentoring lanjutan serta akses jejaring kemitraan UMKM daerah.</p>',
      pinned: false,
      authorId: 'starter-instructor-hipmi',
      authorName: 'Hendra Wijaya, MBA',
      publishedAtIso: new Date(now - 6 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAtIso: new Date(now - 6 * 24 * 60 * 60 * 1000).toISOString(),
      isStarter: true,
    },
  ];
}
