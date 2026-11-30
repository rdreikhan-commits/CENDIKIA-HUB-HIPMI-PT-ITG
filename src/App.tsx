import React, { useEffect, useMemo, useState } from 'react';
import { sendEmailVerification } from 'firebase/auth';
import {
  Award,
  Ban,
  BarChart3,
  Bell,
  BookOpen,
  BookPlus,
  CalendarClock,
  Check,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  QrCode,
  ShieldCheck,
  Terminal,
  Video,
  X,
} from 'lucide-react';
import { AdminMasterConsoleView } from './components/AdminMasterConsoleView';
import { AnalyticsView } from './components/AnalyticsView';
import { ApiConsoleView } from './components/ApiConsoleView';
import { AuthModal } from './components/AuthModal';
import { CertificateVerificationSection } from './components/CertificateVerificationSection';
import { CourseCatalogView } from './components/CourseCatalogView';
import { CourseDetailView } from './components/CourseDetailView';
import { EventsAndMeetView } from './components/EventsAndMeetView';
import { ExamScheduleView } from './components/ExamScheduleView';
import { ForumView } from './components/ForumView';
import { InstructorStudioView } from './components/InstructorStudioView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { PublicWebsitePortal } from './components/PublicWebsitePortal';
import { StudentDashboardView } from './components/StudentDashboardView';
import { StudentProfileView } from './components/StudentProfileView';
import { SubscriptionView } from './components/SubscriptionView';
import { useLmsData } from './hooks/useLmsData';
import { AppView, NormalizedRole, ROLE_LABELS } from './types/lms';

const VIEW_LABELS: Record<AppView, string> = {
  dashboard: 'Dashboard',
  catalog: 'Katalog Kursus',
  course_detail: 'Ruang Belajar',
  events: 'Event & Sesi Meet',
  exams: 'Jadwal Ujian',
  forum: 'Forum Diskusi',
  subscription: 'Langganan Instruktur',
  instructor_studio: 'Studio Pengajar',
  analytics: 'Analitik Pengajaran',
  api_console: 'Integrasi REST API',
  admin_console: 'Konsol Admin Master',
  profile: 'Profil & Sertifikat',
};

interface NavGroup {
  title: string;
  items: Array<{ id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }>;
}

function getNavGroupsForRole(role: NormalizedRole): NavGroup[] {
  switch (role) {
    case 'admin_master':
      return [
        {
          title: 'Administrasi Sistem',
          items: [
            { id: 'admin_console', label: 'Konsol Admin Master', icon: ShieldCheck },
            { id: 'events', label: 'Event & Sesi Meet', icon: Video },
            { id: 'analytics', label: 'Analitik Sistem', icon: BarChart3 },
          ],
        },
      ];
    case 'staff':
      return [
        {
          title: 'Portal Staf Akademik',
          items: [
            { id: 'events', label: 'Event & Sesi Meet', icon: Video },
            { id: 'exams', label: 'Operasional Ujian', icon: CalendarClock },
            { id: 'forum', label: 'Moderasi Forum', icon: MessageSquare },
            { id: 'api_console', label: 'Integrasi REST API', icon: Terminal },
          ],
        },
      ];
    case 'dosen':
      return [
        {
          title: 'Portal Dosen',
          items: [
            { id: 'instructor_studio', label: 'Studio Mata Kuliah & Kuota', icon: BookPlus },
            { id: 'events', label: 'Event & Sesi Meet', icon: Video },
            { id: 'analytics', label: 'Analitik Kelas', icon: BarChart3 },
            { id: 'exams', label: 'Jadwal Ujian', icon: CalendarClock },
            { id: 'forum', label: 'Forum Kelas', icon: MessageSquare },
            { id: 'api_console', label: 'Integrasi API Siakad', icon: Terminal },
          ],
        },
      ];
    case 'instruktur':
      return [
        {
          title: 'Portal Instruktur',
          items: [
            { id: 'instructor_studio', label: 'Studio Instruktur & Kuota', icon: BookPlus },
            { id: 'events', label: 'Event & Sesi Meet', icon: Video },
            { id: 'analytics', label: 'Analitik Performa', icon: BarChart3 },
            { id: 'subscription', label: 'Langganan Bulanan', icon: CreditCard },
            { id: 'exams', label: 'Jadwal Ujian', icon: CalendarClock },
            { id: 'forum', label: 'Forum Diskusi', icon: MessageSquare },
            { id: 'api_console', label: 'Integrasi REST API', icon: Terminal },
          ],
        },
      ];
    case 'mahasiswa':
      return [
        {
          title: 'Portal Mahasiswa',
          items: [
            { id: 'dashboard', label: 'Portal Mahasiswa', icon: LayoutDashboard },
            { id: 'catalog', label: 'Mata Kuliah & Modul', icon: BookOpen },
            { id: 'events', label: 'Event & Sesi Meet', icon: Video },
            { id: 'exams', label: 'Jadwal Ujian Kuliah', icon: CalendarClock },
            { id: 'forum', label: 'Forum Akademik', icon: MessageSquare },
            { id: 'profile', label: 'Profil & Sertifikat', icon: Award },
          ],
        },
      ];
    case 'pelajar':
    default:
      return [
        {
          title: 'Portal Pelajar',
          items: [
            { id: 'dashboard', label: 'Dashboard Pelajar', icon: LayoutDashboard },
            { id: 'catalog', label: 'Katalog Materi', icon: BookOpen },
            { id: 'events', label: 'Event & Sesi Meet', icon: Video },
            { id: 'exams', label: 'Jadwal Ujian & Kuis', icon: CalendarClock },
            { id: 'forum', label: 'Forum Pelajar', icon: MessageSquare },
            { id: 'profile', label: 'Profil & Sertifikat', icon: Award },
          ],
        },
        {
          title: 'Karier Pengajar',
          items: [{ id: 'subscription', label: 'Upgrade ke Instruktur', icon: CreditCard }],
        },
      ];
  }
}

export default function App() {
  const lms = useLmsData();
  const initialVerifyCode = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('verify')?.trim() || '';
  }, []);

  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [profileHighlightCourseId, setProfileHighlightCourseId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');
  const [notifOpen, setNotifOpen] = useState(false);
  const [verifyModalCode, setVerifyModalCode] = useState<string | null>(
    initialVerifyCode ? initialVerifyCode : null
  );

  const selectedCourse =
    lms.courses.find((c) => c.id === selectedCourseId) || lms.courses[0] || null;

  useEffect(() => {
    if (activeView === 'course_detail' && selectedCourse) {
      return lms.loadCourseMaterials(selectedCourse.id);
    }
  }, [activeView, selectedCourse?.id, lms.loadCourseMaterials]);

  const roleKey: NormalizedRole = lms.actualRole;
  const navGroups = useMemo(() => getNavGroupsForRole(roleKey), [roleKey]);

  const allowedViewIds = useMemo(() => {
    const ids = new Set<AppView>();
    navGroups.forEach((g) => g.items.forEach((item) => ids.add(item.id)));
    if (ids.has('catalog') || ids.has('instructor_studio')) ids.add('course_detail');
    return ids;
  }, [navGroups]);

  // Keep activeView strictly locked to the signed-in user's isolated portal
  useEffect(() => {
    if (!lms.user) return;
    if (!allowedViewIds.has(activeView)) {
      const firstView = navGroups[0]?.items[0]?.id || 'dashboard';
      setActiveView(firstView);
    }
  }, [lms.user, roleKey, allowedViewIds, activeView, navGroups]);

  // Close overlays smoothly on Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (notifOpen) setNotifOpen(false);
      if (mobileMenuOpen) setMobileMenuOpen(false);
      if (verifyModalCode !== null) setVerifyModalCode(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [notifOpen, mobileMenuOpen, verifyModalCode]);

  const scrollWindowTop = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openAuthModal = (mode: 'login' | 'register' = 'login') => {
    setAuthInitialMode(mode);
    setAuthModalOpen(true);
  };

  const navigateTo = (view: AppView) => {
    if (!allowedViewIds.has(view)) return;
    setActiveView(view);
    setMobileMenuOpen(false);
    setNotifOpen(false);
    scrollWindowTop();
  };

  const openCourse = (courseId: string) => {
    if (!allowedViewIds.has('course_detail')) return;
    setSelectedCourseId(courseId);
    setActiveView('course_detail');
    setMobileMenuOpen(false);
    setNotifOpen(false);
    scrollWindowTop();
  };

  const openCertificateInProfile = (courseId?: string) => {
    if (!allowedViewIds.has('profile')) return;
    setProfileHighlightCourseId(courseId || null);
    setActiveView('profile');
    setMobileMenuOpen(false);
    setNotifOpen(false);
    scrollWindowTop();
  };

  const unreadCount = lms.notifications.filter((n) => !n.read).length;

  const handleResendVerification = async () => {
    if (!lms.user) return;
    try {
      await sendEmailVerification(lms.user);
      lms.showToast('Email verifikasi telah dikirim ulang. Periksa kotak masuk Anda.');
    } catch {
      lms.showToast('Permintaan verifikasi baru saja dikirim. Tunggu sebentar sebelum mencoba lagi.');
    }
  };

  const isSuspended = Boolean(
    lms.user && lms.profile?.accountStatus === 'suspended' && !lms.isAdminMaster
  );

  // Brief hydration state before Firebase auth settles
  if (!lms.authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="text-base font-bold text-slate-900">CendekiaHub</p>
          <p className="text-xs text-slate-500">Memuat portal...</p>
        </div>
      </div>
    );
  }

  // Public Website Portal before login
  if (!lms.user) {
    return (
      <>
        <PublicWebsitePortal
          initialVerifyCode={initialVerifyCode}
          onOpenAuth={openAuthModal}
          onVerifyCertificate={lms.verifyCertificateByCode}
        />

        <AuthModal
          isOpen={authModalOpen}
          initialMode={authInitialMode}
          onClose={() => setAuthModalOpen(false)}
        />

        {lms.toastMessage && (
          <div className="fixed bottom-4 right-4 z-50 max-w-sm rounded-lg bg-slate-900 text-white px-4 py-3 text-xs font-medium shadow-lg flex items-center gap-3 print:hidden">
            <span className="leading-relaxed">{lms.toastMessage}</span>
            <button
              type="button"
              onClick={() => lms.showToast('')}
              aria-label="Tutup pemberitahuan"
              className="text-slate-400 hover:text-white shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <OfflineIndicator />
      </>
    );
  }

  const canOpenProfile = allowedViewIds.has('profile');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30 print:hidden">
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-200">
          <button
            onClick={() => navigateTo(navGroups[0]?.items[0]?.id || 'dashboard')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            CendekiaHub
          </button>
          <span className="text-[11px] font-medium text-blue-700 whitespace-nowrap">
            {ROLE_LABELS[lms.actualRole]}
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-6 overflow-y-auto">
          {navGroups.map((group) => (
            <div key={group.title}>
              <p className="px-3 text-[11px] font-semibold text-slate-400 mb-2">
                {group.title}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    activeView === item.id ||
                    (item.id === 'catalog' && activeView === 'course_detail');
                  return (
                    <button
                      key={item.id}
                      onClick={() => navigateTo(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-200">
          <div className="flex items-center justify-between gap-2">
            {canOpenProfile ? (
              <button
                onClick={() => openCertificateInProfile()}
                className="min-w-0 text-left hover:opacity-80 transition-opacity"
                title="Buka Profil & Sertifikat"
              >
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {lms.profile?.displayName || lms.user.displayName || 'Pengguna'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {ROLE_LABELS[lms.actualRole]}
                  {lms.profile?.department ? ` · ${lms.profile.department}` : ''}
                </p>
              </button>
            ) : (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {lms.profile?.displayName || lms.user.displayName || 'Pengguna'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {ROLE_LABELS[lms.actualRole]}
                  {lms.profile?.department ? ` · ${lms.profile.department}` : ''}
                </p>
              </div>
            )}
            <button
              onClick={() => void lms.logout()}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md shrink-0"
              title="Keluar akun"
              aria-label="Keluar akun"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex print:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-full bg-white h-full border-r border-slate-200 flex flex-col z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="text-lg font-bold text-slate-900">CendekiaHub</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500"
                aria-label="Tutup menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-6 overflow-y-auto">
              {navGroups.map((group) => (
                <div key={group.title}>
                  <p className="px-3 text-[11px] font-semibold text-slate-400 mb-2">
                    {group.title}
                  </p>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          onClick={() => navigateTo(item.id)}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                            activeView === item.id
                              ? 'bg-blue-50 text-blue-700'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
            <div className="p-4 border-t border-slate-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {lms.profile?.displayName || lms.user.displayName || 'Pengguna'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {ROLE_LABELS[lms.actualRole]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void lms.logout();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 print:pl-0 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline">
                Portal {ROLE_LABELS[lms.actualRole]}
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">
                {activeView === 'course_detail' && selectedCourse
                  ? selectedCourse.title
                  : VIEW_LABELS[activeView]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setVerifyModalCode('')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <QrCode className="w-3.5 h-3.5 text-blue-600" />
              Cek QR Sertifikat
            </button>

            <PWAInstallButton />

            {/* In-App Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                aria-label="Pusat notifikasi"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 text-[10px] font-mono font-bold text-white flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setNotifOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-lg p-4 z-40">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Pusat Notifikasi
                    </h3>
                    <button
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-slate-400 hover:text-slate-700"
                    >
                      Tutup
                    </button>
                  </div>

                  {lms.notifications.length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">
                      Belum ada notifikasi.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                      {lms.notifications.slice(0, 8).map((n) => (
                        <div
                          key={n.id}
                          className={`py-3 flex items-start justify-between gap-3 ${
                            n.read ? 'opacity-65' : ''
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                              {n.body}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                              {new Date(n.createdAtIso).toLocaleString('id-ID')}
                            </p>
                          </div>
                          {!n.read && (
                            <button
                              onClick={() => void lms.markNotificationRead(n.id)}
                              className="p-1 text-blue-600 hover:bg-blue-50 rounded shrink-0"
                              title="Tandai sudah dibaca"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  </div>
                </>
              )}
            </div>

            <button
              onClick={() => void lms.logout()}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap"
            >
              Keluar
            </button>
          </div>
        </header>

        {/* Email Verification Banner for unverified credential accounts */}
        {!lms.user.emailVerified && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900 print:hidden">
            <span>
              Email akun kredensial Anda belum terverifikasi. Periksa kotak masuk untuk tautan verifikasi.
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => void handleResendVerification()}
                className="font-medium underline hover:no-underline"
              >
                Kirim Ulang Tautan
              </button>
              <span aria-hidden="true">·</span>
              <button
                onClick={() => window.location.reload()}
                className="font-medium underline hover:no-underline"
              >
                Muat Ulang Status
              </button>
            </div>
          </div>
        )}

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-8 max-w-[1280px] w-full mx-auto space-y-6">
          {isSuspended ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-lg mx-auto">
              <Ban className="w-9 h-9 text-red-600 mx-auto mb-3" />
              <h1 className="text-xl font-bold text-slate-900">
                Akun Anda Sedang Ditangguhkan
              </h1>
              <p className="text-sm text-slate-600 mt-2 mb-5">
                Akses ke portal CendekiaHub untuk akun ini telah dinonaktifkan sementara oleh Admin Master. Hubungi administrator institusi Anda untuk mengaktifkan kembali.
              </p>
              <button
                onClick={() => void lms.logout()}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                Keluar dari Akun
              </button>
            </div>
          ) : (
            <>
              {activeView === 'admin_console' && lms.isAdminMaster && (
                <AdminMasterConsoleView
                  currentUserId={lms.user.uid}
                  allUsers={lms.allUsers}
                  accountInvites={lms.accountInvites}
                  courses={lms.courses}
                  courseQuotas={lms.courseQuotas}
                  onProvisionAccount={lms.provisionAccount}
                  onUpdateAccount={lms.updateAccountRoleAndStatus}
                  onDeleteInvite={lms.deleteAccountInvite}
                  onUpdateCourseQuota={lms.updateCourseQuota}
                />
              )}

              {activeView === 'dashboard' && allowedViewIds.has('dashboard') && (
                <StudentDashboardView
                  userLoggedIn={!!lms.user}
                  profile={lms.profile}
                  effectiveRole={lms.effectiveRole}
                  courses={lms.courses}
                  enrollments={lms.studentEnrollments}
                  materialsByCourse={lms.materialsByCourse}
                  attempts={lms.studentAttempts}
                  examSchedules={lms.examSchedules}
                  events={lms.events}
                  eventRegistrations={lms.eventRegistrations}
                  certificates={lms.certificates}
                  onOpenAuth={() => openAuthModal('login')}
                  onSelectCourse={openCourse}
                  onNavigateCatalog={() => navigateTo('catalog')}
                  onNavigateEvents={() => navigateTo('events')}
                  onNavigateExams={() => navigateTo('exams')}
                  onNavigateForum={() => navigateTo('forum')}
                  onNavigateSubscription={() => navigateTo('subscription')}
                  onOpenProfile={openCertificateInProfile}
                  onVerifyCode={(code) => setVerifyModalCode(code)}
                  onMarkAttending={lms.markEventAttending}
                />
              )}

              {activeView === 'catalog' && allowedViewIds.has('catalog') && (
                <CourseCatalogView
                  courses={lms.courses}
                  enrollments={lms.studentEnrollments}
                  courseQuotas={lms.courseQuotas}
                  onSelectCourse={openCourse}
                />
              )}

              {activeView === 'course_detail' &&
                allowedViewIds.has('course_detail') &&
                selectedCourse && (
                  <CourseDetailView
                    course={selectedCourse}
                    materials={lms.materialsByCourse[selectedCourse.id] || []}
                    quiz={lms.allQuizzesByCourse[selectedCourse.id]}
                    enrollment={lms.studentEnrollments.find(
                      (e) => e.courseId === selectedCourse.id
                    )}
                    quotaInfo={lms.getCourseQuotaInfo(selectedCourse)}
                    certificate={lms.certificates.find(
                      (c) => c.courseId === selectedCourse.id
                    )}
                    attempts={lms.studentAttempts}
                    events={lms.events}
                    userLoggedIn={!!lms.user}
                    onBack={() =>
                      navigateTo(
                        allowedViewIds.has('catalog') ? 'catalog' : 'instructor_studio'
                      )
                    }
                    onRequireAuth={() => openAuthModal('login')}
                    onEnroll={lms.enrollCourse}
                    onRecordMaterial={lms.recordMaterialProgress}
                    onSubmitQuiz={lms.submitQuizAttempt}
                    onOpenCertificateProfile={
                      canOpenProfile ? openCertificateInProfile : undefined
                    }
                    onNavigateEvents={() => navigateTo('events')}
                    onMarkAttending={lms.markEventAttending}
                  />
                )}

              {activeView === 'events' && allowedViewIds.has('events') && (
                <EventsAndMeetView
                  events={lms.events}
                  registrations={lms.eventRegistrations}
                  courses={lms.courses}
                  userLoggedIn={!!lms.user}
                  canManageEvents={lms.canManageExams}
                  defaultFacilitatorName={
                    lms.profile?.displayName || lms.user.displayName || ''
                  }
                  onRequireAuth={() => openAuthModal('login')}
                  onRegisterEvent={lms.registerForEvent}
                  onMarkAttending={lms.markEventAttending}
                  onSubmitFeedback={lms.submitEventFeedback}
                  onCreateEvent={lms.createEventSession}
                  onOpenCourse={
                    allowedViewIds.has('course_detail') ? openCourse : undefined
                  }
                />
              )}

              {activeView === 'exams' && allowedViewIds.has('exams') && (
                <ExamScheduleView
                  exams={lms.examSchedules}
                  courses={lms.courses}
                  privateInfo={lms.privateInfo}
                  userLoggedIn={!!lms.user}
                  isInstructor={lms.canManageExams}
                  onRequireAuth={() => openAuthModal('login')}
                  onTriggerReminder={lms.triggerExamReminder}
                  onUpdatePreferences={lms.updatePushPreferences}
                  onCreateExam={lms.createExamSchedule}
                />
              )}

              {activeView === 'forum' && allowedViewIds.has('forum') && (
                <ForumView
                  threads={lms.forumThreads}
                  repliesByThread={lms.repliesByThread}
                  courses={lms.courses}
                  currentUserId={lms.user.uid}
                  userLoggedIn={!!lms.user}
                  onRequireAuth={() => openAuthModal('login')}
                  onLoadReplies={lms.loadThreadReplies}
                  onCreateThread={lms.createForumThread}
                  onToggleUpvote={lms.toggleUpvoteThread}
                  onAddReply={lms.addForumReply}
                  onMarkBestReply={lms.markBestReply}
                />
              )}

              {activeView === 'subscription' && allowedViewIds.has('subscription') && (
                <SubscriptionView
                  subscription={lms.subscription}
                  invoices={lms.invoices}
                  userLoggedIn={!!lms.user}
                  onRequireAuth={() => openAuthModal('login')}
                  onCheckout={lms.checkoutSubscription}
                  onOpenStudio={() => navigateTo('instructor_studio')}
                />
              )}

              {activeView === 'instructor_studio' &&
                allowedViewIds.has('instructor_studio') && (
                  <InstructorStudioView
                    courses={lms.courses}
                    courseQuotas={lms.courseQuotas}
                    instructorEnrollments={lms.instructorEnrollments}
                    currentUserId={lms.user.uid}
                    effectiveRole={lms.effectiveRole}
                    isInstructor={lms.isInstructor}
                    subscription={lms.subscription}
                    onGoSubscription={() => navigateTo('subscription')}
                    onOpenCourse={openCourse}
                    onUpdateCourseQuota={lms.updateCourseQuota}
                    onAddCourseMaterial={lms.addCourseMaterial}
                    onCreateCourse={lms.createInstructorCourse}
                  />
                )}

              {activeView === 'analytics' && allowedViewIds.has('analytics') && (
                <AnalyticsView
                  courses={lms.courses}
                  enrollments={lms.allInstructorEnrollments}
                  attempts={lms.allInstructorAttempts}
                  quizzesByCourse={lms.allQuizzesByCourse}
                  effectiveRole={lms.effectiveRole}
                />
              )}

              {activeView === 'api_console' && allowedViewIds.has('api_console') && (
                <ApiConsoleView
                  apiKeys={lms.apiKeys}
                  syncLogs={lms.syncLogs}
                  userLoggedIn={!!lms.user}
                  onRequireAuth={() => openAuthModal('login')}
                  onCreateKey={lms.createApiKey}
                  onToggleKey={lms.toggleApiKey}
                  onDeleteKey={lms.deleteApiKey}
                  onRecordSyncLog={lms.recordSyncLog}
                />
              )}

              {activeView === 'profile' && allowedViewIds.has('profile') && (
                <StudentProfileView
                  userLoggedIn={!!lms.user}
                  profile={lms.profile}
                  privateInfo={lms.privateInfo}
                  effectiveRole={lms.effectiveRole}
                  courses={lms.courses}
                  enrollments={lms.studentEnrollments}
                  attempts={lms.studentAttempts}
                  certificates={lms.certificates}
                  initialSelectedCourseId={profileHighlightCourseId}
                  onOpenAuth={() => openAuthModal('login')}
                  onSelectCourse={openCourse}
                  onNavigateCatalog={() => navigateTo('catalog')}
                  onUpdateProfile={lms.updateOwnProfile}
                  onVerifyCode={(code) => setVerifyModalCode(code)}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* In-Portal QR Certificate Verification Modal */}
      {verifyModalCode !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto print:hidden">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-5 sm:p-6 space-y-4 my-8">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-500">
                Verifikasi Publik QR Sertifikat
              </span>
              <button
                type="button"
                onClick={() => setVerifyModalCode(null)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Tutup
              </button>
            </div>
            <CertificateVerificationSection
              initialCode={verifyModalCode}
              onVerifyCode={lms.verifyCertificateByCode}
              compact
            />
          </div>
        </div>
      )}

      {/* Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        initialMode={authInitialMode}
        onClose={() => setAuthModalOpen(false)}
      />

      {/* Toast Notification */}
      {lms.toastMessage && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm rounded-lg bg-slate-900 text-white px-4 py-3 text-xs font-medium shadow-lg flex items-center gap-3 print:hidden">
          <span className="leading-relaxed">{lms.toastMessage}</span>
          <button
            type="button"
            onClick={() => lms.showToast('')}
            aria-label="Tutup pemberitahuan"
            className="text-slate-400 hover:text-white shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* PWA Offline Indicator */}
      <OfflineIndicator />
    </div>
  );
}
