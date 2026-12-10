import { Material, MaterialFileType } from '../types/lms';

const futureDaysIso = (days: number, hour = 23, minute = 59) => {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

interface SubPartBlueprint {
  id: string;
  code: string;
  title: string;
  summary: string;
  contentMarkdown: string;
  fileType?: MaterialFileType;
  fileSizeLabel?: string;
  durationMinutes?: number;
  videoUrl?: string;
  requiredAssignmentId?: string;
}

interface ChapterBlueprint {
  chapterNumber: number;
  chapterTitle: string;
  deadlineDays: number;
  parts: SubPartBlueprint[];
}

function buildCourseCurriculum(
  courseId: string,
  instructorId: string,
  chapters: ChapterBlueprint[]
): Material[] {
  const result: Material[] = [];
  let orderCounter = 1;

  for (const ch of chapters) {
    const deadlineAt = futureDaysIso(ch.deadlineDays);
    for (const part of ch.parts) {
      const safeSlug = part.code.replace(/\./g, '-');
      const fileType = part.fileType || 'Markdown';
      const ext =
        fileType === 'PDF'
          ? 'pdf'
          : fileType === 'Worksheet'
            ? 'csv'
            : 'md';

      result.push({
        id: part.id,
        courseId,
        instructorId,
        chapterNumber: ch.chapterNumber,
        chapterTitle: ch.chapterTitle,
        subPartCode: part.code,
        title: `${part.code} ${part.title}`,
        summary: part.summary,
        contentMarkdown: part.contentMarkdown,
        fileName: `Materi-${safeSlug}-${courseId}.${ext}`,
        fileType,
        fileSizeLabel: part.fileSizeLabel || (fileType === 'PDF' ? '1.2 MB' : fileType === 'Worksheet' ? '28 KB' : '36 KB'),
        orderIndex: orderCounter++,
        durationMinutes: part.durationMinutes || 15,
        deadlineAt,
        videoUrl: part.videoUrl,
        requiredAssignmentId: part.requiredAssignmentId,
      });
    }
  }

  return result;
}

const HIPMI_CHAPTERS: ChapterBlueprint[] = [
  {
    chapterNumber: 1,
    chapterTitle: '01. [Nol] Pola Pikir Entrepreneur, Riset Masalah & Validasi Ide',
    deadlineDays: 3,
    parts: [
      {
        id: 'mat-hipmi-1-1',
        code: '1.1',
        title: 'Growth Mindset & Mentalitas Pemecah Masalah',
        summary: 'Memahami perbedaan pola pikir pekerja, pedagang, dan pengusaha yang membangun sistem bernilai jangka panjang.',
        durationMinutes: 15,
        videoUrl: 'https://www.youtube.com/watch?v=Th8JoIan4dg',
        contentMarkdown: `# 1.1 Growth Mindset & Mentalitas Pemecah Masalah

Banyak bisnis pemula tumbang di 6 bulan pertama karena hanya meniru tren tanpa memahami masalah nyata pelanggan.

## Prinsip Utama Pengusaha Pemula
- **Fokus pada Masalah (Problem-First)**: Cari keluhan yang sering terjadi, mahal biayanya, dan mendesak bagi target pasar.
- **Kepemilikan Penuh (Extreme Ownership)**: Kegagalan eksperimen awal adalah data berharga untuk iterasi, bukan akhir usaha.
- **Bias Menuju Aksi**: Uji asumsi langsung ke pasar dalam hitungan hari, bukan berbulan-bulan menyusun rencana di atas kertas.`,
      },
      {
        id: 'mat-hipmi-1-2',
        code: '1.2',
        title: 'Prinsip Effectuation: Memulai dengan Sumber Daya yang Ada',
        summary: 'Cara memulai usaha tanpa menunggu modal besar dengan memetakan siapa Anda, apa yang Anda tahu, dan siapa yang Anda kenal.',
        durationMinutes: 15,
        contentMarkdown: `# 1.2 Prinsip Effectuation: Memulai dari Nol

Pengusaha tangguh menerapkan logika **Bird-in-Hand** dan **Affordable Loss**.

## 3 Pertanyaan Audit Diri
1. **Who I Am**: Kekuatan karakter, nilai, dan ketertarikan Anda.
2. **What I Know**: Keahlian teknis, pengalaman kuliah/organisasi, atau keterampilan produksi.
3. **Whom I Know**: Jaringan kampus ITG, komunitas HIPMI PT, UMKM lokal Garut, serta calon pelanggan awal.`,
      },
      {
        id: 'mat-hipmi-1-3',
        code: '1.3',
        title: 'Observasi Lapangan & Pemetaan Pain Point Pasar',
        summary: 'Teknik mengamati gesekan harian pelanggan di sektor F&B, jasa digital, manufaktur lokal, dan UMKM.',
        durationMinutes: 20,
        contentMarkdown: `# 1.3 Observasi Lapangan & Pemetaan Pain Point

Masalah terbaik ditemukan melalui observasi langsung, bukan sekadar menebak dari balik layar.

## Kriteria Masalah Layak Bisnis (*HAIR* Framework)
- **High Frequency**: Masalah muncul berulang setiap hari/minggu.
- **Acute Pain**: Menimbulkan kerugian waktu, tenaga, atau uang yang jelas.
- **Immediate Need**: Pelanggan aktif mencari solusi hari ini.
- **Reachable Market**: Target pembeli mudah dijangkau oleh tim Anda.`,
      },
      {
        id: 'mat-hipmi-1-4',
        code: '1.4',
        title: 'Teknik Wawancara Pelanggan (The Mom Test)',
        summary: 'Menyusun pertanyaan wawancara non-bias agar calon pembeli tidak sekadar memberi pujian sopan.',
        durationMinutes: 20,
        fileType: 'Worksheet',
        contentMarkdown: `# 1.4 Teknik Wawancara Pelanggan (*The Mom Test*)

Jangan pernah bertanya *"Apakah menurut Anda ide aplikasi ini bagus?"*. Orang cenderung menjawab *"Bagus"* demi menjaga perasaan Anda.

## 3 Aturan Emas Wawancara
1. **Bicarakan Kehidupan Mereka, Bukan Ide Anda**.
2. **Tanyakan Fakta Masa Lalu, Bukan Opini Masa Depan** (*"Kapan terakhir kali Anda mengalami kendala ini? Berapa biaya yang keluar?"*).
3. **Lebih Banyak Mendengar, Kurangi Presentasi**: Targetkan rasio bicara 80% narasumber, 20% Anda.`,
      },
      {
        id: 'mat-hipmi-1-5',
        code: '1.5',
        title: 'Value Proposition Canvas (VPC): Menyelaraskan Nilai Produk',
        summary: 'Menghubungkan Customer Jobs, Pains, dan Gains dengan fitur inti produk atau layanan Anda.',
        durationMinutes: 20,
        contentMarkdown: `# 1.5 Value Proposition Canvas (VPC)

Pastikan solusi yang Anda tawarkan benar-benar menuntaskan masalah prioritas pelanggan.

## Sisi Pelanggan vs Sisi Produk
- **Customer Jobs -> Products & Services**: Aktivitas utama yang ingin diselesaikan pelanggan.
- **Pains -> Pain Relievers**: Hambatan terbesar yang dipangkas oleh produk Anda.
- **Gains -> Gain Creators**: Nilai tambah terukur (hemat waktu, lebih murah, lebih bergengsi).`,
      },
      {
        id: 'mat-hipmi-1-6',
        code: '1.6',
        title: 'Analisis Kompetitor & Posisi Pembeda (Unfair Advantage)',
        summary: 'Memetakan pemain lama di pasar serta menentukan celah diferensiasi yang sulit ditiru dalam waktu singkat.',
        durationMinutes: 15,
        contentMarkdown: `# 1.6 Analisis Kompetitor & Diferensiasi

Jika tidak ada kompetitor sama sekali, sering kali itu pertanda pasarnya belum ada. Pelajari kompetitor untuk menemukan celah (*positioning*).

## Peta Perbandingan Sederhana
- Bandingkan **Harga, Kecepatan Layanan, Kualitas/Kearifan Lokal, dan Kemudahan Akses** dengan 3 alternatif yang saat ini dipakai pelanggan.`,
      },
      {
        id: 'mat-hipmi-1-7',
        code: '1.7',
        title: 'Merancang Minimum Viable Product (MVP) Tanpa Bakar Uang',
        summary: 'Membangun versi paling ringkas (Concierge MVP, Pre-Order, atau Katalog WhatsApp) dalam waktu kurang dari 7 hari.',
        durationMinutes: 20,
        fileType: 'PDF',
        contentMarkdown: `# 1.7 Merancang MVP Tanpa Bakar Modal

MVP bukanlah produk cacat, melainkan versi paling sederhana yang sudah mampu menguji nilai inti kepada pelanggan pertama.

## Tipe MVP Cepat untuk Mahasiswa & UMKM
- **Landing Page / Katalog Canva + Form Pre-Order**: Mengukur minat klik dan DP awal sebelum produksi massal.
- **Concierge MVP**: Memberikan layanan secara manual terlebih dahulu sebelum membangun otomasi perangkat lunak.`,
      },
      {
        id: 'mat-hipmi-1-8',
        code: '1.8',
        title: 'Eksperimen Smoke Test & Uji Kesediaan Membayar',
        summary: 'Mengukur validitas ide melalui transaksi nyata (DP/pre-order) bukan sekadar survei suka atau tidak.',
        durationMinutes: 20,
        contentMarkdown: `# 1.8 Smoke Test & Uji Kesediaan Membayar

Validasi sejati baru terjadi ketika pelanggan mengeluarkan uang atau komitmen nyata.

## Metrik Uji Coba Awal
- **Conversion Rate Pre-Order**: Dari 20 calon pelanggan yang diwawancarai atau melihat penawaran, berapa yang melakukan transfer DP atau konfirmasi pemesanan?`,
      },
      {
        id: 'mat-hipmi-1-9',
        code: '1.9',
        title: 'Keputusan Go, Iterate, atau Pivot Berdasarkan Bukti Pasar',
        summary: 'Menentukan kapan ide layak diperbesar skalanya dan kapan harus mengubah segmen pasar atau solusi.',
        durationMinutes: 15,
        contentMarkdown: `# 1.9 Keputusan Go, Iterate, atau Pivot

Gunakan data dari 1.4 hingga 1.8 untuk mengambil keputusan objektif:
- **GO**: ≥ 30% target responden bersedia membayar atau melakukan repeat order.
- **ITERATE**: Masalah valid, namun harga, kemasan, atau saluran distribusi perlu disesuaikan.
- **PIVOT**: Ubah segmen pelanggan atau masalah utama bila tidak ada ketertarikan membayar setelah 2 kali perbaikan.`,
      },
      {
        id: 'mat-hipmi-1-10',
        code: '1.10',
        title: 'Rangkuman Bab 1 & Panduan Pengumpulan Tugas Validasi Ide',
        summary: 'Sintesis seluruh tahapan Bab 1 serta checklist kelengkapan sebelum mengumpulkan Tugas Proyek 1 dan membuka Modul 2.',
        durationMinutes: 15,
        fileType: 'Worksheet',
        requiredAssignmentId: 'asg-hipmi-1',
        contentMarkdown: `# 1.10 Rangkuman & Penugasan Akhir Bab 1

Selamat! Anda telah menyelesaikan seluruh rangkaian materi konsep Pola Pikir Entrepreneur, Riset Masalah & Validasi Ide.

## Checklist Kelulusan Modul 1
1. Memahami *Growth Mindset* dan *Effectuation*.
2. Menyusun daftar hasil wawancara *The Mom Test* minimal 5 responden.
3. Mengisi *Value Proposition Canvas* dan skenario MVP.
4. **Kumpulkan Tugas Proyek 1** pada tab **Tugas Praktik** untuk mendapatkan umpan balik mentor sebelum melangkah jauh ke Modul 2.`,
      },
    ],
  },
  {
    chapterNumber: 2,
    chapterTitle: '02. [Pemula] Business Model Canvas, HPP & Unit Economics',
    deadlineDays: 6,
    parts: [
      {
        id: 'mat-hipmi-2-1',
        code: '2.1',
        title: 'Bedah 9 Blok Business Model Canvas (BMC)',
        summary: 'Merangkai Customer Segments, Value Propositions, Channels, dan Revenue Streams dalam satu kanvas strategis.',
        durationMinutes: 20,
        videoUrl: 'https://www.youtube.com/watch?v=QoAOzMTLP5s',
        contentMarkdown: `# 2.1 Bedah 9 Blok Business Model Canvas (BMC)

BMC menyatukan logika penciptaan nilai (sisi kanan: pelanggan & pasar) dengan logika efisiensi operasional (sisi kiri: mitra, aktivitas, sumber daya, biaya).`,
      },
      {
        id: 'mat-hipmi-2-2',
        code: '2.2',
        title: 'Menghitung Harga Pokok Penjualan (HPP / COGS) Akurat',
        summary: 'Memisahkan biaya bahan baku langsung, kemasan, ongkos produksi, dan penyusutan alat.',
        durationMinutes: 25,
        fileType: 'Worksheet',
        contentMarkdown: `# 2.2 Menghitung HPP / COGS Akurat

Kesalahan klasik UMKM adalah lupa menghitung biaya kemasan, biaya listrik/gas produksi, dan tenaga kerja sendiri ke dalam HPP.`,
      },
      {
        id: 'mat-hipmi-2-3',
        code: '2.3',
        title: 'Strategi Penetapan Harga & Margin Kontribusi Sehat',
        summary: 'Membandingkan Cost-Plus Pricing, Value-Based Pricing, dan target margin kotor minimal 35%.',
        durationMinutes: 20,
        contentMarkdown: `# 2.3 Strategi Harga & Margin Kontribusi

**Margin Kontribusi = Harga Jual − Biaya Variabel per Unit**. Pastikan margin cukup tebal untuk menanggung biaya pemasaran dan sewa tempat.`,
      },
      {
        id: 'mat-hipmi-2-4',
        code: '2.4',
        title: 'Break-Even Point (BEP) & Rasio LTV terhadap CAC',
        summary: 'Menghitung titik impas penjualan bulanan dan menjaga rasio LTV : CAC minimal 3:1.',
        durationMinutes: 25,
        contentMarkdown: `# 2.4 Break-Even Point & Rasio LTV : CAC

- **BEP Unit** = \`Biaya Tetap Bulanan ÷ Margin Kontribusi per Unit\`.
- **LTV : CAC ≥ 3:1** menandakan mesin akuisisi pelanggan Anda menghasilkan keuntungan jangka panjang.`,
      },
      {
        id: 'mat-hipmi-2-5',
        code: '2.5',
        title: 'Simulasi Anggaran & Rencana Keuangan 3 Bulan Awal',
        summary: 'Menyusun proyeksi kas masuk-keluar realistis sebelum menambah kapasitas produksi.',
        durationMinutes: 20,
        fileType: 'Worksheet',
        requiredAssignmentId: 'asg-hipmi-2',
        contentMarkdown: `# 2.5 Simulasi Keuangan 3 Bulan Awal

Gunakan asumsi penjualan konservatif (skenario pesimis, moderat, optimis) agar bisnis tetap aman dari kekurangan kas operasional.`,
      },
    ],
  },
  {
    chapterNumber: 3,
    chapterTitle: '03. [Fondasi] Legalitas Usaha (NIB, PT/CV, HAKI) & Pajak',
    deadlineDays: 9,
    parts: [
      {
        id: 'mat-hipmi-3-1',
        code: '3.1',
        title: 'Pengurusan NIB & Pemilihan Kode KBLI via OSS-RBA',
        summary: 'Langkah pendaftaran Nomor Induk Berusaha secara daring dan gratis sebagai identitas usaha resmi.',
        durationMinutes: 20,
        fileType: 'PDF',
        contentMarkdown: `# 3.1 Pengurusan NIB & Kode KBLI via OSS-RBA

NIB berfungsi sekaligus sebagai Tanda Daftar Perusahaan, Angka Pengenal Importir, dan akses pengurusan sertifikat halal/PIRT.`,
      },
      {
        id: 'mat-hipmi-3-2',
        code: '3.2',
        title: 'Memilih Badan Usaha: PT Perorangan, CV, atau PT Umum',
        summary: 'Perbandingan tanggung jawab hukum, struktur saham, dan kesesuaian untuk tender maupun investor.',
        durationMinutes: 20,
        contentMarkdown: `# 3.2 PT Perorangan vs CV vs PT Umum

Pilih **PT Perorangan** untuk pendiri tunggal skala mikro-kecil, **CV** untuk kemitraan lokal, dan **PT Umum** bila menyiapkan pendanaan investor atau ekuitas bersama.`,
      },
      {
        id: 'mat-hipmi-3-3',
        code: '3.3',
        title: 'Perlindungan Merek Dagang & Hak Cipta (HAKI) di DJKI',
        summary: 'Cara cek ketersediaan merek di Pangkalan Data Kekayaan Intelektual sebelum mencetak kemasan massal.',
        durationMinutes: 20,
        contentMarkdown: `# 3.3 Perlindungan Merek & HAKI di DJKI

Indonesia menganut sistem **First-to-File**: siapa yang mendaftarkan merek lebih dulu ke DJKI berhak atas perlindungan hukum merek tersebut.`,
      },
      {
        id: 'mat-hipmi-3-4',
        code: '3.4',
        title: 'Pemisahan Rekening Bisnis & Disiplin Gaji Founder',
        summary: 'Memisahkan keuangan rumah tangga/pribadi dari kas operasional perusahaan sejak transaksi pertama.',
        durationMinutes: 15,
        contentMarkdown: `# 3.4 Pemisahan Rekening & Gaji Founder

Jangan pernah mencampur dana pribadi dengan kas usaha. Tetapkan gaji tetap pemilik dan catat setiap pengeluaran dengan bukti transaksi.`,
      },
      {
        id: 'mat-hipmi-3-5',
        code: '3.5',
        title: 'Kepatuhan Pajak UMKM & Pengumpulan Dokumen Legalitas',
        summary: 'Memahami PPh Final PP 55/2022, pembukuan faktur, serta penugasan rencana legalitas usaha.',
        durationMinutes: 20,
        requiredAssignmentId: 'asg-hipmi-3',
        contentMarkdown: `# 3.5 Kepatuhan Pajak & Penugasan Bab 3

Pelaku usaha UMKM beromzet di bawah ketentuan PP 55/2022 memperoleh fasilitas PPh Final 0,5% serta bebas PPh untuk omzet Rp500 juta pertama per tahun bagi WP OP. Kumpulkan **Tugas Modul 3** di tab **Tugas Praktik**.`,
      },
    ],
  },
  {
    chapterNumber: 4,
    chapterTitle: '04. [Pertumbuhan] Pemasaran Omnichannel, B2B Sales & Networking',
    deadlineDays: 12,
    parts: [
      {
        id: 'mat-hipmi-4-1',
        code: '4.1',
        title: 'Arsitektur Corong Penjualan (TOFU – MOFU – BOFU)',
        summary: 'Merancang alur konten dari tahap kesadaran (awareness) hingga konversi penjualan dan pembelian ulang.',
        durationMinutes: 20,
        contentMarkdown: `# 4.1 Arsitektur Corong Penjualan

- **TOFU**: Konten edukasi & video singkat.
- **MOFU**: Testimoni, demo produk, studi kasus.
- **BOFU**: Penawaran terbatas, garansi, dan CTA langsung.`,
      },
      {
        id: 'mat-hipmi-4-2',
        code: '4.2',
        title: 'Pemasaran Digital Lokal & Strategi Konten Konversi',
        summary: 'Optimasi Google Business Profile, TikTok/Reels organik, dan landing page WhatsApp funneling.',
        durationMinutes: 20,
        contentMarkdown: `# 4.2 Pemasaran Digital & Konten Konversi

Optimalkan 3 detik pertama video (*hook*) dengan menyebut langsung masalah audiens lokal dan tunjukkan bukti manfaat nyata.`,
      },
      {
        id: 'mat-hipmi-4-3',
        code: '4.3',
        title: 'Menyusun Company Profile & Penawaran B2B Profesional',
        summary: 'Struktur Company Profile 5 halaman untuk menembus pengadaan instansi, hotel, kampus, dan korporasi.',
        durationMinutes: 20,
        fileType: 'Slide',
        contentMarkdown: `# 4.3 Company Profile & Proposal B2B

Sertakan profil ringkas, kapasitas produksi/layanan, daftar legalitas (NIB/NPWP), portofolio klien, serta skema termin pembayaran B2B.`,
      },
      {
        id: 'mat-hipmi-4-4',
        code: '4.4',
        title: 'Teknik Closing, Follow-Up CRM & Program Referral',
        summary: 'Mengelola database pelanggan di WhatsApp Business / spreadsheet agar tingkat repeat order meningkat.',
        durationMinutes: 15,
        contentMarkdown: `# 4.4 Teknik Closing & CRM Pelanggan

Sebagian besar transaksi B2B terjadi pada follow-up ke-3 hingga ke-5. Catat setiap prospek berdasarkan status (*Cold, Warm, Hot, Closed*).`,
      },
      {
        id: 'mat-hipmi-4-5',
        code: '4.5',
        title: 'Membangun Jejaring Bisnis & Business Matching HIPMI',
        summary: 'Strategi kolaborasi rantai pasok dan kemitraan strategis antar-pengusaha muda kampus dan daerah.',
        durationMinutes: 15,
        requiredAssignmentId: 'asg-hipmi-4',
        contentMarkdown: `# 4.5 Jejaring Bisnis & Kolaborasi HIPMI

Manfaatkan forum *business matching* HIPMI PT ITG dan ekosistem LIK ITG untuk menemukan mitra distribusi, pemasok, maupun co-founder.`,
      },
    ],
  },
  {
    chapterNumber: 5,
    chapterTitle: '05. [Mahir] Manajemen SDM, Penyusunan SOP & Audit Arus Kas',
    deadlineDays: 15,
    parts: [
      {
        id: 'mat-hipmi-5-1',
        code: '5.1',
        title: 'Transisi dari Self-Employed Menjadi Business Owner',
        summary: 'Mendelegasikan pekerjaan operasional berulang agar pendiri fokus pada strategi dan pertumbuhan.',
        durationMinutes: 20,
        contentMarkdown: `# 5.1 Dari Pekerja Usaha ke Pemilik Sistem

Jika bisnis berhenti berjalan ketika Anda sakit 3 hari, artinya Anda belum memiliki sistem bisnis yang mandiri.`,
      },
      {
        id: 'mat-hipmi-5-2',
        code: '5.2',
        title: 'Menyusun SOP Operasional & Standar Kontrol Kualitas',
        summary: 'Membuat panduan langkah demi langkah untuk produksi, layanan pelanggan, dan penutupan kas harian.',
        durationMinutes: 20,
        fileType: 'PDF',
        contentMarkdown: `# 5.2 Penyusunan SOP & Quality Control

Tuliskan SOP maksimal 1 halaman per alur kerja menggunakan poin bernomor, batas waktu standar, dan penanggung jawab jelas.`,
      },
      {
        id: 'mat-hipmi-5-3',
        code: '5.3',
        title: 'Rekrutmen Tim Inti & Penetapan KPI / OKR Terukur',
        summary: 'Menentukan indikator keberhasilan 3–5 metrik utama per posisi agar evaluasi kinerja objektif.',
        durationMinutes: 20,
        contentMarkdown: `# 5.3 Rekrutmen & KPI Tim

Tetapkan KPI mingguan yang langsung terhubung pada kepuasan pelanggan, kecepatan layanan, atau pencapaian target omzet.`,
      },
      {
        id: 'mat-hipmi-5-4',
        code: '5.4',
        title: 'Membaca Laba Rugi, Neraca & Arus Kas (Cash Flow)',
        summary: 'Membedakan laba akuntansi di atas kertas dengan ketersediaan uang tunai aktual di rekening usaha.',
        durationMinutes: 25,
        contentMarkdown: `# 5.4 Tiga Laporan Keuangan Utama

Banyak usaha tampak untung di laporan **Laba Rugi**, namun macet operasional karena **Arus Kas** tersendat di piutang tak tertagih.`,
      },
      {
        id: 'mat-hipmi-5-5',
        code: '5.5',
        title: 'Mengelola Siklus Konversi Kas & Stok Just-in-Time',
        summary: 'Menjaga likuiditas dengan mempercepat penagihan piutang dan mengendalikan stok barang mati.',
        durationMinutes: 20,
        requiredAssignmentId: 'asg-hipmi-5',
        contentMarkdown: `# 5.5 Siklus Konversi Kas & Stok

Terapkan termin DP 50% untuk pesanan kustom B2B dan pantau perputaran persediaan tiap minggu agar kas tidak mengendap di gudang.`,
      },
    ],
  },
  {
    chapterNumber: 6,
    chapterTitle: '06. [Expert] Pendanaan Investor, Pitch Deck, Ekspansi & Ekspor',
    deadlineDays: 19,
    parts: [
      {
        id: 'mat-hipmi-6-1',
        code: '6.1',
        title: 'Bootstrapping, Kredit Produktif vs Modal Ventura',
        summary: 'Memilih instrumen permodalan paling sehat sesuai tahap pertumbuhan tanpa merusak struktur saham.',
        durationMinutes: 20,
        contentMarkdown: `# 6.1 Strategi Permodalan Cerdas

Gunakan utang produktif hanya jika imbal hasil proyek jelas lebih tinggi dari biaya bunga, dan lepaskan ekuitas kepada investor yang membawa nilai jaringan.`,
      },
      {
        id: 'mat-hipmi-6-2',
        code: '6.2',
        title: 'Anatomi Pitch Deck 12 Slide Standar Investor & Hibah',
        summary: 'Merangkai narasi Problem, Solution, Market Size (TAM/SAM/SOM), Traction, hingga Ask & Use of Funds.',
        durationMinutes: 25,
        fileType: 'Slide',
        contentMarkdown: `# 6.2 Anatomi Pitch Deck 12 Slide

Pastikan 3 slide pertama langsung menjawab: *Masalah siapa yang diselesaikan, seberapa besar pasarnya, dan bukti traksi nyata saat ini*.`,
      },
      {
        id: 'mat-hipmi-6-3',
        code: '6.3',
        title: 'Valuasi Awal, Cap Table & Kesiapan Due Diligence',
        summary: 'Menjaga kerapian akta perusahaan, laporan pajak, dan pembagian ekuitas pendiri sebelum audit investor.',
        durationMinutes: 20,
        contentMarkdown: `# 6.3 Valuasi & Due Diligence

Siapkan *Data Room* digital berisi NIB, NPWP, laporan keuangan 12 bulan terakhir, kontrak mitra utama, dan sertifikat merek.`,
      },
      {
        id: 'mat-hipmi-6-4',
        code: '6.4',
        title: 'Standarisasi Rantai Pasok & Ekspansi Multi-Cabang',
        summary: 'Prasyarat membuka cabang kedua atau kemitraan waralaba (SOP teruji, central supply, sistem POS terpusat).',
        durationMinutes: 20,
        contentMarkdown: `# 6.4 Ekspansi Multi-Cabang & Kemitraan

Jangan menduplikasi cabang sebelum cabang pertama terbukti menguntungkan stabil minimal 6 bulan dengan manajer operasional terlatih.`,
      },
      {
        id: 'mat-hipmi-6-5',
        code: '6.5',
        title: 'Kesiapan Pasar Ekspor, Sertifikasi Mutu & Persiapan Demo Day',
        summary: 'Mengenal kode HS, standar kemasan ekspor (ISO/Halal/HACCP), syarat L/C, dan kesiapan Ujian Komprehensif Akhir.',
        durationMinutes: 25,
        fileType: 'Worksheet',
        requiredAssignmentId: 'asg-hipmi-6',
        contentMarkdown: `# 6.5 Ekspor & Penyelesaian Kurikulum Expert

Selamat menyelesaikan seluruh 35 bagian modul! Kumpulkan **Tugas Modul 6** dan tuntaskan **Kuis Modul 6** untuk membuka **Ujian Komprehensif Akhir** serta memperoleh sertifikat kelulusan resmi.`,
      },
    ],
  },
];

const WEB_CHAPTERS: ChapterBlueprint[] = [
  {
    chapterNumber: 1,
    chapterTitle: '01. Prinsip Dasar Arsitektur Klien-Server & REST',
    deadlineDays: 3,
    parts: [
      {
        id: 'mat-web-1-1',
        code: '1.1',
        title: 'Pemisahan Klien-Server & Siklus Request-Response HTTP',
        summary: 'Memahami alur permintaan HTTP, header autentikasi, dan pemisahan tanggung jawab backend.',
        videoUrl: 'https://www.youtube.com/watch?v=PkZNo7MFNFg',
        contentMarkdown: '# 1.1 Klien-Server & HTTP\n\nSetiap permintaan HTTP bersifat *stateless* sehingga membawa konteks token otorisasi secara mandiri.',
      },
      {
        id: 'mat-web-1-2',
        code: '1.2',
        title: 'Desain Endpoint RESTful, Versioning & Idempotensi',
        summary: 'Konvensi penamaan resource, penggunaan metode GET/POST/PUT/DELETE, serta versioning `/api/v1`.',
        contentMarkdown: '# 1.2 Desain Endpoint RESTful\n\nOperasi idempoten memastikan permintaan ulang akibat gangguan jaringan tidak menduplikasi transaksi.',
      },
      {
        id: 'mat-web-1-3',
        code: '1.3',
        title: 'Kode Status HTTP Semantik & Format Error Terstandar',
        summary: 'Penggunaan 200, 201, 400, 401, 403, 404, dan 500 beserta struktur JSON error konsisten.',
        contentMarkdown: '# 1.3 Kode Status Semantik\n\nKembalikan pesan validasi yang jelas pada status `400` dan pisahkan error otorisasi (`401`/`403`).',
      },
      {
        id: 'mat-web-1-4',
        code: '1.4',
        title: 'Studi Kasus Kontrak Integrasi LMS Eksternal',
        summary: 'Merancang skema pertukaran data kursus dan progres belajar antar-platform.',
        requiredAssignmentId: 'asg-web-1',
        contentMarkdown: '# 1.4 Kontrak Integrasi LMS\n\nGunakan skema OpenAPI 3.0 agar tim eksternal dapat menguji kontrak API secara langsung.',
      },
    ],
  },
  {
    chapterNumber: 2,
    chapterTitle: '02. Strategi Caching & Optimasi Latensi',
    deadlineDays: 6,
    parts: [
      {
        id: 'mat-web-2-1',
        code: '2.1',
        title: 'Anatomi Latensi Jaringan & Bottleneck Basis Data',
        summary: 'Mengidentifikasi kueri berulang dan beban serialisasi yang memperlambat respons API.',
        contentMarkdown: '# 2.1 Anatomi Latensi\n\nMengurangi latensi dimulai dari memetakan jalur kueri terpanas (*hot paths*).',
      },
      {
        id: 'mat-web-2-2',
        code: '2.2',
        title: 'Cache-Control, ETag & Edge Caching pada CDN',
        summary: 'Pemanfaatan header HTTP caching untuk aset statis dan data publik.',
        fileType: 'PDF',
        contentMarkdown: '# 2.2 Edge Caching & ETag\n\nHeader `Cache-Control` dan `ETag` menekan transfer ulang data yang belum berubah.',
      },
      {
        id: 'mat-web-2-3',
        code: '2.3',
        title: 'Pola Cache-Aside & Strategi Invalidasi TTL',
        summary: 'Mengombinasikan memori cepat dengan basis data utama tanpa menyajikan data usang.',
        contentMarkdown: '# 2.3 Pola Cache-Aside\n\nSelalu tetapkan TTL realistis serta invalidasi terarah saat instruktur memperbarui silabus.',
      },
      {
        id: 'mat-web-2-4',
        code: '2.4',
        title: 'Offline Resilience dengan Service Worker PWA',
        summary: 'Menyimpan aset inti aplikasi agar modul tetap dapat dibaca saat koneksi lambat.',
        requiredAssignmentId: 'asg-web-2',
        contentMarkdown: '# 2.4 Service Worker PWA\n\nStrategi *Stale-While-Revalidate* menjaga tampilan tetap responsif sekaligus menyegarkan data di latar belakang.',
      },
    ],
  },
  {
    chapterNumber: 3,
    chapterTitle: '03. Audit Keamanan API, OAuth & Rate Limiting',
    deadlineDays: 10,
    parts: [
      {
        id: 'mat-web-3-1',
        code: '3.1',
        title: 'Validasi Payload & Sanitasi Input Sisi Server',
        summary: 'Membatasi panjang string, tipe skema, dan ukuran payload JSON sebelum diproses.',
        contentMarkdown: '# 3.1 Validasi Payload\n\nValidasi antarmuka hanyalah kenyamanan pengguna; pertahanan sesungguhnya wajib berjalan di server.',
      },
      {
        id: 'mat-web-3-2',
        code: '3.2',
        title: 'OAuth 2.0, JWT & Scoping API Key (Least Privilege)',
        summary: 'Memisahkan hak akses Read-Only dan Read-Write serta rotasi kunci berkala.',
        contentMarkdown: '# 3.2 OAuth & Scope API Key\n\nBerikan cakupan izin seminimal mungkin sesuai kebutuhan integrasi.',
      },
      {
        id: 'mat-web-3-3',
        code: '3.3',
        title: 'Rate Limiting & Mitigasi Lonjakan Permintaan',
        summary: 'Menerapkan kuota per menit berbasis Token Bucket untuk menjaga stabilitas layanan.',
        contentMarkdown: '# 3.3 Rate Limiting\n\nKembalikan status `429 Too Many Requests` beserta header `Retry-After` saat batas terlampaui.',
      },
      {
        id: 'mat-web-3-4',
        code: '3.4',
        title: 'Checklist Audit Produksi & Pengumpulan Proyek',
        summary: 'Verifikasi akhir keamanan API sebelum perilisan dan panduan tugas repositori.',
        fileType: 'Worksheet',
        requiredAssignmentId: 'asg-web-3',
        contentMarkdown: '# 3.4 Checklist Audit API\n\nPastikan seluruh rahasia kredensial berada di environment variables dan tidak pernah masuk ke kode klien.',
      },
    ],
  },
];

const UIUX_CHAPTERS: ChapterBlueprint[] = [
  {
    chapterNumber: 1,
    chapterTitle: '01. Hierarki Tipografi & Ritme Spasial',
    deadlineDays: 3,
    parts: [
      {
        id: 'mat-uiux-1-1',
        code: '1.1',
        title: 'Skala Tipografi Modular untuk Layar Baca',
        summary: 'Menentukan ukuran judul, subjudul, dan teks isi agar nyaman dipindai.',
        fileType: 'PDF',
        videoUrl: 'https://www.youtube.com/watch?v=c9Wg6Cb_YlU',
        contentMarkdown: '# 1.1 Skala Tipografi\n\nGunakan teks isi 15px–16px dengan line-height 1.5–1.65 dan lebar baris maksimal 65 karakter.',
      },
      {
        id: 'mat-uiux-1-2',
        code: '1.2',
        title: 'Grid Spasial 4pt/8pt & Whitespace Terstruktur',
        summary: 'Menjaga konsistensi padding kartu, jarak antar bagian, dan kepadatan informasi.',
        contentMarkdown: '# 1.2 Grid Spasial\n\nRuang kosong yang terukur membantu pengguna membedakan kelompok fitur tanpa banyak garis pembatas.',
      },
      {
        id: 'mat-uiux-1-3',
        code: '1.3',
        title: 'Penggunaan Angka Tabular & Mikrotipografi Data',
        summary: 'Memastikan skor, durasi, dan jadwal sejajar presisi pada tabel serta kartu.',
        contentMarkdown: '# 1.3 Angka Tabular\n\nGunakan `tabular-nums` pada indikator progres, skor kuis, dan hitung mundur jadwal ujian.',
      },
      {
        id: 'mat-uiux-1-4',
        code: '1.4',
        title: 'Audit Keterbacaan Modul Daring',
        summary: 'Evaluasi tata letak artikel pembelajaran agar fokus pembaca tidak terpecah.',
        requiredAssignmentId: 'asg-uiux-1',
        contentMarkdown: '# 1.4 Audit Keterbacaan\n\nPecah materi panjang menjadi sub-judul yang jelas dan kotak ringkasan sasaran belajar.',
      },
    ],
  },
  {
    chapterNumber: 2,
    chapterTitle: '02. Disiplin Warna 60-30-10 & Kontras WCAG AA',
    deadlineDays: 7,
    parts: [
      {
        id: 'mat-uiux-2-1',
        code: '2.1',
        title: 'Prinsip Proporsi Warna 60-30-10',
        summary: 'Mengatur dominasi kanvas netral, panel struktural, dan warna aksen aksi utama.',
        fileType: 'Slide',
        contentMarkdown: '# 2.1 Prinsip 60-30-10\n\n60% latar netral menenangkan mata, 30% kartu/border terstruktur, dan 10% aksen emerald/navy untuk CTA utama.',
      },
      {
        id: 'mat-uiux-2-2',
        code: '2.2',
        title: 'Standar Rasio Kontras Teks WCAG AA',
        summary: 'Memastikan rasio kontras minimal 4.5:1 untuk teks biasa dan 3:1 untuk judul besar.',
        contentMarkdown: '# 2.2 Kontras WCAG AA\n\nHindari teks abu-abu terlalu pucat di atas latar putih atau badge berwarna.',
      },
      {
        id: 'mat-uiux-2-3',
        code: '2.3',
        title: 'Semantik Status Non-Warna (Ikon + Label)',
        summary: 'Menyampaikan status selesai, terkunci, atau gagal dengan kombinasi ikon dan label teks.',
        contentMarkdown: '# 2.3 Semantik Non-Warna\n\nPengguna buta warna tetap harus mengenali status modul melalui ikon gembok, centang, dan teks eksplisit.',
      },
      {
        id: 'mat-uiux-2-4',
        code: '2.4',
        title: 'Token Desain Komponen Tombol & State Interaktif',
        summary: 'Merancang kondisi default, hover, focus ring, disabled, dan active secara konsisten.',
        requiredAssignmentId: 'asg-uiux-2',
        contentMarkdown: '# 2.4 State Interaktif\n\nSelalu sediakan `focus-visible` yang jelas untuk navigasi keyboard.',
      },
    ],
  },
  {
    chapterNumber: 3,
    chapterTitle: '03. Wireframe Alur Belajar & Sistem Komponen',
    deadlineDays: 11,
    parts: [
      {
        id: 'mat-uiux-3-1',
        code: '3.1',
        title: 'Pemetaan User Flow Pendaftaran hingga Sertifikat',
        summary: 'Menghilangkan friksi pada alur jelajah katalog, masuk kelas, dan pengerjaan modul.',
        contentMarkdown: '# 3.1 User Flow LMS\n\nSetiap layar harus memiliki satu aksi utama yang paling menonjol.',
      },
      {
        id: 'mat-uiux-3-2',
        code: '3.2',
        title: 'Pola Navigasi Master-Detail untuk Ruang Baca',
        summary: 'Menempatkan daftar bab berjenjang di kiri dan konten fokus di kanan.',
        contentMarkdown: '# 3.2 Pola Master-Detail\n\nNavigasi akordeon menjaga daftar puluhan sub-modul tetap ringkas dan mudah dipantau.',
      },
      {
        id: 'mat-uiux-3-3',
        code: '3.3',
        title: 'Desain Layar Kuis, Pengingat & Umpan Balik',
        summary: 'Menampilkan sisa waktu, indikator soal terjawab, dan pembahasan setelah submit.',
        contentMarkdown: '# 3.3 Desain Evaluasi\n\nKurangi distraksi visual saat peserta sedang mengerjakan kuis berbatas waktu.',
      },
      {
        id: 'mat-uiux-3-4',
        code: '3.4',
        title: 'Dokumentasi Design System & Tugas Figma',
        summary: 'Menyusun komponen siap pakai dan menyelesaikan Tugas Proyek Desain Sistem.',
        fileType: 'Worksheet',
        requiredAssignmentId: 'asg-uiux-3',
        contentMarkdown: '# 3.4 Dokumentasi Figma\n\nKumpulkan tautan file Figma Anda pada tab **Tugas Praktik** setelah meninjau seluruh bagian modul.',
      },
    ],
  },
];

const BIZ_DATA_CHAPTERS: ChapterBlueprint[] = [
  {
    chapterNumber: 1,
    chapterTitle: '01. Merumuskan KPI & Metrik Corong Konversi',
    deadlineDays: 4,
    parts: [
      {
        id: 'mat-biz-1-1',
        code: '1.1',
        title: 'Vanity Metrics vs Actionable Metrics',
        summary: 'Membedakan angka jumlah klik/tampilan semu dari metrik yang mendorong keputusan bisnis.',
        fileType: 'PDF',
        contentMarkdown: '# 1.1 Vanity vs Actionable Metrics\n\nTotal pendaftar akun hanyalah *vanity metric* jika tidak diikuti persentase peserta aktif mingguan.',
      },
      {
        id: 'mat-biz-1-2',
        code: '1.2',
        title: 'Pemetaan Corong Konversi 4 Tahap',
        summary: 'Mengukur rasio perpindahan dari kesadaran, aktivasi, keterlibatan, hingga kelulusan/pembelian.',
        contentMarkdown: '# 1.2 Corong Konversi\n\nIdentifikasi titik kebocoran terbesar antar-tahap untuk memprioritaskan perbaikan produk.',
      },
      {
        id: 'mat-biz-1-3',
        code: '1.3',
        title: 'Menetapkan Leading vs Lagging Indicators',
        summary: 'Memantau indikator awal harian sebelum melihat hasil pendapatan akhir bulan.',
        contentMarkdown: '# 1.3 Leading vs Lagging Indicators\n\nJumlah demo B2B minggu ini adalah *leading indicator* untuk omzet bulan depan.',
      },
      {
        id: 'mat-biz-1-4',
        code: '1.4',
        title: 'Menyusun Dashboard KPI Eksekutif 1 Halaman',
        summary: 'Memilih maksimal 5–7 metrik inti agar tim tetap fokus.',
        requiredAssignmentId: 'asg-biz-1',
        contentMarkdown: '# 1.4 Dashboard KPI\n\nSetiap metrik wajib memiliki target, pemilik tanggung jawab, dan ambang batas peringatan.',
      },
    ],
  },
  {
    chapterNumber: 2,
    chapterTitle: '02. Analisis Kohort & Retensi Pelanggan',
    deadlineDays: 8,
    parts: [
      {
        id: 'mat-biz-2-1',
        code: '2.1',
        title: 'Konsep Dasar Tabel Kohort Berbasis Periode',
        summary: 'Mengelompokkan pelanggan berdasarkan bulan atau minggu pendaftaran pertama.',
        contentMarkdown: '# 2.1 Konsep Analisis Kohort\n\nKohort memisahkan efek pertumbuhan pelanggan baru dari tingkat ketahanan pelanggan lama.',
      },
      {
        id: 'mat-biz-2-2',
        code: '2.2',
        title: 'Membaca Kurva Retensi & Titik Stabilisasi',
        summary: 'Mengetahui kapan penurunan pengguna berhenti dan membentuk basis pelanggan setia.',
        contentMarkdown: '# 2.2 Kurva Retensi\n\nJika kurva retensi mendatar di angka 35%, berarti produk telah menemukan *Product-Market Fit* di segmen tersebut.',
      },
      {
        id: 'mat-biz-2-3',
        code: '2.3',
        title: 'Diagnosa Churn & Wawancara Pelanggan Berhenti',
        summary: 'Menganalisis penyebab pengguna tidak melanjutkan langganan di bulan kedua.',
        contentMarkdown: '# 2.3 Diagnosa Churn\n\nKelompokkan alasan churn: harga tidak sepadan, kesulitan penggunaan, atau kebutuhan sudah selesai.',
      },
      {
        id: 'mat-biz-2-4',
        code: '2.4',
        title: 'Eksperimen Peningkatan Retensi Minggu ke-1',
        summary: 'Mengoptimalkan onboarding agar pelanggan cepat merasakan manfaat pertama.',
        requiredAssignmentId: 'asg-biz-2',
        contentMarkdown: '# 2.4 Optimasi Onboarding\n\nPercepat *Time-to-Value* dalam 24 jam pertama setelah pendaftaran.',
      },
    ],
  },
  {
    chapterNumber: 3,
    chapterTitle: '03. Proyeksi Pendapatan Langganan & Pengambilan Keputusan',
    deadlineDays: 12,
    parts: [
      {
        id: 'mat-biz-3-1',
        code: '3.1',
        title: 'Menghitung MRR, ARR & Expansion Revenue',
        summary: 'Memahami komponen pendapatan berulang bulanan dan pertumbuhan dari upgrade paket.',
        contentMarkdown: '# 3.1 MRR & ARR\n\nNet New MRR = New MRR + Expansion MRR − Churned MRR.',
      },
      {
        id: 'mat-biz-3-2',
        code: '3.2',
        title: 'Simulasi LTV & Payback Period Akuisisi',
        summary: 'Menghitung berapa bulan biaya pemasaran kembali melalui tagihan bulanan pelanggan.',
        fileType: 'Worksheet',
        contentMarkdown: '# 3.2 LTV & Payback Period\n\n`LTV = (ARPU × Gross Margin) ÷ Churn Rate`. Jaga *CAC Payback Period* di bawah 6–12 bulan.',
      },
      {
        id: 'mat-biz-3-3',
        code: '3.3',
        title: 'Analisis Sensitivitas & Skenario Keputusan',
        summary: 'Menguji dampak perubahan harga atau churn 2% terhadap arus kas 12 bulan.',
        contentMarkdown: '# 3.3 Analisis Sensitivitas\n\nPenurunan churn 2% sering kali berdampak lebih besar pada laba dibanding menaikkan anggaran iklan.',
      },
      {
        id: 'mat-biz-3-4',
        code: '3.4',
        title: 'Presentasi Narasi Data kepada Pemangku Kepentingan',
        summary: 'Mengubah temuan tabel menjadi rekomendasi keputusan yang ringkas dan dapat dieksekusi.',
        requiredAssignmentId: 'asg-biz-3',
        contentMarkdown: '# 3.4 Storytelling Data\n\nSajikan: Temuan Utama -> Akar Masalah -> Rekomendasi Aksi -> Dampak Terukur.',
      },
    ],
  },
];

const SCIENCE_CHAPTERS: ChapterBlueprint[] = [
  {
    chapterNumber: 1,
    chapterTitle: '01. Desain Eksperimen Terkontrol & Replikabilitas',
    deadlineDays: 4,
    parts: [
      {
        id: 'mat-sci-1-1',
        code: '1.1',
        title: 'Perumusan Hipotesis Nol & Hipotesis Alternatif',
        summary: 'Menyusun pernyataan riset yang dapat diuji secara empiris dan terukur.',
        fileType: 'PDF',
        contentMarkdown: '# 1.1 Perumusan Hipotesis\n\nSetiap eksperimen laboratorium diawali definisi variabel bebas, terikat, dan terkendali.',
      },
      {
        id: 'mat-sci-1-2',
        code: '1.2',
        title: 'Kontrol Positif, Kontrol Negatif & Kalibrasi Alat',
        summary: 'Menjamin validitas pengukuran instrumen biologis sebelum mengambil data sampel.',
        contentMarkdown: '# 1.2 Kontrol & Kalibrasi\n\nKontrol positif memverifikasi sensitivitas reagen, sementara kontrol negatif memastikan tidak ada kontaminasi.',
      },
      {
        id: 'mat-sci-1-3',
        code: '1.3',
        title: 'Pengacakan (Randomization) & Replikasi Biologis',
        summary: 'Membedakan ulangan teknis dan ulangan biologis untuk menghindari bias sistematik.',
        contentMarkdown: '# 1.3 Randomization & Replikasi\n\nGunakan minimal tiga pengulangan biologis independen sebelum menarik kesimpulan statistik.',
      },
      {
        id: 'mat-sci-1-4',
        code: '1.4',
        title: 'Etika Riset & Pencegahan Bias Seleksi Sampel',
        summary: 'Penerapan *blinding* dan pencatatan jujur termasuk terhadap data pencilan (*outlier*).',
        requiredAssignmentId: 'asg-sci-1',
        contentMarkdown: '# 1.4 Etika Riset\n\nJangan pernah membuang data tanpa alasan teknis tertulis yang terdokumentasi di log lab.',
      },
    ],
  },
  {
    chapterNumber: 2,
    chapterTitle: '02. Uji Signifikansi Statistik & Visualisasi Data Lab',
    deadlineDays: 9,
    parts: [
      {
        id: 'mat-sci-2-1',
        code: '2.1',
        title: 'Uji Normalitas (Shapiro-Wilk) & Homogenitas Varians',
        summary: 'Prasyarat wajib sebelum memilih metode analisis parametrik atau non-parametrik.',
        contentMarkdown: '# 2.1 Prasyarat Uji Statistik\n\nPeriksa distribusi data terlebih dahulu sebelum menjalankan uji-t atau ANOVA.',
      },
      {
        id: 'mat-sci-2-2',
        code: '2.2',
        title: 'Pemilihan Uji-t, ANOVA Satu Arah & Uji Mann-Whitney',
        summary: 'Panduan menentukan uji hipotesis berdasarkan jumlah kelompok dan distribusi sampel.',
        contentMarkdown: '# 2.2 Memilih Uji Hipotesis\n\nGunakan Uji-t untuk 2 kelompok normal, ANOVA untuk ≥ 3 kelompok, dan uji non-parametrik jika tidak normal.',
      },
      {
        id: 'mat-sci-2-3',
        code: '2.3',
        title: 'Nilai-p, Interval Kepercayaan & Ukuran Efek',
        summary: 'Menghindari ketergantungan semata pada p < 0.05 dengan menyertakan besaran dampak biologis.',
        contentMarkdown: '# 2.3 Nilai-p & Ukuran Efek\n\nSignifikansi statistik belum tentu berarti signifikansi biologis; laporkan pula *confidence interval*.',
      },
      {
        id: 'mat-sci-2-4',
        code: '2.4',
        title: 'Visualisasi Grafik Publikasi dengan Error Bar (SD/SEM)',
        summary: 'Menampilkan sebaran data asli dan keterangan jumlah sampel n secara transparan.',
        requiredAssignmentId: 'asg-sci-2',
        contentMarkdown: '# 2.4 Visualisasi Publikasi\n\nCantumkan jenis error bar (SD atau SEM) dan nilai `n` pada setiap keterangan gambar.',
      },
    ],
  },
  {
    chapterNumber: 3,
    chapterTitle: '03. Protokol Dokumentasi Lab & Penulisan Publikasi',
    deadlineDays: 14,
    parts: [
      {
        id: 'mat-sci-3-1',
        code: '3.1',
        title: 'Standar Good Laboratory Practice (GLP) & Log Reagen',
        summary: 'Mencatat nomor lot reagen, tanggal kedaluwarsa, serta suhu inkubasi secara kronologis.',
        fileType: 'Worksheet',
        contentMarkdown: '# 3.1 Standar GLP\n\nPencatatan kronologis menjamin keterlacakan (*traceability*) apabila riset diaudit atau direplikasi.',
      },
      {
        id: 'mat-sci-3-2',
        code: '3.2',
        title: 'Manajemen Data Mentah & Pengkodean Sampel Unik',
        summary: 'Menyimpan data mentah tidak berubah (*immutable raw data*) terpisah dari file olahan.',
        contentMarkdown: '# 3.2 Manajemen Data Mentah\n\nGunakan penamaan ID sampel konsisten mencakup tanggal, kode perlakuan, dan nomor ulangan.',
      },
      {
        id: 'mat-sci-3-3',
        code: '3.3',
        title: 'Struktur IMRaD untuk Manuskrip Jurnal Internasional',
        summary: 'Menyusun Introduction, Methods, Results, and Discussion yang ringkas dan presisi.',
        contentMarkdown: '# 3.3 Struktur IMRaD\n\nBagian *Methods* harus cukup rinci sehingga peneliti lain dapat mengulang prosedur Anda persis sama.',
      },
      {
        id: 'mat-sci-3-4',
        code: '3.4',
        title: 'Review Sejawat & Persiapan Kuis Komprehensif',
        summary: 'Memeriksa kelengkapan sitasi dan kesiapan mengikuti ujian akhir biostatistika.',
        requiredAssignmentId: 'asg-sci-3',
        contentMarkdown: '# 3.4 Persiapan Evaluasi\n\nPastikan seluruh protokol telah ditinjau sebelum membuka Kuis Evaluasi Akhir.',
      },
    ],
  },
];

export const EXPANDED_STARTER_MATERIALS: Record<string, Material[]> = {
  'course-bisnis-hipmi': buildCourseCurriculum(
    'course-bisnis-hipmi',
    'starter-instructor-hipmi',
    HIPMI_CHAPTERS
  ),
  'course-web-modern': buildCourseCurriculum(
    'course-web-modern',
    'starter-instructor-1',
    WEB_CHAPTERS
  ),
  'course-uiux-system': buildCourseCurriculum(
    'course-uiux-system',
    'starter-instructor-2',
    UIUX_CHAPTERS
  ),
  'course-business-data': buildCourseCurriculum(
    'course-business-data',
    'starter-instructor-3',
    BIZ_DATA_CHAPTERS
  ),
  'course-science-biotech': buildCourseCurriculum(
    'course-science-biotech',
    'starter-instructor-4',
    SCIENCE_CHAPTERS
  ),
};
