# LIK Academy — By HIPMI PT ITG

Platform Learning Management System (LMS) dan portal inkubasi kewirausahaan kampus terpadu **Lembaga Inovasi dan Kewirausahaan (LIK) Institut Teknologi Garut (ITG)** berkolaborasi dengan **HIPMI PT ITG**.

Dibangun menggunakan **React 19**, **TypeScript**, **Tailwind CSS**, **Vite (PWA)**, **Express**, **Firebase (Auth & Firestore Persistent Cache)**, dan **Google GenAI (Gemini)**.

---

## Fitur Utama

1. **Portal Publik LIK ITG & Verifikasi QR Sertifikat**
   - Halaman depan resmi berisi profil LIK ITG, visi strategis, program inkubasi, serta fitur cek keaslian sertifikat melalui kode QR.
2. **Mode Fokus Belajar & Kurikulum Berjenjang**
   - Saat membuka kelas, tampilan langsung beralih ke **Mode Fokus Belajar** layar penuh tanpa menu samping agar peserta dapat fokus belajar (`Kembali ke Menu` tersedia di kiri atas).
   - Setiap mata kuliah tersusun rapi ke dalam beberapa **Modul** (`Modul 1`, `Modul 2`, dst.) dengan penguncian berurutan: menyelesaikan sub-materi, mengumpulkan **Tugas Praktik**, lulus **Kuis Modul** dengan umpan balik instan, hingga **Ujian Komprehensif Akhir**.
3. **Jadwal Zoom & Google Meet Otomatis + Absensi**
   - Tidak ada pendaftaran terpisah untuk pertemuan daring: saat mahasiswa mendaftar mata kuliah, seluruh sesi **Zoom** dan **Google Meet** kelas tersebut otomatis terjadwal wajib.
   - Mengklik tombol **Gabung Google Meet / Zoom** langsung mencatat status **`✓ Hadir Otomatis`** beserta stempel waktu bergabung.
4. **Studio Pengajar (Dosen & Instruktur)**
   - Navigasi submenu vertikal di sidebar:
     - **Kelola Kelas**: Buat kelas baru, kelola kuota kursi peserta, dan akses cepat ke materi/soal.
     - **Bikin & Upload Materi**: Pilih/pisah modul (`Modul 1`, `Modul 2`, `+ Buat Modul Baru`), unggah berkas presentasi/dokumen (`.ppt`, `.pptx`, `.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.csv`, `.txt`, `.md`) atau tautan eksternal, serta tulis materi dengan **editor bergaya Microsoft Word** (Bold, Italic, Underline, Highlight, Warna Teks, Heading, List, Tabel, Tautan, Template Cepat, dan Pratinjau).
     - **Bikin & Kelola Soal**: Susun pertanyaan kuis dengan pemilih kunci jawaban visual (`Jadikan Kunci` / `✓ Kunci Benar`), pembahasan singkat, dan bantuan generate soal AI.
     - **Penilaian Tugas**: Tinjau kiriman tugas mahasiswa, beri nilai `0–100` beserta umpan balik, dan ekspor nilai ke CSV.
     - **Absensi Meet & Zoom**: Pantau seluruh peserta wajib di tiap sesi, klik **Sinkronkan Absensi**, ubah status (`Hadir`, `Belum Gabung`, `Alpha`), dan ekspor rekap CSV.
5. **Sertifikat Digital PDF Otomatis**
   - Sertifikat terbit otomatis saat seluruh modul, tugas, dan ujian tuntas, dapat diunduh langsung ke format **PDF** (`jspdf`) lengkap dengan QR Code verifikasi.
6. **Penyimpanan Persisten & Responsif**
   - Data akun demo/lokal disimpan otomatis di **`localStorage` + `IndexedDB`** agar tetap aman saat halaman di-refresh (`F5`), sedangkan akun terautentikasi menggunakan **Firestore `persistentLocalCache`**.
   - Sidebar desktop dapat disembunyikan/ditampilkan kapan saja, dengan tata letak responsif untuk **Desktop**, **Tablet**, dan **Mobile**.

---

## Struktur Proyek

```text
CENDIKIA-HUB-HIPMI-PT-ITG/
├── public/assets/                 # Aset statis & logo resmi LIK ITG
├── src/
│   ├── components/
│   │   ├── AdminMasterConsoleView.tsx
│   │   ├── AnalyticsView.tsx
│   │   ├── AuthModal.tsx
│   │   ├── CertificatePreviewCard.tsx
│   │   ├── CertificateVerificationSection.tsx
│   │   ├── CourseCatalogView.tsx
│   │   ├── CourseDetailView.tsx   # Ruang belajar, modul berjenjang, kuis & tugas
│   │   ├── EventsAndMeetView.tsx  # Jadwal sesi Zoom/Meet terpadu & presensi
│   │   ├── ExamScheduleView.tsx
│   │   ├── ForumView.tsx
│   │   ├── InstructorStudioView.tsx # Kelola kelas, materi Word/PPT, soal, nilai, absensi
│   │   ├── LikProfileView.tsx
│   │   ├── MarkdownContent.tsx
│   │   ├── PublicWebsitePortal.tsx
│   │   ├── RichWordEditor.tsx     # Editor materi WYSIWYG bergaya Word
│   │   ├── SessionAttendancePanel.tsx
│   │   ├── StudentDashboardView.tsx
│   │   └── StudentProfileView.tsx # Portofolio & unduhan sertifikat PDF
│   ├── data/                      # Data kurikulum modul, asesmen, akun demo
│   ├── hooks/useLmsData.ts        # State & aksi LMS, absensi otomatis, persistensi
│   ├── lib/firebase.ts            # Konfigurasi Firebase Auth & Firestore Persistent Cache
│   ├── types/lms.ts               # Definisi tipe TypeScript
│   ├── utils/
│   │   ├── certificateUtils.ts    # Generator sertifikat PDF & identifikasi QR
│   │   ├── downloadMaterial.ts    # Pengunduh lampiran materi & HTML luring
│   │   └── localPersistence.ts    # Helper penyimpanan localStorage + IndexedDB
│   └── App.tsx                    # Routing tampilan, sidebar lipat, & Mode Fokus Belajar
├── server.ts                      # Server Express + integrasi Gemini AI & Vite
├── firestore.rules                # Aturan keamanan database Firestore
├── package.json
└── .env.example
```

---

## Instalasi & Menjalankan Secara Lokal

### 1. Prasyarat
- **Node.js** versi `18+` (disarankan `20+` atau `22+`)
- **npm**

### 2. Konfigurasi Lingkungan (`.env`)
Salin berkas `.env.example` menjadi `.env` di root proyek:

```bash
cp .env.example .env
```

Isi variabel sesuai kebutuhan (untuk mode demo lokal tanpa AI eksternal, aplikasi tetap dapat dijalankan langsung):

```env
GEMINI_API_KEY="MASUKKAN_API_KEY_GEMINI_ANDA"
APP_URL="http://localhost:3000"
```

### 3. Instalasi Dependensi & Jalankan Server

```bash
# Masuk ke direktori proyek
cd CENDIKIA-HUB-HIPMI-PT-ITG

# Instal seluruh paket
npm install

# Jalankan mode pengembangan (berjalan di http://localhost:3000)
npm run dev
```

### 4. Perintah Lainnya

```bash
# Pemeriksaan tipe TypeScript
npm run lint

# Build aplikasi untuk produksi (menghasilkan folder dist/)
npm run build

# Menjalankan server produksi setelah build
npm start
```

---

## Cara Penggunaan Aplikasi

### A. Masuk ke Portal (Login Cepat Akun Demo atau Google/Email)

1. Buka aplikasi di browser (`http://localhost:3000`).
2. Klik tombol **Masuk Portal** di bagian kanan atas portal publik.
3. Anda dapat masuk menggunakan **Akun Google / Email**, atau langsung klik salah satu **Akun Demo 1-Klik** berikut untuk mencoba setiap peran:

| Peran | Nama Akun Demo | Email Demo |
| :--- | :--- | :--- |
| **Admin Master** | Rd. Reikhan (Admin Master) | `rd.reikhan@gmail.com` |
| **Dosen** | Dr. Raka Pratama, S.T., M.Kom | `dosen.raka@cendekia.ac.id` |
| **Instruktur / Mentor** | Hendra Wijaya, MBA | `mentor.hendra@hipmi-itg.id` |
| **Mahasiswa** | Fauzan Adhitia | `mahasiswa.fauzan@itg.ac.id` |
| **Pelajar** | Siti Rahmawati | `pelajar.siti@gmail.com` |

---

### B. Panduan untuk Mahasiswa & Pelajar

1. **Mendaftar Mata Kuliah**:
   - Buka menu **Mata Kuliah & Modul** (atau klik **Katalog Kelas** di dashboard).
   - Pilih kelas yang diminati, lalu klik **Daftar & Mulai Belajar**.
   - Seluruh sesi **Zoom / Google Meet** pada mata kuliah tersebut otomatis terjadwal sebagai sesi wajib Anda.
2. **Belajar di Mode Fokus Belajar**:
   - Saat membuka kelas, aplikasi otomatis masuk ke **Mode Fokus Belajar** (menu samping disembunyikan).
   - Baca materi, unduh lampiran presentasi/dokumen jika tersedia, lalu klik **Tandai Selesai** atau **Selesai & Lanjut**.
   - Pada akhir bab, kumpulkan **Tugas Praktik** (jika diwajibkan pada modul tersebut) dan kerjakan **Kuis Modul** hingga skor memenuhi syarat untuk membuka modul berikutnya.
   - Setelah seluruh modul selesai, kerjakan **Ujian Komprehensif Akhir**.
   - Untuk kembali mengakses menu utama portal, klik **Kembali ke Menu** di pojok kiri atas.
3. **Mengikuti Sesi Zoom / Google Meet & Absensi Otomatis**:
   - Buka **Event & Sesi Meet** → **Semua Sesi** / **Jadwal Kelas Saya**, atau lihat langsung pada banner jadwal di dalam halaman kelas.
   - Klik **Gabung Google Meet** atau **Gabung Zoom** untuk masuk ke pertemuan — status kehadiran Anda otomatis tercatat sebagai **`✓ Hadir Otomatis`** dan dapat dipantau di submenu **Absensi & Presensi**.
4. **Mengunduh Sertifikat PDF**:
   - Buka menu **Profil & Sertifikat** setelah menyelesaikan kelas untuk melihat pratinjau sertifikat, kode QR verifikasi, dan mengunduhnya sebagai file **PDF**.

---

### C. Panduan untuk Dosen & Instruktur

1. **Mengelola Kelas & Kuota (`Studio Instruktur & Kuota` → `Kelola Kelas`)**:
   - Klik **+ Buat Kelas Baru** untuk menerbitkan kelas baru.
   - Atur jumlah kuota peserta pada masing-masing kartu kelas atau klik **Bikin Materi** / **Bikin Soal** untuk langsung mengisi konten.
2. **Menambah & Memisahkan Materi (`Bikin & Upload Materi`)**:
   - Pilih kelas target pada dropdown atas.
   - Pada kotak **Pilih Modul**, klik **`Modul 1`**, **`Modul 2`**, dst. untuk menambah sub-materi ke modul yang sudah ada, atau klik **`+ Buat Modul Baru`** untuk memulai bab baru.
   - Isi **Judul Materi / Pertemuan**, unggah file `.ppt` / `.pptx` / `.pdf` / `.docx` / `.xlsx` (atau tempel tautan presentasi), lalu ketik penjelasan menggunakan toolbar editor bergaya Word dan klik **Terbitkan Materi ke Kelas**.
   - Untuk mengubah materi yang sudah ada, klik **Edit di Word** pada daftar **Struktur Modul** di panel kanan.
3. **Menyusun Bank Soal (`Bikin & Kelola Soal`)**:
   - Pilih kelas, ketik pertanyaan dan opsi **A–D**, lalu klik tombol **Jadikan Kunci** tepat pada jawaban yang benar hingga berubah menjadi **`✓ Kunci Benar`**.
   - Gunakan **Auto-Generate Soal AI** jika ingin mengisi draf soal otomatis.
4. **Menilai Tugas Mahasiswa (`Penilaian Tugas`)**:
   - Tinjau tautan atau file tugas yang dikumpulkan mahasiswa, masukkan nilai `0–100` serta umpan balik, klik **Simpan**, atau klik **Ekspor Nilai (CSV)** untuk mengunduh rekap nilai.
5. **Memantau & Menyinkronkan Absensi (`Absensi Meet & Zoom` atau `Event & Sesi Meet`)**:
   - Buka **Event & Sesi Meet** lalu klik **Buat Sesi Meet / Zoom** untuk menjadwalkan pertemuan baru (pilih platform `Google Meet` atau `Zoom` dan kaitkan ke mata kuliah).
   - Di tab **Absensi Meet & Zoom** (atau **Event & Sesi Meet** → **Absensi & Presensi**), pilih sesi pada dropdown, klik **Sinkronkan Absensi**, ubah status mahasiswa (`Hadir`, `Belum Gabung`, `Alpha`) bila diperlukan, atau klik **Export CSV**.

---

### D. Panduan untuk Admin Master

- Masuk dengan akun **Admin Master** (`rd.reikhan@gmail.com`) untuk mengakses **Konsol Admin Master**, memantau seluruh pengguna, mengelola undangan & peran akun, serta mengawasi kelas dan sesi pertemuan lintas pengajar.
