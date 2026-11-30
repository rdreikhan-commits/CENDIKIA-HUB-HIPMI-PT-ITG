import {
  Course,
  EventItem,
  ExamSchedule,
  Material,
  Quiz,
  SubscriptionPlan,
} from '../types/lms';

const futureDaysIso = (days: number, hour = 23, minute = 59) => {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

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
    materialCount: 6,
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
    materialCount: 3,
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
    materialCount: 3,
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
    materialCount: 3,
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
    materialCount: 3,
    maxQuota: 30,
    isStarter: true,
  },
];

export const STARTER_MATERIALS: Record<string, Material[]> = {
  'course-bisnis-hipmi': [
    {
      id: 'mat-hipmi-1',
      courseId: 'course-bisnis-hipmi',
      instructorId: 'starter-instructor-hipmi',
      title: '01. [Nol] Pola Pikir Entrepreneur, Riset Masalah & Validasi Ide',
      summary:
        'Memulai bisnis dari nol tanpa bakar modal: memetakan masalah nyata pasar, wawancara calon pembeli, dan uji coba MVP.',
      contentMarkdown: `# 01. Memulai Bisnis dari Nol: Pola Pikir & Validasi Ide BY HIPMI

Banyak bisnis pemula gagal bukan karena produknya buruk, melainkan karena membangun sesuatu yang tidak benar-benar dibutuhkan pasar.

## 1. Pola Pikir Pengusaha Tangguh (Growth & Ownership Mindset)
- **Fokus pada Masalah, Bukan Sekadar Ide**: Bisnis berkelanjutan selalu berakar pada masalah bernilai ekonomi tinggi yang sering dialami pelanggan (*pain point*).
- **Bias Menuju Eksekusi Terukur**: Uji asumsi di pasar nyata secepat mungkin dengan modal seminimal mungkin.

## 2. Teknik Validasi Pasar (Problem-Solution Fit)
1. **Wawancara 20 Calon Pelanggan**: Ajukan pertanyaan tentang kebiasaan masa lalu mereka (*The Mom Test*), hindari pertanyaan hipotetis seperti *"Apakah Anda mau beli ini?"*.
2. **Minimum Viable Product (MVP)**: Rilis versi paling sederhana (pre-order, katalog WhatsApp, atau prototipe manual) untuk membuktikan kesediaan membayar (*willingness to pay*).
3. **Indikator Lanjut (Go / Pivot)**: Ide layak dilanjutkan apabila minimal 30% responden bersedia membayar uang muka atau mendaftar uji coba berbayar.

## Tugas Praktik Modul 1
Catat 3 masalah utama di industri target Anda, lakukan 5 wawancara singkat hari ini, dan rangkum bukti transaksi awal sebelum memproduksi stok besar.`,
      fileName: 'Modul-01-Validasi-Ide-BY-HIPMI.md',
      fileType: 'Markdown',
      fileSizeLabel: '48 KB',
      orderIndex: 1,
      durationMinutes: 25,
      deadlineAt: futureDaysIso(2),
    },
    {
      id: 'mat-hipmi-2',
      courseId: 'course-bisnis-hipmi',
      instructorId: 'starter-instructor-hipmi',
      title: '02. [Pemula] Business Model Canvas, HPP & Unit Economics',
      summary:
        'Merancang 9 blok Business Model Canvas, menghitung HPP, margin kotor, Break-Even Point (BEP), dan strategi harga.',
      contentMarkdown: `# 02. Business Model Canvas & Unit Economics BY HIPMI

Setelah ide tervalidasi, tahap berikutnya adalah memastikan setiap unit produk atau jasa yang terjual benar-benar menghasilkan laba sehat.

## 1. Sembilan Blok Business Model Canvas (BMC)
- **Customer Segments & Value Propositions**: Siapa target utama dan keunggulan unik apa yang Anda tawarkan dibanding kompetitor.
- **Channels & Customer Relationships**: Jalur distribusi (langsung, reseller, marketplace, B2B) serta strategi menjaga loyalitas.
- **Revenue Streams & Cost Structure**: Sumber pemasukan berulang vs sekali beli serta struktur biaya tetap dan variabel.

## 2. Hitungan Wajib Unit Economics
- **HPP (Harga Pokok Penjualan / COGS)**: Bahan baku + kemasan + biaya produksi langsung per unit.
- **Margin Kontribusi**: Harga Jual − Biaya Variabel per unit.
- **Break-Even Point (BEP Unit)**: \`Biaya Tetap Bulanan ÷ Margin Kontribusi per Unit\`.
- **Rasio LTV : CAC**: Nilai seumur hidup pelanggan (*Lifetime Value*) minimal **3× lipat** lebih besar dari biaya akuisisi pelanggan (*Customer Acquisition Cost*).

## Latihan Lembar Kerja
Unduh lembar kerja CSV di modul ini dan masukkan angka biaya bahan baku, biaya sewa/operasional tetap, dan target margin minimal 35% untuk produk perdana Anda.`,
      fileName: 'Worksheet-02-BMC-HPP-BY-HIPMI.csv',
      fileType: 'Worksheet',
      fileSizeLabel: '28 KB',
      orderIndex: 2,
      durationMinutes: 30,
      deadlineAt: futureDaysIso(5),
    },
    {
      id: 'mat-hipmi-3',
      courseId: 'course-bisnis-hipmi',
      instructorId: 'starter-instructor-hipmi',
      title: '03. [Fondasi] Legalitas Usaha (NIB, PT/CV, HAKI) & Pajak',
      summary:
        'Panduan mendirikan badan usaha resmi melalui OSS-RBA, melindungi merek dagang DJKI, serta disiplin pembukuan & pajak.',
      contentMarkdown: `# 03. Legalitas Usaha, Perlindungan Merek & Tata Kelola Keuangan BY HIPMI

Bisnis yang siap naik kelas ke proyek korporasi, pengadaan pemerintah, dan pendanaan perbankan wajib memiliki legalitas yang rapi sejak dini.

## 1. Perizinan & Pemilihan Badan Usaha
- **NIB (Nomor Induk Berusaha)**: Diterbitkan gratis secara daring melalui portal OSS-RBA sebagai identitas usaha resmi dengan kode KBLI yang sesuai.
- **PT Perorangan vs CV vs PT Umum**:
  - *PT Perorangan*: Praktis untuk pendiri tunggal skala UMKM dengan pemisahan harta pribadi.
  - *CV (Persekutuan Komanditer)*: Cocok untuk usaha kemitraan keluarga/lokal dengan modal awal fleksibel.
  - *PT (Perseroan Terbatas)*: Standar utama bila membidik tender besar, investor modal ventura, atau pembagian saham.

## 2. Hak Kekayaan Intelektual (HAKI)
Segera daftarkan **Merek Dagang (kelas barang/jasa)** di DJKI sebelum melakukan ekspansi pemasaran besar-besaran agar nama usaha tidak diklaim pihak lain.

## 3. Disiplin Keuangan & Pajak Dasar
- Pisahkan **100% rekening pribadi dan rekening operasional bisnis**; pemilik mengambil gaji tetap (*owner salary*), bukan menarik kas usaha sesuka hati.
- Pahami kewajiban pajak UMKM (PPh Final PP 55/2022 sebesar 0,5% dari omzet bagi yang memenuhi syarat) serta pencatatan faktur rapi menuju Pengusaha Kena Pajak (PKP).`,
      fileName: 'Modul-03-Legalitas-Usaha-BY-HIPMI.pdf',
      fileType: 'PDF',
      fileSizeLabel: '1.4 MB',
      orderIndex: 3,
      durationMinutes: 30,
      deadlineAt: futureDaysIso(8),
    },
    {
      id: 'mat-hipmi-4',
      courseId: 'course-bisnis-hipmi',
      instructorId: 'starter-instructor-hipmi',
      title: '04. [Pertumbuhan] Pemasaran Omnichannel, B2B Sales & Networking',
      summary:
        'Membangun mesin penjualan digital dan kemitraan B2B melalui strategi corong konversi dan ekosistem pengusaha.',
      contentMarkdown: `# 04. Strategi Pertumbuhan: Omnichannel Marketing & Penjualan B2B BY HIPMI

Memiliki produk bagus tidak otomatis mendatangkan omzet konsisten tanpa sistem akuisisi dan konversi penjualan yang terukur.

## 1. Arsitektur Corong Penjualan (Full-Funnel Growth)
- **TOFU (Top of Funnel — Kesadaran)**: Konten edukasi pendek, SEO lokal, kolaborasi komunitas, dan iklan tertarget untuk menjangkau prospek baru.
- **MOFU (Middle of Funnel — Pertimbangan)**: Studi kasus pelanggan, demonstrasi produk, webinar, atau sampel B2B yang membangun kredibilitas.
- **BOFU (Bottom of Funnel — Konversi & Retensi)**: Penawaran terbatas, garansi layanan, CRM WhatsApp/Email terstruktur, serta program rujukan (*referral*).

## 2. Menembus Pasar B2B & Kelembagaan
1. Susun **Company Profile 5 Halaman** yang menonjolkan kapasitas produksi, legalitas lengkap, dan portofolio klien.
2. Manfaatkan jejaring organisasi pengusaha seperti **HIPMI** di tingkat daerah maupun nasional untuk membuka akses kemitraan rantai pasok (*business matching*), vendor korporasi, dan kolaborasi antar-anggota.
3. Pantau KPI mingguan tim sales: jumlah prospek masuk, tingkat konversi penawaran (*closing rate*), dan nilai rata-rata transaksi.`,
      fileName: 'Slide-04-Growth-Marketing-BY-HIPMI.md',
      fileType: 'Slide',
      fileSizeLabel: '72 KB',
      orderIndex: 4,
      durationMinutes: 35,
      deadlineAt: futureDaysIso(11),
    },
    {
      id: 'mat-hipmi-5',
      courseId: 'course-bisnis-hipmi',
      instructorId: 'starter-instructor-hipmi',
      title: '05. [Mahir] Manajemen SDM, Penyusunan SOP & Audit Arus Kas',
      summary:
        'Transformasi dari pekerja di bisnis sendiri menjadi pemilik sistem melalui delegasi KPI/OKR, SOP, dan kontrol kas.',
      contentMarkdown: `# 05. Skala Mahir: Sistemasi Operasional, SDM & Arus Kas BY HIPMI

Tahap krusial antara usaha kecil dan perusahaan mapan adalah saat bisnis tetap berjalan rapi meskipun pendiri tidak hadir di lokasi setiap hari.

## 1. Dari Self-Employed Menjadi Business Owner
- **Dokumentasi SOP (Standard Operating Procedure)**: Setiap alur berulang (penerimaan barang, kontrol kualitas, layanan komplain, penutupan kas harian) wajib memiliki langkah tertulis beserta penanggung jawabnya.
- **Rekrutmen & KPI Tim**: Rekrut berdasarkan nilai budaya kerja dan kompetensi terukur; tetapkan maksimal 3–5 KPI inti per posisi agar evaluasi objektif.

## 2. Menguasai Tiga Laporan Keuangan & Arus Kas (Cash Flow Is King)
- **Laba Rugi (Income Statement)**: Menunjukkan profitabilitas di atas kertas.
- **Neraca (Balance Sheet)**: Memotret aset, kewajiban utang, dan ekuitas.
- **Arus Kas (Cash Flow Statement)**: Banyak perusahaan yang secara pembukuan *untung* tetapi bangkrut karena piutang macet dan kehabisan uang tunai untuk membayar pemasok. Kelola siklus konversi kas (*Cash Conversion Cycle*) dengan termin piutang ketat dan manajemen stok *just-in-time*.`,
      fileName: 'Modul-05-SOP-Organisasi-BY-HIPMI.pdf',
      fileType: 'PDF',
      fileSizeLabel: '1.6 MB',
      orderIndex: 5,
      durationMinutes: 35,
      deadlineAt: futureDaysIso(14),
    },
    {
      id: 'mat-hipmi-6',
      courseId: 'course-bisnis-hipmi',
      instructorId: 'starter-instructor-hipmi',
      title: '06. [Expert] Pendanaan Investor, Pitch Deck, Ekspansi & Ekspor',
      summary:
        'Strategi skala expert: menyusun pitch deck 12 slide, memilih sumber modal cerdas, replikasi cabang/waralaba, hingga ekspor.',
      contentMarkdown: `# 06. Level Expert: Pendanaan Strategis, Ekspansi Nasional & Ekspor BY HIPMI

Pada level expert, fokus pemimpin bisnis bergeser dari operasional harian menuju alokasi modal, ekspansi wilayah, tata kelola perusahaan (*Good Corporate Governance*), dan penciptaan nilai jangka panjang.

## 1. Memilih Sumber Permodalan yang Tepat
- **Bootstrapping & Reinvestasi Laba**: Mempertahankan 100% kepemilikan saham; ideal saat margin sehat dan pertumbuhan organik terkendali.
- **Pembiayaan Perbankan (KUR / Kredit Modal Kerja / Invoice Financing)**: Cocok untuk membiayai perputaran PO dan aset produktif tanpa melepas saham.
- **Angel Investor & Venture Capital / Private Equity**: Dipilih apabila bisnis membutuhkan percepatan skala masif (*hyper-growth*) dan jaringan strategis, disertai kesiapan uji tuntas (*due diligence*) serta pembagian porsi ekuitas yang sehat.

## 2. Struktur Pitch Deck Standar Investor (12 Slide)
1. Problem & Urgency — 2. Solution & Product — 3. Market Size (TAM/SAM/SOM) — 4. Traction & Revenue Growth — 5. Business Model & Unit Economics — 6. Go-to-Market Strategy — 7. Competitive Landscape — 8. Team & Track Record — 9. Financial Projection 3–5 Tahun — 10. Use of Funds & Valuation Ask.

## 3. Ekspansi Multi-Cabang, Kemitraan & Pasar Ekspor
- Standarisasi rantai pasok pusat (*central kitchen / warehouse*) dan sistem ERP sebelum membuka cabang atau waralaba (*franchise*).
- Untuk menembus pasar **Ekspor**, lengkapi sertifikasi mutu internasional (ISO, HACCP/Halal, COA), pahami kode HS, syarat pembayaran L/C, dan manfaatkan atase perdagangan serta misi dagang jaringan HIPMI.`,
      fileName: 'Template-06-PitchDeck-Valuasi-BY-HIPMI.csv',
      fileType: 'Worksheet',
      fileSizeLabel: '36 KB',
      orderIndex: 6,
      durationMinutes: 40,
      deadlineAt: futureDaysIso(18),
    },
  ],
  'course-web-modern': [
    {
      id: 'mat-web-1',
      courseId: 'course-web-modern',
      instructorId: 'starter-instructor-1',
      title: '01. Prinsip Dasar Arsitektur Klien-Server & REST',
      summary: 'Memahami siklus permintaan HTTP, statelessness, serta perancangan kontrak endpoint yang konsisten.',
      contentMarkdown: `# Prinsip Dasar Arsitektur Klien-Server & REST\n\nArsitektur web modern bertumpu pada pemisahan tanggung jawab antara antarmuka klien dan layanan backend.\n\n## Poin Kunci Pembelajaran\n1. **Statelessness**: Setiap permintaan HTTP membawa konteks autentikasi (seperti Bearer Token atau X-API-Key) sehingga server tidak perlu menyimpan sesi memori lokal.\n2. **Idempotensi**: Operasi GET, PUT, dan DELETE harus dapat diulang tanpa menimbulkan efek samping ganda.\n3. **Kode Status Semantik**: Gunakan 200/201 untuk keberhasilan, 400 untuk validasi masukan, 401/403 untuk otorisasi, dan 500 hanya untuk galat tak terduga.\n\n## Studi Kasus Ringkas\nSaat merancang integrasi antar-LMS, gunakan endpoint berversi seperti \`/api/v1/courses\` agar perubahan skema di masa depan tidak merusak klien lama.`,
      fileName: 'Modul-01-Arsitektur-REST.md',
      fileType: 'Markdown',
      fileSizeLabel: '42 KB',
      orderIndex: 1,
      durationMinutes: 25,
      deadlineAt: futureDaysIso(3),
    },
    {
      id: 'mat-web-2',
      courseId: 'course-web-modern',
      instructorId: 'starter-instructor-1',
      title: '02. Strategi Caching & Optimasi Latensi',
      summary: 'Penerapan Cache-Control, CDN edge caching, dan pola cache-aside pada basis data.',
      contentMarkdown: `# Strategi Caching & Optimasi Latensi\n\nMengurangi latensi tidak selalu berarti menambah ukuran server, melainkan menghindari komputasi berulang.\n\n## Lapisan Caching\n- **Browser & Service Worker (PWA)**: Menyimpan aset statis dan respons yang jarang berubah agar tetap dapat diakses saat koneksi lemah.\n- **Cache-Aside**: Aplikasi memeriksa memori cepat terlebih dahulu sebelum melakukan kueri ke basis data utama.\n\n## Praktik Terbaik\nSelalu tetapkan masa kedaluwarsa (TTL) yang jelas serta strategi invalidasi saat instruktur memperbarui konten modul.`,
      fileName: 'Modul-02-Strategi-Caching.pdf',
      fileType: 'PDF',
      fileSizeLabel: '1.2 MB',
      orderIndex: 2,
      durationMinutes: 30,
      deadlineAt: futureDaysIso(6),
    },
    {
      id: 'mat-web-3',
      courseId: 'course-web-modern',
      instructorId: 'starter-instructor-1',
      title: '03. Lembar Kerja Audit Keamanan API & OAuth',
      summary: 'Daftar periksa validasi payload, pembatasan laju permintaan, dan manajemen kredensial.',
      contentMarkdown: `# Lembar Kerja Audit Keamanan API & OAuth\n\nGunakan daftar periksa berikut sebelum menerbitkan endpoint integrasi ke produksi:\n\n1. Apakah seluruh kunci API disimpan terpisah dan memiliki cakupan akses minimum (least privilege)?\n2. Apakah panjang masukan string dan ukuran array dibatasi untuk mencegah penyalahgunaan sumber daya?\n3. Apakah aturan otorisasi diverifikasi di sisi server dan basis data, bukan hanya disembunyikan di antarmuka?`,
      fileName: 'Lembar-Kerja-Audit-API.csv',
      fileType: 'Worksheet',
      fileSizeLabel: '18 KB',
      orderIndex: 3,
      durationMinutes: 20,
      deadlineAt: futureDaysIso(10),
    },
  ],
  'course-uiux-system': [
    {
      id: 'mat-uiux-1',
      courseId: 'course-uiux-system',
      instructorId: 'starter-instructor-2',
      title: '01. Hierarki Tipografi & Ritme Spasial',
      summary: 'Menentukan skala ukuran huruf, tinggi baris baca, serta jarak antar elemen yang seimbang.',
      contentMarkdown: `# Hierarki Tipografi & Ritme Spasial\n\nTipografi yang baik memandu mata pembaca tanpa perlu banyak kotak atau garis hiasan.\n\n## Aturan Praktis\n- **Skala Tampilan**: Judul utama 28px–40px dengan lebar baris maksimal 65 karakter.\n- **Teks Isi**: 15px–16px dengan \`line-height\` 1.5 hingga 1.65 untuk kenyamanan membaca modul belajar.\n- **Angka Tabular**: Gunakan \`tabular-nums\` pada tabel skor dan penghitung waktu agar kolom angka sejajar.`,
      fileName: 'Modul-01-Tipografi-Spasial.pdf',
      fileType: 'PDF',
      fileSizeLabel: '980 KB',
      orderIndex: 1,
      durationMinutes: 20,
      deadlineAt: futureDaysIso(3),
    },
    {
      id: 'mat-uiux-2',
      courseId: 'course-uiux-system',
      instructorId: 'starter-instructor-2',
      title: '02. Disiplin Warna 60-30-10 & Kontras WCAG AA',
      summary: 'Merancang palet warna netral yang tenang dan aksen fokus yang terukur.',
      contentMarkdown: `# Disiplin Warna 60-30-10 & Kontras WCAG AA\n\nAntarmuka pembelajaran membutuhkan ketenangan visual agar siswa dapat berkonsentrasi.\n\n## Pembagian Warna\n- **60% Kanvas Netral**: Putih atau abu-abu terang lembut.\n- **30% Permukaan Struktural**: Garis pemisah tipis dan latar belakang panel.\n- **10% Warna Aksen**: Digunakan hemat khusus pada tombol aksi utama dan indikator progres.\n\n## Aksesibilitas\nJangan pernah menyampaikan status berhasil atau gagal melalui warna semata; selalu sertakan teks label atau ikon yang jelas.`,
      fileName: 'Slide-02-Palet-WCAG.md',
      fileType: 'Slide',
      fileSizeLabel: '64 KB',
      orderIndex: 2,
      durationMinutes: 25,
      deadlineAt: futureDaysIso(7),
    },
    {
      id: 'mat-uiux-3',
      courseId: 'course-uiux-system',
      instructorId: 'starter-instructor-2',
      title: '03. Template Wireframe Alur Belajar Siswa',
      summary: 'Panduan membuat sketsa alur pendaftaran hingga evaluasi kuis tanpa friksi.',
      contentMarkdown: `# Template Wireframe Alur Belajar Siswa\n\nSetiap layar dalam sistem belajar harus memiliki satu jangkar fokus utama.\n\n1. Katalog menyajikan pratinjau jelas tanpa membanjiri pengguna dengan lencana berlebihan.\n2. Ruang baca memisahkan navigasi bab di kiri dan isi modul bersih di tengah.\n3. Layar kuis menampilkan sisa waktu dan progres soal secara ringkas.`,
      fileName: 'Worksheet-Wireframe-LMS.csv',
      fileType: 'Worksheet',
      fileSizeLabel: '24 KB',
      orderIndex: 3,
      durationMinutes: 30,
      deadlineAt: futureDaysIso(11),
    },
  ],
  'course-business-data': [
    {
      id: 'mat-biz-1',
      courseId: 'course-business-data',
      instructorId: 'starter-instructor-3',
      title: '01. Merumuskan KPI & Metrik Corong Konversi',
      summary: 'Membedakan metrik semu (vanity metrics) dari indikator kinerja yang dapat ditindaklanjuti.',
      contentMarkdown: `# Merumuskan KPI & Metrik Corong Konversi\n\nAngka yang besar tidak selalu berarti bisnis sehat. Fokuslah pada rasio perpindahan antar tahap.\n\n## Contoh Corong Pembelajaran\n1. Pengguna Mendaftar → 2. Mengunduh Materi → 3. Menyelesaikan Kuis → 4. Lulus Evaluasi.\nJika penurunan terbesar terjadi antara tahap 2 dan 3, artinya materi terlalu sulit atau kurang relevan dengan soal kuis.`,
      fileName: 'Modul-01-KPI-Corong.pdf',
      fileType: 'PDF',
      fileSizeLabel: '1.1 MB',
      orderIndex: 1,
      durationMinutes: 25,
      deadlineAt: futureDaysIso(4),
    },
    {
      id: 'mat-biz-2',
      courseId: 'course-business-data',
      instructorId: 'starter-instructor-3',
      title: '02. Analisis Kohort & Retensi Pelanggan',
      summary: 'Mengelompokkan pengguna berdasarkan periode masuk untuk membaca tren keberlanjutan.',
      contentMarkdown: `# Analisis Kohort & Retensi Pelanggan\n\nAnalisis kohort membantu manajemen memahami apakah pembaruan produk benar-benar meningkatkan retensi bulan ke-2 dan ke-3.\n\n## Langkah Analisis\n- Kelompokkan peserta berdasarkan bulan pendaftaran.\n- Hitung persentase peserta yang masih aktif di minggu ke-4.\n- Bandingkan performa kohort sebelum dan sesudah perbaikan materi.`,
      fileName: 'Modul-02-Analisis-Kohort.md',
      fileType: 'Markdown',
      fileSizeLabel: '35 KB',
      orderIndex: 2,
      durationMinutes: 30,
      deadlineAt: futureDaysIso(8),
    },
    {
      id: 'mat-biz-3',
      courseId: 'course-business-data',
      instructorId: 'starter-instructor-3',
      title: '03. Lembar Hitung Proyeksi Pendapatan Langganan',
      summary: 'Simulasi MRR, tingkat churn bulanan, dan nilai seumur hidup pelanggan (LTV).',
      contentMarkdown: `# Proyeksi Pendapatan Langganan (MRR & Churn)\n\nModel langganan bulanan bergantung pada keseimbangan biaya akuisisi dan tingkat retensi.\n\nRumus dasar: LTV = (Rata-rata Pendapatan Bulanan × Margin Kotor) / Tingkat Churn Bulanan.`,
      fileName: 'Template-Proyeksi-MRR.csv',
      fileType: 'Worksheet',
      fileSizeLabel: '16 KB',
      orderIndex: 3,
      durationMinutes: 25,
      deadlineAt: futureDaysIso(12),
    },
  ],
  'course-science-biotech': [
    {
      id: 'mat-sci-1',
      courseId: 'course-science-biotech',
      instructorId: 'starter-instructor-4',
      title: '01. Desain Eksperimen Terkontrol & Replikabilitas',
      summary: 'Menentukan kelompok kontrol, variabel bebas, serta pengendalian bias dalam riset laboratorium.',
      contentMarkdown: `# Desain Eksperimen Terkontrol & Replikabilitas\n\nValiditas temuan ilmiah bergantung pada kemampuan eksperimen tersebut untuk diulang oleh peneliti lain.\n\n## Komponen Wajib\n- **Kontrol Negatif & Positif**: Memastikan instrumen bekerja sesuai batas kalibrasi.\n- **Pengacakan & Replikasi**: Minimal tiga pengulangan biologis independen untuk analisis statistik yang sahih.`,
      fileName: 'Modul-01-Desain-Eksperimen.pdf',
      fileType: 'PDF',
      fileSizeLabel: '1.5 MB',
      orderIndex: 1,
      durationMinutes: 35,
      deadlineAt: futureDaysIso(4),
    },
    {
      id: 'mat-sci-2',
      courseId: 'course-science-biotech',
      instructorId: 'starter-instructor-4',
      title: '02. Uji Signifikansi Statistik & Visualisasi Data Lab',
      summary: 'Memilih antara uji-t, ANOVA, atau uji non-parametrik serta menyusun grafik kesalahan standar.',
      contentMarkdown: `# Uji Signifikansi Statistik & Visualisasi Data Lab\n\nSebelum memilih uji hipotesis, periksa distribusi normalitas dan homogenitas varians data.\n\n- Gunakan **Uji-t Independen** untuk membandingkan dua kelompok berdistribusi normal.\n- Gunakan **ANOVA satu arah** untuk tiga kelompok atau lebih.\n- Selalu tampilkan *error bar* (SD atau SEM) beserta jumlah sampel \`n\` pada grafik publikasi.`,
      fileName: 'Modul-02-Statistik-Riset.md',
      fileType: 'Markdown',
      fileSizeLabel: '48 KB',
      orderIndex: 2,
      durationMinutes: 30,
      deadlineAt: futureDaysIso(9),
    },
    {
      id: 'mat-sci-3',
      courseId: 'course-science-biotech',
      instructorId: 'starter-instructor-4',
      title: '03. Protokol Dokumentasi Lab & Log Sampel',
      summary: 'Format pencatatan reagen, suhu inkubasi, dan audit data mentah standar GLP.',
      contentMarkdown: `# Protokol Dokumentasi Lab & Log Sampel\n\nSetiap pengukuran wajib dicatat secara kronologis dengan ID sampel unik, tanggal, nomor lot reagen, dan kondisi lingkungan laboratorium.`,
      fileName: 'Log-Sampel-GLP.csv',
      fileType: 'Worksheet',
      fileSizeLabel: '22 KB',
      orderIndex: 3,
      durationMinutes: 20,
      deadlineAt: futureDaysIso(14),
    },
  ],
};

export const STARTER_QUIZZES: Record<string, Quiz> = {
  'course-bisnis-hipmi': {
    id: 'quiz-bisnis-hipmi',
    courseId: 'course-bisnis-hipmi',
    instructorId: 'starter-instructor-hipmi',
    title: 'Ujian Kompetensi Bisnis Nol–Expert BY HIPMI',
    description:
      'Evaluasi menyeluruh dari tahap validasi ide, unit economics, legalitas usaha, pemasaran B2B, SOP operasional, hingga strategi pendanaan dan ekspansi.',
    durationMinutes: 15,
    passingScore: 75,
    questions: [
      {
        id: 'q-hipmi-1',
        prompt:
          'Saat memulai bisnis dari nol dengan modal terbatas, langkah apa yang paling tepat dilakukan sebelum memproduksi stok massal?',
        options: [
          'Langsung menyewa kantor pusat mewah agar terlihat kredibel',
          'Melakukan wawancara masalah pelanggan dan menguji MVP/pre-order untuk membuktikan kesediaan membayar',
          'Menghabiskan seluruh modal awal untuk memasang baliho di pusat kota',
          'Menunggu hingga semua kompetitor menutup usahanya',
        ],
        correctIndex: 1,
        explanation:
          'Validasi masalah pasar dan MVP berbiaya rendah membuktikan adanya permintaan nyata sebelum modal terkunci pada inventaris besar.',
      },
      {
        id: 'q-hipmi-2',
        prompt:
          'Dalam analisis unit economics, mengapa rasio LTV (Lifetime Value) idealnya minimal 3× lipat dibanding CAC (Customer Acquisition Cost)?',
        options: [
          'Agar seluruh biaya produksi bisa dihilangkan sepenuhnya',
          'Agar pendapatan bersih dari setiap pelanggan mampu menutup biaya pemasaran sekaligus menyisakan margin laba operasional',
          'Agar bisnis tidak perlu memiliki NIB maupun laporan arus kas',
          'Agar harga jual selalu lebih rendah daripada HPP',
        ],
        correctIndex: 1,
        explanation:
          'Rasio LTV:CAC minimal 3:1 menandakan akuisisi pelanggan efisien dan bisnis memiliki ruang sehat untuk menutupi biaya tetap serta ekspansi.',
      },
      {
        id: 'q-hipmi-3',
        prompt:
          'Praktik tata kelola keuangan dasar apa yang wajib diterapkan pemilik bisnis pemula sejak hari pertama agar usaha siap naik kelas?',
        options: [
          'Menggabungkan rekening tabungan pribadi dengan kas transaksi toko agar praktis',
          'Memisahkan 100% rekening bisnis dengan pribadi, menetapkan gaji pemilik tetap, dan mendaftarkan NIB serta merek usaha',
          'Menunda pencatatan transaksi hingga akhir tahun kalender',
          'Menggunakan dana pinjaman jangka pendek untuk pengeluaran pribadi pemilik',
        ],
        correctIndex: 1,
        explanation:
          'Pemisahan rekening, gaji pemilik yang terukur, serta legalitas NIB/HAKI mencegah kebocoran kas dan menjadi syarat utama akses pembiayaan.',
      },
      {
        id: 'q-hipmi-4',
        prompt:
          'Mengapa perusahaan yang tercatat "untung besar" di laporan Laba Rugi tetap berisiko mengalami kebangkrutan mendadak?',
        options: [
          'Karena jumlah karyawan terlalu sedikit',
          'Karena arus kas (cash flow) negatif akibat piutang pelanggan menumpuk dan tertahan di stok barang sehingga gagal membayar kewajiban jatuh tempo',
          'Karena perusahaan memiliki terlalu banyak SOP tertulis',
          'Karena pelanggan membayar terlalu cepat di muka',
        ],
        correctIndex: 1,
        explanation:
          'Profit akuntansi tidak sama dengan uang tunai di bank; kelalaian mengelola siklus konversi kas dan piutang dapat melumpuhkan operasional.',
      },
      {
        id: 'q-hipmi-5',
        prompt:
          'Apa syarat utama agar pemilik usaha dapat bertransisi dari self-employed (sibuk mengerjakan teknis harian) menjadi business owner di skala mahir?',
        options: [
          'Menghapus seluruh sistem pelaporan agar tim bekerja bebas tanpa target',
          'Mendokumentasikan SOP terstandar, membangun tim dengan KPI jelas, dan menerapkan kontrol mutu serta audit kas berkala',
          'Mengurangi kualitas produk agar biaya operasional turun drastis',
          'Menolak semua permintaan kerja sama B2B dan kemitraan',
        ],
        correctIndex: 1,
        explanation:
          'SOP terstandar dan delegasi berbasis KPI memungkinkan operasional berjalan konsisten tanpa ketergantungan penuh pada kehadiran pemilik.',
      },
      {
        id: 'q-hipmi-6',
        prompt:
          'Jika sebuah perusahaan sudah stabil dengan margin sehat namun membutuhkan modal khusus untuk membiayai PO korporasi tanpa kehilangan kepemilikan saham, opsi mana yang paling tepat?',
        options: [
          'Melepas 60% saham mayoritas ke investor baru di tahap awal',
          'Memanfaatkan pembiayaan kredit modal kerja / invoice financing perbankan atau reinvestasi laba (bootstrapping)',
          'Menghentikan seluruh layanan pelanggan selama 6 bulan',
          'Menjual seluruh hak merek dagang kepada kompetitor',
        ],
        correctIndex: 1,
        explanation:
          'Kredit modal kerja/invoice financing maupun reinvestasi laba mendukung perputaran kontrak kerja nyata tanpa mendilusi kepemilikan saham pendiri.',
      },
    ],
  },
  'course-web-modern': {
    id: 'quiz-web-modern',
    courseId: 'course-web-modern',
    instructorId: 'starter-instructor-1',
    title: 'Evaluasi Arsitektur Web & Integrasi API',
    description: 'Uji pemahaman mengenai prinsip REST, strategi caching, dan keamanan integrasi API.',
    durationMinutes: 10,
    passingScore: 70,
    questions: [
      {
        id: 'q-web-1',
        prompt: 'Mengapa prinsip statelessness penting dalam merancang REST API untuk integrasi lintas sistem?',
        options: [
          'Agar setiap server tidak perlu menyimpan sesi lokal dan dapat diskalakan secara horizontal',
          'Agar semua endpoint tidak memerlukan autentikasi sama sekali',
          'Agar ukuran payload JSON selalu lebih kecil dari 1 KB',
          'Agar browser tidak dapat melakukan caching pada aset statis',
        ],
        correctIndex: 0,
        explanation: 'Statelessness memastikan setiap permintaan membawa konteks lengkapnya sendiri sehingga penyeimbang beban (load balancer) dapat mengarahkan trafik ke server mana pun.',
      },
      {
        id: 'q-web-2',
        prompt: 'Kode status HTTP mana yang paling tepat dikembalikan ketika header X-API-Key tidak disertakan pada permintaan?',
        options: ['200 OK', '401 Unauthorized', '404 Not Found', '503 Service Unavailable'],
        correctIndex: 1,
        explanation: 'Kode status 401 Unauthorized menandakan klien belum menyertakan kredensial autentikasi yang valid.',
      },
      {
        id: 'q-web-3',
        prompt: 'Dalam pola Cache-Aside, apa yang dilakukan aplikasi ketika data tidak ditemukan di cache (cache miss)?',
        options: [
          'Langsung mengembalikan error ke pengguna',
          'Membaca data dari basis data utama lalu menyimpannya ke cache sebelum dikembalikan',
          'Menghapus seluruh cache yang masih aktif',
          'Mengubah metode HTTP dari GET menjadi POST',
        ],
        correctIndex: 1,
        explanation: 'Pada pola Cache-Aside, saat terjadi cache miss, aplikasi mengambil data dari sumber utama dan mengisi cache untuk permintaan berikutnya.',
      },
      {
        id: 'q-web-4',
        prompt: 'Manakah praktik keamanan yang paling tepat saat membuat kunci API untuk sinkronisasi LMS eksternal?',
        options: [
          'Memberikan akses penuh admin secara bawaan kepada semua kunci',
          'Menerapkan prinsip hak akses minimum (read vs read_write) dan membatasi ukuran payload',
          'Menaruh kunci rahasia di dalam URL query string secara permanen',
          'Menonaktifkan validasi skema pada sisi server',
        ],
        correctIndex: 1,
        explanation: 'Pemisahan cakupan izin (least privilege) dan validasi ukuran payload mencegah penyalahgunaan maupun serangan kelelahan sumber daya.',
      },
    ],
  },
  'course-uiux-system': {
    id: 'quiz-uiux-system',
    courseId: 'course-uiux-system',
    instructorId: 'starter-instructor-2',
    title: 'Kuis Desain Sistem & Aksesibilitas',
    description: 'Evaluasi penguasaan aturan warna 60-30-10, tipografi baca, dan standar kontras.',
    durationMinutes: 10,
    passingScore: 70,
    questions: [
      {
        id: 'q-uiux-1',
        prompt: 'Dalam komposisi warna 60-30-10, peran porsi 10% warna aksen adalah untuk...',
        options: [
          'Menutupi seluruh latar belakang halaman utama',
          'Menonjolkan tombol aksi utama dan indikator progres penting',
          'Mewarnai seluruh teks paragraf agar terlihat cerah',
          'Membuat garis tepi ganda di setiap kartu informasi',
        ],
        correctIndex: 1,
        explanation: 'Menghemat warna aksen hingga 10% membuat tombol tindakan utama dan status aktif langsung menarik perhatian pengguna.',
      },
      {
        id: 'q-uiux-2',
        prompt: 'Mengapa status gagal atau berhasil tidak boleh disampaikan lewat warna merah/hijau saja?',
        options: [
          'Karena pengguna dengan buta warna membutuhkan teks label atau ikon eksplisit',
          'Karena CSS tidak mendukung lebih dari dua warna',
          'Karena warna hijau hanya boleh digunakan pada logo',
          'Karena browser seluler menghapus warna teks saat mode hemat daya',
        ],
        correctIndex: 0,
        explanation: 'Sesuai standar aksesibilitas WCAG, status kritis wajib dipasangkan dengan teks atau ikon agar tetap dapat dipahami oleh semua pengguna.',
      },
      {
        id: 'q-uiux-3',
        prompt: 'Manakah pengaturan yang membuat angka skor dan penghitung waktu tetap rapi sejajar secara vertikal?',
        options: ['text-transform: uppercase', 'font-variant-numeric: tabular-nums', 'letter-spacing: 0.25em', 'font-style: italic'],
        correctIndex: 1,
        explanation: 'Tabular numerals memastikan setiap digit memiliki lebar konstan sehingga kolom angka dan timer tidak bergeser.',
      },
      {
        id: 'q-uiux-4',
        prompt: 'Berapa rasio kontras minimum teks isi normal menurut standar aksesibilitas WCAG AA?',
        options: ['1.5 : 1', '2.5 : 1', '4.5 : 1', '12 : 1'],
        correctIndex: 2,
        explanation: 'WCAG Level AA mensyaratkan rasio kontras minimal 4.5:1 untuk teks ukuran normal agar terbaca nyaman.',
      },
    ],
  },
  'course-business-data': {
    id: 'quiz-business-data',
    courseId: 'course-business-data',
    instructorId: 'starter-instructor-3',
    title: 'Uji Pemahaman Metrik Bisnis & Kohort',
    description: 'Evaluasi kemampuan membaca corong konversi, retensi kohort, dan model langganan.',
    durationMinutes: 10,
    passingScore: 70,
    questions: [
      {
        id: 'q-biz-1',
        prompt: 'Jika 80% siswa mengunduh materi namun hanya 25% yang lulus kuis, tindakan evaluasi apa yang paling tepat?',
        options: [
          'Menaikkan biaya langganan bulanan',
          'Mengevaluasi kesesuaian tingkat kesulitan kuis dengan kedalaman materi ajar',
          'Menghapus seluruh forum diskusi',
          'Menambah jumlah iklan di halaman depan',
        ],
        correctIndex: 1,
        explanation: 'Penurunan tajam antara pengunduhan materi dan kelulusan kuis menandakan adanya kesenjangan antara materi belajar dan soal evaluasi.',
      },
      {
        id: 'q-biz-2',
        prompt: 'Apa kegunaan utama analisis kohort pada platform pembelajaran berlangganan?',
        options: [
          'Mengukur retensi kelompok pengguna berdasarkan periode waktu bergabung',
          'Menghitung jumlah halaman PDF yang diunggah',
          'Mengubah warna tema aplikasi setiap minggu',
          'Mengganti nama instruktur secara otomatis',
        ],
        correctIndex: 0,
        explanation: 'Analisis kohort melacak perilaku kelompok pengguna yang masuk pada periode sama untuk menilai retensi jangka panjang.',
      },
      {
        id: 'q-biz-3',
        prompt: 'Apa kepanjangan dan arti dari MRR dalam bisnis langganan SaaS/EdTech?',
        options: [
          'Monthly Recurring Revenue — pendapatan berulang bulanan yang terprediksi',
          'Maximum Retention Rate — batas maksimum pengguna',
          'Minimum Registration Ratio — rasio pendaftar baru',
          'Market Research Report — laporan survei tahunan',
        ],
        correctIndex: 0,
        explanation: 'MRR mengukur arus pendapatan rutin per bulan dari seluruh pelanggan langganan aktif.',
      },
      {
        id: 'q-biz-4',
        prompt: 'Manakah contoh metrik yang dapat ditindaklanjuti (actionable metric) bagi seorang instruktur?',
        options: [
          'Total kunjungan halaman beranda tanpa login',
          'Persentase kesalahan per nomor pertanyaan kuis pada modul ke-2',
          'Jumlah total kata pada deskripsi profil',
          'Ukuran file gambar sampul kursus',
        ],
        correctIndex: 1,
        explanation: 'Persentase kesalahan per soal secara langsung menunjukkan topik mana yang perlu diperjelas oleh instruktur.',
      },
    ],
  },
  'course-science-biotech': {
    id: 'quiz-science-biotech',
    courseId: 'course-science-biotech',
    instructorId: 'starter-instructor-4',
    title: 'Asesmen Metodologi Riset & Biostatistika',
    description: 'Menguji pemahaman kontrol eksperimen, pemilihan uji statistik, dan dokumentasi lab.',
    durationMinutes: 12,
    passingScore: 75,
    questions: [
      {
        id: 'q-sci-1',
        prompt: 'Apa fungsi utama kontrol negatif dalam suatu eksperimen laboratorium?',
        options: [
          'Mendeteksi adanya kontaminasi atau sinyal positif palsu pada sistem uji',
          'Mempercepat reaksi enzim secara eksponensial',
          'Menggantikan seluruh kebutuhan pengulangan biologis',
          'Mengurangi biaya pembelian mikroskop',
        ],
        correctIndex: 0,
        explanation: 'Kontrol negatif tidak mengandung perlakuan target sehingga setiap sinyal yang muncul menandakan kontaminasi atau gangguan latar.',
      },
      {
        id: 'q-sci-2',
        prompt: 'Uji statistik parametrik mana yang tepat untuk membandingkan rata-rata dari 4 kelompok perlakuan?',
        options: ['Uji-t berpasangan', 'ANOVA satu arah (One-Way ANOVA)', 'Regresi logistik biner', 'Korelasi rank Spearman'],
        correctIndex: 1,
        explanation: 'ANOVA satu arah dirancang untuk membandingkan rata-rata tiga kelompok independen atau lebih tanpa meningkatkan kesalahan tipe I.',
      },
      {
        id: 'q-sci-3',
        prompt: 'Mengapa grafik batang penelitian harus menyertakan error bar serta ukuran sampel (n)?',
        options: [
          'Agar grafik terlihat lebih penuh warna',
          'Agar pembaca dapat menilai variabilitas data dan kekuatan statistik pengamatan',
          'Agar judul sumbu tidak perlu ditulis',
          'Agar data pencilan (outlier) bisa disembunyikan',
        ],
        correctIndex: 1,
        explanation: 'Error bar dan ukuran sampel memberikan transparansi mengenai sebaran data serta keandalan selisih antar perlakuan.',
      },
      {
        id: 'q-sci-4',
        prompt: 'Dalam standar dokumentasi laboratorium yang baik (GLP), setiap entri pengukuran harus memuat...',
        options: [
          'Hanya angka rata-rata akhir tanpa tanggal',
          'ID sampel unik, tanggal, nomor lot reagen, dan data mentah kronologis',
          'Tebakan hasil sebelum eksperimen dijalankan',
          'Ringkasan lisan tanpa catatan tertulis',
        ],
        correctIndex: 1,
        explanation: 'Ketertelusuran (traceability) menuntut catatan kronologis lengkap agar setiap hasil dapat diaudit ulang.',
      },
    ],
  },
};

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
