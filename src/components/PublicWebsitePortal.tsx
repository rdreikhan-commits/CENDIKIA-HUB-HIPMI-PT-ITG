import React, { useEffect, useRef } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  LogIn,
  QrCode,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { HERO_IMAGE_URL, STARTER_COURSES } from '../data/starterData';
import { CertificateVerificationRecord } from '../types/lms';
import { CertificateVerificationSection } from './CertificateVerificationSection';
import { CourseThumbnail } from './CourseThumbnail';
import { PWAInstallButton } from './PWAInstallButton';

interface PublicWebsitePortalProps {
  initialVerifyCode?: string;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onVerifyCertificate: (code: string) => Promise<CertificateVerificationRecord | null>;
}

const CAPABILITIES = [
  {
    num: '01.',
    title: 'Portal Khusus Per Peran',
    desc: 'Setiap akun langsung masuk ke ruang kerjanya sendiri tanpa portal yang saling bercampur—baik sebagai Pelajar, Mahasiswa, Dosen, Instruktur, Staf Akademik, maupun Admin Master.',
    icon: ShieldCheck,
  },
  {
    num: '02.',
    title: 'Pendaftaran Berbasis Kuota Kelas',
    desc: 'Setiap mata kuliah memiliki kapasitas kursi terukur secara real-time. Peserta dapat langsung masuk selama kuota masih tersedia tanpa perlu menunggu antrean persetujuan.',
    icon: UserCheck,
  },
  {
    num: '03.',
    title: 'Belajar Berurutan & Kuis Terkunci',
    desc: 'Materi harus dipelajari berurutan dari Modul 1 ke modul berikutnya. Kuis Daring baru terbuka setelah 100% modul materi selesai dipelajari.',
    icon: Lock,
  },
  {
    num: '04.',
    title: 'Sertifikat Digital & QR Publik',
    desc: 'Sertifikat resmi terbit otomatis saat seluruh modul tuntas, dilengkapi barcode QR yang dapat dipindai publik untuk memastikan keasliannya.',
    icon: QrCode,
  },
];

const ROLE_SUMMARIES = [
  {
    role: 'Pelajar & Mahasiswa',
    detail:
      'Daftar langsung ke mata kuliah sesuai ketersediaan kuota kursi, ikuti modul berurutan daring maupun unduhan luring, kerjakan kuis evaluasi, dan raih sertifikat ber-QR.',
  },
  {
    role: 'Dosen & Instruktur',
    detail:
      'Susun silabus multi-modul, atur kapasitas kuota peserta tiap kelas, kelola jadwal ujian & sesi Google Meet, pantau analitik soal, dan publikasikan kuis.',
  },
  {
    role: 'Staf Akademik & Admin Master',
    detail:
      'Atur jadwal ujian terpusat, sinkronisasi REST API dengan sistem luar, terbitkan akun peran baru, serta kendalikan kuota kelas institusi.',
  },
];

export const PublicWebsitePortal: React.FC<PublicWebsitePortalProps> = ({
  initialVerifyCode = '',
  onOpenAuth,
  onVerifyCertificate,
}) => {
  const verifySectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (initialVerifyCode.trim() && verifySectionRef.current) {
      verifySectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [initialVerifyCode]);

  const scrollToVerify = () => {
    verifySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar (Strict 3-zone header contract) */}
      <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-8">
        <div className="max-w-[1280px] mx-auto h-full flex items-center justify-between gap-4">
          <a
            href="#beranda"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            CendekiaHub
          </a>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#keunggulan" className="hover:text-slate-900 transition-colors whitespace-nowrap">
              Keunggulan
            </a>
            <a href="#alur-belajar" className="hover:text-slate-900 transition-colors whitespace-nowrap">
              Alur Belajar
            </a>
            <a href="#katalog-program" className="hover:text-slate-900 transition-colors whitespace-nowrap">
              Katalog
            </a>
            <a
              href="#verifikasi-sertifikat"
              className="hover:text-slate-900 transition-colors whitespace-nowrap"
            >
              Verifikasi Sertifikat
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              Masuk Portal
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section id="beranda" className="bg-white border-b border-slate-200">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs font-semibold text-blue-700">
                Sistem Manajemen Pembelajaran Terpadu
              </p>
              <h1
                className="font-bold text-slate-900 tracking-tight leading-[1.12]"
                style={{ fontSize: 'clamp(2.1rem, 4vw, 3.35rem)' }}
              >
                Platform Belajar Terstruktur dengan Kuota Kelas &amp; Sertifikat QR Resmi
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                CendekiaHub menyatukan distribusi materi luring, pembelajaran bertahap antar-modul, kuis daring terukur, dan verifikasi keaslian sertifikat dalam satu ekosistem yang tenang dan terpisah sesuai peran Anda.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4" />
                  Masuk / Daftar Akun
                </button>
                <button
                  type="button"
                  onClick={scrollToVerify}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <QrCode className="w-4 h-4 text-blue-600" />
                  Verifikasi QR Sertifikat
                </button>
                <PWAInstallButton />
              </div>
              <div className="pt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span>Login Kredensial &amp; Google OAuth</span>
                <span aria-hidden="true">·</span>
                <span>Notifikasi Push Ujian PWA</span>
                <span aria-hidden="true">·</span>
                <span>Integrasi REST API Eksternal</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="aspect-[16/9] lg:aspect-auto lg:h-full min-h-[260px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <CourseThumbnail
                  src={HERO_IMAGE_URL}
                  alt="Ruang pembelajaran digital CendekiaHub"
                  category="CendekiaHub LMS"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities */}
        <section id="keunggulan" className="max-w-[1280px] mx-auto px-4 sm:px-8 py-14 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-blue-700">Keunggulan Sistem</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Dirancang untuk Disiplin Akademik dan Kejelasan Peran
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Setiap alur kerja dibuat terarah—mulai dari seleksi masuk kelas hingga pengakuan sertifikat di dunia kerja.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {CAPABILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.num}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-semibold text-blue-700 tabular-nums">
                        {item.num}
                      </span>
                      <Icon className="w-4 h-4 text-slate-500" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Sequential Study Flow & Isolated Portals */}
        <section id="alur-belajar" className="bg-white border-y border-slate-200">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-semibold text-blue-700">Alur Pembelajaran Terkendali</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Dari Pemilihan Kuota Kelas hingga Sertifikat Terverifikasi QR
              </h2>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl bg-slate-50/40">
                <div className="p-4 flex items-start gap-3">
                  <span className="font-mono text-xs font-bold text-blue-700 mt-0.5">01</span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Pilih Mata Kuliah &amp; Cek Kuota Tersedia
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      Siswa memilih kelas di katalog dengan informasi sisa kursi real-time. Selama kuota masih tersedia, pendaftaran langsung aktif.
                    </p>
                  </div>
                </div>
                <div className="p-4 flex items-start gap-3">
                  <span className="font-mono text-xs font-bold text-blue-700 mt-0.5">02</span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Masuk Kelas Otomatis Sesuai Kapasitas
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      Tanpa menunggu ACC manual—kursi langsung terisi otomatis dan ruang belajar Modul 1 segera terbuka. Jika kuota penuh, pendaftaran ditutup otomatis.
                    </p>
                  </div>
                </div>
                <div className="p-4 flex items-start gap-3">
                  <span className="font-mono text-xs font-bold text-blue-700 mt-0.5">03</span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Pelajari Modul Berurutan &amp; Buka Kuis Daring
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      Modul ke-2 hanya terbuka jika Modul ke-1 selesai. Setelah seluruh modul tuntas 100%, Kuis Daring dan Sertifikat QR otomatis terbuka.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-semibold text-blue-700">Pemisahan Portal Pengguna</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Satu Akun, Satu Portal Fokus Tanpa Kebingungan
              </h2>
              <div className="space-y-3">
                {ROLE_SUMMARIES.map((item) => (
                  <div
                    key={item.role}
                    className="border border-slate-200 rounded-xl p-5 bg-white space-y-1.5"
                  >
                    <p className="text-sm font-bold text-slate-900">{item.role}</p>
                    <p className="text-sm text-slate-600 leading-relaxed">{item.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Course Catalog Preview */}
        <section id="katalog-program" className="max-w-[1280px] mx-auto px-4 sm:px-8 py-14 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs font-semibold text-blue-700">Katalog Lintas Disiplin</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Pratinjau Program &amp; Kursus Unggulan
              </h2>
              <p className="text-sm text-slate-600">
                Masuk ke portal akun Anda untuk mengajukan pendaftaran kelas dan mengakses modul lengkap.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline whitespace-nowrap shrink-0"
            >
              Masuk untuk Mendaftar Kelas
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {STARTER_COURSES.map((course) => (
              <article
                key={course.id}
                onClick={() => onOpenAuth('login')}
                className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-blue-300 hover:shadow-xs transition-all cursor-pointer"
              >
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                  <CourseThumbnail
                    src={course.thumbnailUrl}
                    alt={course.title}
                    category={course.category}
                    className="group-hover:scale-[1.02] transition-transform duration-200"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5 tabular-nums">
                      <span>{course.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.level}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.materialCount} modul</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors leading-snug">
                      {course.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-2 line-clamp-2">{course.subtitle}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 truncate">{course.instructorName}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenAuth('login');
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline whitespace-nowrap shrink-0"
                    >
                      Daftar Kelas
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Public QR Certificate Authenticity Verification */}
        <section
          id="verifikasi-sertifikat"
          ref={verifySectionRef}
          className="max-w-[1280px] mx-auto px-4 sm:px-8 pb-16"
        >
          <CertificateVerificationSection
            initialCode={initialVerifyCode}
            onVerifyCode={onVerifyCertificate}
          />
        </section>
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="bg-white border-t border-slate-200 py-10 px-4 sm:px-8">
        <div className="max-w-[1280px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-xs text-slate-600">
          <div className="space-y-2">
            <p className="text-base font-bold text-slate-900">CendekiaHub</p>
            <p className="leading-relaxed">
              Platform Learning Management System universal untuk sekolah, perguruan tinggi, dan akademi pelatihan profesional dengan kontrol persetujuan kelas serta sertifikat ber-QR resmi.
            </p>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-slate-900">Fitur Utama</p>
            <ul className="space-y-1.5">
              <li className="inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                Materi Unduhan Luring & Modul Berurutan
              </li>
              <li className="flex items-center gap-1.5">
                <ClipboardCheck className="w-3.5 h-3.5 text-slate-400" />
                Kuis Daring Terkunci & Jadwal Ujian Push PWA
              </li>
              <li className="flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-slate-400" />
                Sertifikat Digital Otomatis dengan QR Verifikasi
              </li>
            </ul>
          </div>
          <div className="space-y-3">
            <p className="font-semibold text-slate-900">Akses Portal</p>
            <p className="leading-relaxed">
              Sudah memiliki akun Pelajar, Mahasiswa, Dosen, Instruktur, atau Staf Akademik?
            </p>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Masuk ke Portal Akun
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
