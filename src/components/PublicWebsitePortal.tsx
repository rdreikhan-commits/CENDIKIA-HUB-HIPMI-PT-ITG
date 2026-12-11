import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  ExternalLink,
  Flame,
  Globe,
  GraduationCap,
  Instagram,
  Layers,
  Lock,
  LogIn,
  MapPin,
  Menu,
  PlayCircle,
  QrCode,
  Rocket,
  ShieldCheck,
  Sparkles,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import {
  LIK_CONTACT_DATA,
  LIK_HERO_DATA,
} from '../data/likProfileData';
import { HERO_IMAGE_URL, STARTER_COURSES, getInitialNewsArticles } from '../data/starterData';
import { CertificateVerificationRecord, NewsArticle } from '../types/lms';
import { CertificateVerificationSection } from './CertificateVerificationSection';
import { CourseThumbnail } from './CourseThumbnail';
import { LikProfileSections } from './LikProfileView';
import { NewsArticlesView } from './NewsArticlesView';
import { PWAInstallButton } from './PWAInstallButton';

interface PublicWebsitePortalProps {
  initialVerifyCode?: string;
  isLoggedIn?: boolean;
  newsArticles?: NewsArticle[];
  onEnterLms?: () => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onVerifyCertificate: (code: string) => Promise<CertificateVerificationRecord | null>;
}

const CENDEKIA_CAPABILITIES = [
  {
    num: '01',
    title: 'Ruang Belajar Interaktif Per Peran',
    desc: 'Masuk langsung ke workspace khusus Mahasiswa, Pelajar, Dosen, Mentor HIPMI, Staf, hingga Admin Master.',
    icon: ShieldCheck,
    accent: 'from-cyan-500 to-teal-500',
    bgSoft: 'bg-cyan-50 text-cyan-700',
  },
  {
    num: '02',
    title: 'Daftar Cepat Berbasis Kuota',
    desc: 'Pantau sisa kursi kelas inkubasi secara real-time dan gabung langsung selama kuota kelas masih tersedia.',
    icon: UserCheck,
    accent: 'from-sky-500 to-blue-600',
    bgSoft: 'bg-sky-50 text-sky-700',
  },
  {
    num: '03',
    title: 'Modul Berjenjang, Tugas & Kuis Bab',
    desc: 'Materi disusun step-by-step lengkap dengan tugas praktik, kuis evaluasi per bab, dan Ujian Komprehensif Akhir.',
    icon: Lock,
    accent: 'from-amber-400 to-orange-500',
    bgSoft: 'bg-amber-50 text-amber-700',
  },
  {
    num: '04',
    title: 'Sertifikat PDF & QR Resmi',
    desc: 'Unduh sertifikat kompetensi berformat PDF lengkap dengan skor evaluasi, predikat, dan kode QR terverifikasi.',
    icon: QrCode,
    accent: 'from-emerald-500 to-teal-600',
    bgSoft: 'bg-emerald-50 text-emerald-700',
  },
];

const RUANGGURU_DOCK_ITEMS = [
  {
    label: 'Ruang Belajar',
    sub: 'Portal LIK Academy',
    icon: PlayCircle,
    bg: 'bg-gradient-to-br from-[#0FA3B1] to-[#0B7285]',
    ring: 'ring-cyan-100',
    target: 'cendekiahub',
  },
  {
    label: 'Katalog Kelas',
    sub: '5 Program Pilihan',
    icon: BookOpen,
    bg: 'bg-gradient-to-br from-sky-500 to-blue-600',
    ring: 'ring-sky-100',
    target: 'katalog-program',
  },
  {
    label: 'Program Inkubasi',
    sub: 'P2MW, WMK & MBKM',
    icon: Rocket,
    bg: 'bg-gradient-to-br from-[#FF8A00] to-[#FF5E1A]',
    ring: 'ring-orange-100',
    target: 'layanan-program',
  },
  {
    label: 'Alur Tenant',
    sub: '4 Tahap Mentoring',
    icon: GraduationCap,
    bg: 'bg-gradient-to-br from-violet-500 to-indigo-600',
    ring: 'ring-violet-100',
    target: 'alur-pendaftaran',
  },
  {
    label: 'Cek QR Sertifikat',
    sub: 'Validasi Keaslian',
    icon: QrCode,
    bg: 'bg-gradient-to-br from-emerald-500 to-teal-600',
    ring: 'ring-emerald-100',
    target: 'verifikasi-sertifikat',
  },
];

export const PublicWebsitePortal: React.FC<PublicWebsitePortalProps> = ({
  initialVerifyCode = '',
  isLoggedIn = false,
  newsArticles,
  onEnterLms,
  onOpenAuth,
  onVerifyCertificate,
}) => {
  const verifySectionRef = useRef<HTMLElement | null>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [cendekiaMenuOpen, setCendekiaMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');

  const categories = useMemo(() => {
    const set = new Set<string>(['Semua']);
    STARTER_COURSES.forEach((c) => set.add(c.category));
    return Array.from(set);
  }, []);

  const visibleCourses = useMemo(() => {
    if (selectedCategory === 'Semua') return STARTER_COURSES;
    return STARTER_COURSES.filter((c) => c.category === selectedCategory);
  }, [selectedCategory]);

  useEffect(() => {
    if (initialVerifyCode.trim() && verifySectionRef.current) {
      verifySectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [initialVerifyCode]);

  const scrollToSection = (sectionId: string) => {
    setProfileMenuOpen(false);
    setCendekiaMenuOpen(false);
    setMobileMenuOpen(false);
    if (typeof document !== 'undefined') {
      const el = document.getElementById(sectionId);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleOpenCendekiaPortal = (mode: 'login' | 'register' = 'login') => {
    setProfileMenuOpen(false);
    setCendekiaMenuOpen(false);
    setMobileMenuOpen(false);
    if (isLoggedIn && onEnterLms) {
      onEnterLms();
      return;
    }
    onOpenAuth(mode);
  };

  return (
    <div className="min-h-screen bg-[#F3FAFB] text-slate-900 flex flex-col">
      {/* Top Bar — Ruangguru-Style Clean Sticky Header */}
      <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-teal-100 shadow-2xs px-4 sm:px-6">
        <div className="max-w-[1280px] mx-auto h-full flex items-center justify-between gap-2 sm:gap-3">
          {/* Brand: LIK ITG × LIK Academy */}
          <a
            href="#beranda"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('beranda');
            }}
            className="flex items-center gap-2.5 shrink-0"
          >
            <img
              src="/assets/logo-lik-itg.png"
              alt="Lembaga Inovasi dan Kewirausahaan ITG"
              className="h-8 sm:h-9 w-auto object-contain"
            />
            <div className="hidden sm:block pl-2.5 border-l border-slate-200">
              <span className="block text-sm font-extrabold tracking-tight text-[#084C61] leading-none">
                LIK Academy
              </span>
              <span className="block text-[10px] font-bold text-[#0FA3B1] mt-0.5 leading-none">
                Ruang Belajar Digital
              </span>
            </div>
          </a>

          {/* Primary Navigation Menu */}
          <nav className="hidden lg:flex items-center gap-3 xl:gap-5 text-[13px] xl:text-sm font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => scrollToSection('beranda')}
              className="hover:text-[#0B7285] transition-colors whitespace-nowrap"
            >
              Beranda
            </button>

            {/* Menu Profil LIK Dropdown */}
            <div
              className="relative"
              onMouseLeave={() => setProfileMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((v) => !v);
                  setCendekiaMenuOpen(false);
                }}
                onMouseEnter={() => {
                  setProfileMenuOpen(true);
                  setCendekiaMenuOpen(false);
                }}
                className="inline-flex items-center gap-1.5 hover:text-[#0B7285] transition-colors whitespace-nowrap py-2"
              >
                <Building2 className="w-3.5 h-3.5 text-[#0FA3B1]" />
                <span>Profil LIK</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileMenuOpen && (
                <div className="absolute left-0 top-full w-64 rounded-2xl bg-white border border-teal-100 shadow-xl p-2 z-40">
                  <button
                    type="button"
                    onClick={() => scrollToSection('profil-lik')}
                    className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 hover:bg-cyan-50 hover:text-[#084C61] transition-colors"
                  >
                    <p className="font-bold">Tentang Kami (Mengenal LIK ITG)</p>
                    <p className="text-[11px] text-slate-500">Profil strategis &amp; statistik mitra</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('visi-sasaran')}
                    className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 hover:bg-cyan-50 hover:text-[#084C61] transition-colors"
                  >
                    <p className="font-bold">Visi 2030 &amp; Sasaran Strategis</p>
                    <p className="text-[11px] text-slate-500">Arah hilirisasi &amp; tata kelola bisnis</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('kontak-resmi')}
                    className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 hover:bg-cyan-50 hover:text-[#084C61] transition-colors"
                  >
                    <p className="font-bold">Kontak &amp; Alamat Kampus ITG</p>
                    <p className="text-[11px] text-slate-500">Garut, lik.itg.ac.id &amp; @lik_itg</p>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => scrollToSection('layanan-program')}
              className="hover:text-[#0B7285] transition-colors whitespace-nowrap"
            >
              Program
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('alur-pendaftaran')}
              className="hover:text-[#0B7285] transition-colors whitespace-nowrap"
            >
              Tenant
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('berita-prestasi')}
              className="hover:text-[#0B7285] transition-colors whitespace-nowrap"
            >
              Berita
            </button>

            {/* Menu LIK Academy LMS Dropdown */}
            <div
              className="relative"
              onMouseLeave={() => setCendekiaMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => {
                  setCendekiaMenuOpen((v) => !v);
                  setProfileMenuOpen(false);
                }}
                onMouseEnter={() => {
                  setCendekiaMenuOpen(true);
                  setProfileMenuOpen(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 border border-cyan-200 px-3.5 py-1.5 text-xs font-bold text-[#084C61] hover:bg-cyan-100 transition-colors whitespace-nowrap"
              >
                <Layers className="w-3.5 h-3.5 text-[#0FA3B1]" />
                <span>Produk Belajar</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#0FA3B1]" />
              </button>

              {cendekiaMenuOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-68 rounded-2xl bg-white border border-teal-100 shadow-xl p-2 z-40">
                  <button
                    type="button"
                    onClick={() => handleOpenCendekiaPortal('login')}
                    className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium text-white bg-gradient-to-r from-[#084C61] to-[#0FA3B1] hover:brightness-105 transition-all"
                  >
                    <p className="font-bold flex items-center gap-1.5">
                      <LogIn className="w-3.5 h-3.5 text-[#FFE066]" />
                      {isLoggedIn ? 'Buka Ruang Belajar LIK Academy' : 'Masuk Portal LIK Academy'}
                    </p>
                    <p className="text-[11px] text-cyan-100 mt-0.5">
                      By HIPMI PT ITG · Modul, Kuis &amp; AI Mentor
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('katalog-program')}
                    className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 hover:bg-cyan-50 transition-colors mt-1"
                  >
                    <p className="font-bold text-slate-900">Katalog Kelas &amp; Modul Daring</p>
                    <p className="text-[11px] text-slate-500">Kurikulum pembelajaran By HIPMI PT ITG</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('verifikasi-sertifikat')}
                    className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 hover:bg-cyan-50 transition-colors"
                  >
                    <p className="font-bold text-slate-900">Verifikasi QR Sertifikat</p>
                    <p className="text-[11px] text-slate-500">Cek keaslian sertifikat lulusan</p>
                  </button>
                </div>
              )}
            </div>
          </nav>

          {/* Right CTA & Mobile Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenCendekiaPortal('login')}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] px-4 sm:px-5 py-2 text-xs font-bold text-white hover:brightness-105 shadow-sm shadow-orange-500/20 transition-all whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{isLoggedIn ? 'Buka Ruang Belajar' : 'Masuk / Daftar'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden absolute left-0 right-0 top-16 bg-white border-b border-teal-100 shadow-xl px-4 py-4 space-y-2 z-40">
            <button
              type="button"
              onClick={() => scrollToSection('beranda')}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-cyan-50"
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('profil-lik')}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-cyan-50"
            >
              Profil LIK — Tentang Kami
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('visi-sasaran')}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-cyan-50"
            >
              Visi 2030 &amp; Sasaran Strategis
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('layanan-program')}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-cyan-50"
            >
              Layanan &amp; Program Unggulan
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('alur-pendaftaran')}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-cyan-50"
            >
              Alur Pendaftaran Tenant
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('katalog-program')}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-bold text-[#084C61] bg-cyan-50 hover:bg-cyan-100"
            >
              Katalog Kelas LIK Academy (By HIPMI PT ITG)
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('berita-prestasi')}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-cyan-50"
            >
              Berita &amp; Prestasi
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('verifikasi-sertifikat')}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-cyan-50"
            >
              Verifikasi QR Sertifikat
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* 1. Ruangguru-Style Vibrant Gradient Hero Banner */}
        <section
          id="beranda"
          className="relative overflow-hidden bg-gradient-to-br from-[#064E63] via-[#0B8391] to-[#14B8A6] text-white pb-16 pt-10 lg:pb-20 lg:pt-14"
        >
          {/* Decorative Ruangguru-like geometric glow accents */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-white/10 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-10 h-64 w-64 rounded-full bg-[#FFE066]/15 blur-2xl"
          />

          <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
              <h1
                className="font-extrabold text-white tracking-tight leading-[1.12]"
                style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.25rem)' }}
              >
                {LIK_HERO_DATA.headline}
              </h1>

              <p className="text-base text-cyan-50/95 leading-relaxed max-w-xl">
                {LIK_HERO_DATA.subheadline}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleOpenCendekiaPortal('register')}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] px-6 py-3.5 text-sm font-extrabold text-white hover:brightness-105 shadow-lg shadow-orange-950/20 transition-all whitespace-nowrap"
                >
                  <Rocket className="w-4 h-4" />
                  {LIK_HERO_DATA.primaryCta}
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('katalog-program')}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-extrabold text-[#064E63] hover:bg-cyan-50 shadow-md transition-colors whitespace-nowrap"
                >
                  <PlayCircle className="w-4 h-4 text-[#0FA3B1]" />
                  Jelajahi Kelas Belajar
                </button>
              </div>

              {/* Trust Badges ala EdTech */}
              <div className="pt-2 flex flex-wrap items-center gap-3 text-xs font-semibold text-cyan-50">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 backdrop-blur-xs">
                  <Star className="w-3.5 h-3.5 text-[#FFE066] fill-[#FFE066]" />
                  Modul Terstruktur + Kuis Bab
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 backdrop-blur-xs">
                  <Award className="w-3.5 h-3.5 text-[#FFE066]" />
                  Sertifikat PDF &amp; QR Resmi
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 backdrop-blur-xs">
                  <Flame className="w-3.5 h-3.5 text-[#FF9F1C]" />
                  Mentor HIPMI &amp; AI 24/7
                </span>
              </div>
            </div>

            {/* Right Floating Visual Showcase Card */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl bg-white/95 p-3 shadow-2xl border border-white/60 relative">
                <div className="aspect-[16/10] rounded-2xl overflow-hidden bg-slate-100 relative">
                  <CourseThumbnail
                    src={HERO_IMAGE_URL}
                    alt="Ekosistem Inkubasi Bisnis dan Pembelajaran Digital LIK Academy"
                    category="LIK Academy"
                  />
                  {/* Floating Corner Badge */}
                  <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#064E63]/90 backdrop-blur-xs px-3 py-1 text-[11px] font-bold text-white shadow-sm">
                    <Sparkles className="w-3 h-3 text-[#FFE066]" />
                    <span>Kurikulum Inkubasi &amp; Karier</span>
                  </div>
                </div>

                {/* Bottom Floating Highlight Bar inside showcase */}
                <div className="mt-3 grid grid-cols-3 gap-2 text-slate-900">
                  <div className="rounded-2xl bg-cyan-50 px-3 py-2.5 text-center">
                    <p className="text-sm font-extrabold text-[#084C61] tabular-nums">5+</p>
                    <p className="text-[11px] font-semibold text-slate-600">Kelas Pilihan</p>
                  </div>
                  <div className="rounded-2xl bg-amber-50 px-3 py-2.5 text-center">
                    <p className="text-sm font-extrabold text-amber-700 tabular-nums">35+ Bab</p>
                    <p className="text-[11px] font-semibold text-slate-600">Modul &amp; Kuis</p>
                  </div>
                  <div className="rounded-2xl bg-emerald-50 px-3 py-2.5 text-center">
                    <p className="text-sm font-extrabold text-emerald-700">PDF + QR</p>
                    <p className="text-[11px] font-semibold text-slate-600">Sertifikat Resmi</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Floating Ruangguru Quick-Access Product Dock */}
        <section className="relative z-20 -mt-9 max-w-[1160px] mx-auto px-4 sm:px-8">
          <div className="rounded-3xl bg-white border border-teal-100 shadow-xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#084C61] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FF7A00]" />
                Pilih Jalur Belajarmu Hari Ini
              </p>
              <span className="text-[11px] font-semibold text-slate-500">
                Akses cepat modul, inkubasi bisnis, dan verifikasi sertifikat
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {RUANGGURU_DOCK_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => scrollToSection(item.target)}
                    className="group flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 text-left hover:bg-white hover:border-teal-200 hover:shadow-md transition-all"
                  >
                    <div
                      className={`w-11 h-11 rounded-2xl ${item.bg} ring-4 ${item.ring} text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 truncate group-hover:text-[#0B7285]">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">{item.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 2. Platform Pembelajaran LIK Academy & Katalog Bergaya Ruangguru */}
        <section id="cendekiahub" className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-14 pb-10 space-y-10">
          {/* Promo / Ecosystem Banner */}
          <div className="relative overflow-hidden bg-gradient-to-r from-[#084C61] via-[#0B7285] to-[#0FA3B1] rounded-3xl p-6 sm:p-8 lg:p-10 text-white shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE066] text-[#064E63] text-xs font-extrabold">
                <Layers className="w-3.5 h-3.5" />
                <span>Spesial Untuk Mahasiswa &amp; Tenant</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                LIK Academy — Ruang Belajar Digital &amp; Inkubasi Bisnis
              </h2>
              <p className="text-sm sm:text-base text-cyan-50/95 leading-relaxed">
                Belajar terstruktur dari nol hingga pitching: setiap modul dilengkapi materi interaktif, pengumpulan tugas praktik, <strong className="text-[#FFE066]">Kuis Evaluasi per Modul</strong> dengan pembahasan instan, serta <strong className="text-[#FFE066]">Ujian Komprehensif Akhir</strong> untuk meraih sertifikat PDF ber-QR.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0 relative z-10">
              <button
                type="button"
                onClick={() => handleOpenCendekiaPortal('login')}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] px-6 py-3.5 text-sm font-extrabold text-white hover:brightness-105 transition-all shadow-lg whitespace-nowrap"
              >
                <LogIn className="w-4 h-4" />
                {isLoggedIn ? 'Masuk Ruang Belajar' : 'Mulai Belajar Gratis'}
              </button>
              <PWAInstallButton />
            </div>
          </div>

          {/* 4 Pilar Sistem Belajar LIK Academy */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {CENDEKIA_CAPABILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.num}
                  className="bg-white border border-teal-100/80 rounded-3xl p-5 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-3"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div
                        className={`w-10 h-10 rounded-2xl bg-gradient-to-br ${item.accent} text-white flex items-center justify-center shadow-xs`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${item.bgSoft}`}>
                        Pilar {item.num}
                      </span>
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900">{item.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Katalog Kelas Pilihan Bergaya Ruangguru + Filter Kategori */}
          <div id="katalog-program" className="space-y-6 pt-2">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 text-amber-800 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider">
                  <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                  Katalog Kelas Unggulan
                </span>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Pilih Kelas &amp; Modul Favoritmu
                </h3>
                <p className="text-sm text-slate-600">
                  Klik kelas untuk masuk ke ruang belajar interaktif dengan video materi, kuis bab, dan AI Mentor.
                </p>
              </div>

              {/* Filter Pill Tabs */}
              <div className="flex flex-wrap items-center gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-full px-4 py-2 text-xs font-bold transition-all whitespace-nowrap ${
                      selectedCategory === cat
                        ? 'bg-[#0B7285] text-white shadow-sm'
                        : 'bg-white text-slate-600 border border-slate-200 hover:border-teal-300 hover:text-[#084C61]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleCourses.map((course, idx) => (
                <article
                  key={course.id}
                  onClick={() => handleOpenCendekiaPortal('login')}
                  className="group bg-white border border-teal-100 rounded-3xl overflow-hidden flex flex-col shadow-xs hover:shadow-xl hover:-translate-y-1 hover:border-[#0FA3B1] transition-all cursor-pointer"
                >
                  <div className="aspect-[16/10] bg-slate-100 overflow-hidden relative">
                    <CourseThumbnail
                      src={course.thumbnailUrl}
                      alt={course.title}
                      category={course.category}
                      className="group-hover:scale-105 transition-transform duration-300"
                    />
                    {/* Category Badge */}
                    <span className="absolute top-3 left-3 rounded-full bg-white/95 backdrop-blur-xs px-3 py-1 text-[11px] font-extrabold text-[#084C61] shadow-xs">
                      {course.category}
                    </span>
                    {/* Popular / Feature Tag */}
                    <span
                      className={`absolute top-3 right-3 rounded-full px-3 py-1 text-[11px] font-extrabold shadow-xs ${
                        idx === 0
                          ? 'bg-[#FFE066] text-[#064E63]'
                          : 'bg-[#084C61]/85 text-white backdrop-blur-xs'
                      }`}
                    >
                      {idx === 0 ? '★ Kelas Unggulan' : `${course.materialCount} Bagian`}
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs mb-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-cyan-50 text-[#0B7285] px-2.5 py-0.5 font-bold">
                          Level {course.level}
                        </span>
                        <span className="inline-flex items-center gap-1 text-amber-500 font-bold tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          4.9
                        </span>
                      </div>

                      <h4 className="text-base font-extrabold text-slate-900 group-hover:text-[#0B7285] transition-colors leading-snug">
                        {course.title}
                      </h4>
                      <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                        {course.subtitle}
                      </p>

                      {/* Mini Feature Chips */}
                      <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-bold text-slate-600">
                        <span className="rounded-lg bg-slate-100 px-2 py-1">
                          {course.materialCount} Materi
                        </span>
                        <span className="rounded-lg bg-slate-100 px-2 py-1">Kuis Tiap Modul</span>
                        <span className="rounded-lg bg-emerald-50 text-emerald-700 px-2 py-1">
                          Sertifikat PDF
                        </span>
                      </div>
                    </div>

                    <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500 truncate">
                        {course.instructorName}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0FA3B1] to-[#0B7285] px-4 py-1.5 text-xs font-bold text-white shadow-xs group-hover:from-[#FF7A00] group-hover:to-[#FF9F1C] transition-all whitespace-nowrap shrink-0">
                        Mulai Belajar
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Profil LIK ITG (Tentang Kami, Visi 2030, Layanan & Alur Tenant) */}
        <LikProfileSections
          onRegisterIncubation={() => handleOpenCendekiaPortal('register')}
          onExploreCendekiaHub={() => scrollToSection('cendekiahub')}
        />

        {/* 3.5 Berita, Info & Prestasi Juara */}
        <section
          id="berita-prestasi"
          className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12"
        >
          <NewsArticlesView
            articles={newsArticles && newsArticles.length > 0 ? newsArticles : getInitialNewsArticles()}
            compactPublic
          />
        </section>

        {/* 4. Verifikasi Keaslian Sertifikat Publik */}
        <section
          id="verifikasi-sertifikat"
          ref={verifySectionRef}
          className="max-w-[1280px] mx-auto px-4 sm:px-8 py-14"
        >
          <CertificateVerificationSection
            initialCode={initialVerifyCode}
            onVerifyCode={onVerifyCertificate}
          />
        </section>
      </main>

      {/* Footer Bergaya EdTech Modern LIK ITG × LIK Academy */}
      <footer id="kontak-resmi" className="bg-[#064E63] text-cyan-50 py-12 px-4 sm:px-8">
        <div className="max-w-[1280px] mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 text-xs">
          <div className="md:col-span-5 space-y-3">
            <div className="inline-flex items-center gap-3 rounded-2xl bg-white px-3.5 py-2">
              <img
                src="/assets/logo-lik-itg.png"
                alt="Logo Lembaga Inovasi dan Kewirausahaan ITG"
                className="h-8 w-auto object-contain"
              />
            </div>
            <p className="text-sm font-extrabold text-white">{LIK_CONTACT_DATA.institutionName}</p>
            <p className="leading-relaxed flex items-start gap-2 text-cyan-100">
              <MapPin className="w-4 h-4 text-[#FFE066] shrink-0 mt-0.5" />
              <span>{LIK_CONTACT_DATA.address}</span>
            </p>
          </div>

          <div className="md:col-span-4 space-y-3">
            <p className="font-extrabold text-[#FFE066] uppercase tracking-wider text-[11px]">
              Tautan Resmi &amp; Media Sosial
            </p>
            <ul className="space-y-2">
              <li>
                <a
                  href={LIK_CONTACT_DATA.likWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-cyan-50 hover:text-[#FFE066] font-semibold"
                >
                  <Globe className="w-3.5 h-3.5 text-[#FFE066]" />
                  Website Resmi: {LIK_CONTACT_DATA.likWebsiteLabel}
                  <ExternalLink className="w-3 h-3 text-cyan-200" />
                </a>
              </li>
              <li>
                <a
                  href={LIK_CONTACT_DATA.campusWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-cyan-50 hover:text-[#FFE066] font-semibold"
                >
                  <Building2 className="w-3.5 h-3.5 text-emerald-300" />
                  Website Kampus: {LIK_CONTACT_DATA.campusWebsiteLabel}
                  <ExternalLink className="w-3 h-3 text-cyan-200" />
                </a>
              </li>
              <li>
                <a
                  href={LIK_CONTACT_DATA.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-cyan-50 hover:text-[#FFE066] font-semibold"
                >
                  <Instagram className="w-3.5 h-3.5 text-pink-300" />
                  Instagram: {LIK_CONTACT_DATA.instagramHandle}
                  <ExternalLink className="w-3 h-3 text-cyan-200" />
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="font-extrabold text-[#FFE066] uppercase tracking-wider text-[11px]">
              LIK Academy · By HIPMI PT ITG
            </p>
            <ul className="space-y-1.5 text-cyan-100">
              <li className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#FFE066]" />
                Modul Inkubasi &amp; AI Mentor
              </li>
              <li className="flex items-center gap-1.5">
                <ClipboardCheck className="w-3.5 h-3.5 text-[#FFE066]" />
                Kuis Per Modul &amp; Sertifikat PDF
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#FFE066]" />
                Verifikasi Publik Kode QR
              </li>
            </ul>
            <button
              type="button"
              onClick={() => handleOpenCendekiaPortal('login')}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] px-5 py-2.5 text-xs font-extrabold text-white hover:brightness-105 transition-all shadow-md"
            >
              <LogIn className="w-3.5 h-3.5" />
              {isLoggedIn ? 'Buka LIK Academy' : 'Masuk Portal LIK Academy'}
            </button>
          </div>
        </div>

        {/* Credit Bar Paling Bawah */}
        <div className="max-w-[1280px] mx-auto mt-10 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-cyan-100">
          <span>{LIK_CONTACT_DATA.institutionName}</span>
          <span className="font-extrabold text-[#FFE066]">
            LIK Academy · By HIPMI PT ITG
          </span>
        </div>
      </footer>
    </div>
  );
};
