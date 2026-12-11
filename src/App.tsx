import React, { useEffect, useMemo, useState } from 'react';
import { sendEmailVerification } from 'firebase/auth';
import {
  ArrowLeft,
  Award,
  Ban,
  BarChart3,
  Bell,
  BookOpen,
  BookPlus,
  Building2,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck,
  User,
  Video,
  X,
} from 'lucide-react';
import { AdminMasterConsoleView } from './components/AdminMasterConsoleView';
import { AnalyticsView } from './components/AnalyticsView';
import { AuthModal } from './components/AuthModal';
import { CertificateVerificationSection } from './components/CertificateVerificationSection';
import { CourseCatalogView } from './components/CourseCatalogView';
import { CourseDetailView } from './components/CourseDetailView';
import {
  EVENT_SIDEBAR_OPTIONS,
  EventsAndMeetView,
  EventSidebarFilter,
} from './components/EventsAndMeetView';
import { ExamScheduleView } from './components/ExamScheduleView';
import { ForumView } from './components/ForumView';
import {
  InstructorStudioView,
  STUDIO_SIDEBAR_OPTIONS,
  StudioTabId,
} from './components/InstructorStudioView';
import { LikProfileView } from './components/LikProfileView';
import { NewsArticlesView } from './components/NewsArticlesView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { PublicWebsitePortal } from './components/PublicWebsitePortal';
import { StudentDashboardView } from './components/StudentDashboardView';
import { StudentProfileView } from './components/StudentProfileView';
import { useLmsData } from './hooks/useLmsData';
import { AppView, NormalizedRole, ROLE_LABELS } from './types/lms';

const VIEW_LABELS: Record<AppView, string> = {
  lik_profile: 'Profil LIK ITG',
  dashboard: 'Dashboard',
  catalog: 'Katalog Kursus',
  course_detail: 'Ruang Belajar',
  events: 'Event & Sesi Meet',
  exams: 'Jadwal Ujian',
  forum: 'Forum Diskusi',
  news: 'Berita & Prestasi',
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
            { id: 'news', label: 'Berita & Prestasi', icon: Newspaper },
            { id: 'events', label: 'Event & Sesi Meet', icon: Video },
            { id: 'analytics', label: 'Analitik Sistem', icon: BarChart3 },
          ],
        },
      ];
    case 'dosen':
      return [
        {
          title: 'Portal Dosen',
          items: [
            { id: 'instructor_studio', label: 'Studio Mata Kuliah & Kuota', icon: BookPlus },
            { id: 'news', label: 'Berita & Prestasi', icon: Newspaper },
            { id: 'events', label: 'Event & Sesi Meet', icon: Video },
            { id: 'analytics', label: 'Analitik Kelas', icon: BarChart3 },
            { id: 'exams', label: 'Jadwal Ujian', icon: CalendarClock },
            { id: 'forum', label: 'Forum Kelas', icon: MessageSquare },
          ],
        },
      ];
    case 'instruktur':
      return [
        {
          title: 'Portal Instruktur',
          items: [
            { id: 'instructor_studio', label: 'Studio Instruktur & Kuota', icon: BookPlus },
            { id: 'news', label: 'Berita & Prestasi', icon: Newspaper },
            { id: 'events', label: 'Event & Sesi Meet', icon: Video },
            { id: 'analytics', label: 'Analitik Performa', icon: BarChart3 },
            { id: 'exams', label: 'Jadwal Ujian', icon: CalendarClock },
            { id: 'forum', label: 'Forum Diskusi', icon: MessageSquare },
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
            { id: 'news', label: 'Berita & Prestasi', icon: Newspaper },
            { id: 'events', label: 'Event & Sesi Meet', icon: Video },
            { id: 'exams', label: 'Jadwal Ujian Kuliah', icon: CalendarClock },
            { id: 'forum', label: 'Forum Akademik', icon: MessageSquare },
            { id: 'profile', label: 'Profil & Sertifikat', icon: Award },
          ],
        },
      ];
    case 'staff':
    case 'pelajar':
    default:
      return [
        {
          title: 'Portal Pelajar',
          items: [
            { id: 'dashboard', label: 'Dashboard Pelajar', icon: LayoutDashboard },
            { id: 'catalog', label: 'Katalog Materi', icon: BookOpen },
            { id: 'news', label: 'Berita & Prestasi', icon: Newspaper },
            { id: 'events', label: 'Event & Sesi Meet', icon: Video },
            { id: 'exams', label: 'Jadwal Ujian & Kuis', icon: CalendarClock },
            { id: 'forum', label: 'Forum Pelajar', icon: MessageSquare },
            { id: 'profile', label: 'Profil & Sertifikat', icon: Award },
          ],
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

  const initialNavState = useMemo(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem('lik_academy_nav_v1');
      return raw
        ? (JSON.parse(raw) as {
            activeView?: AppView;
            selectedCourseId?: string | null;
            studioTab?: StudioTabId;
            eventScope?: EventSidebarFilter;
            desktopSidebarOpen?: boolean;
          })
        : null;
    } catch {
      return null;
    }
  }, []);

  const [activeView, setActiveView] = useState<AppView>(
    initialNavState?.activeView || 'dashboard'
  );
  const [eventScope, setEventScope] = useState<EventSidebarFilter>(
    initialNavState?.eventScope || 'all'
  );
  const [eventsMenuExpanded, setEventsMenuExpanded] = useState(
    initialNavState?.activeView === 'events'
  );
  const [studioTab, setStudioTab] = useState<StudioTabId>(
    initialNavState?.studioTab || 'courses_quota'
  );
  const [studioMenuExpanded, setStudioMenuExpanded] = useState(true);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(
    initialNavState?.desktopSidebarOpen ?? true
  );
  const [collapsedNavGroups, setCollapsedNavGroups] = useState<Record<string, boolean>>({});
  const toggleNavGroup = (title: string) =>
    setCollapsedNavGroups((prev) => ({ ...prev, [title]: !prev[title] }));
  const [showLikPublicHome, setShowLikPublicHome] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(
    initialNavState?.selectedCourseId || null
  );
  const [courseReturnView, setCourseReturnView] = useState<AppView>('catalog');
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
    if (!lms.user || typeof window === 'undefined') return;
    try {
      localStorage.setItem(
        'lik_academy_nav_v1',
        JSON.stringify({
          activeView,
          selectedCourseId,
          studioTab,
          eventScope,
          desktopSidebarOpen,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [lms.user, activeView, selectedCourseId, studioTab, eventScope, desktopSidebarOpen]);

  useEffect(() => {
    if (activeView === 'course_detail' && selectedCourse) {
      return lms.loadCourseMaterials(selectedCourse.id);
    }
  }, [activeView, selectedCourse?.id, lms.loadCourseMaterials]);

  const roleKey: NormalizedRole = lms.actualRole;
  const navGroups = useMemo(
    () => [
      ...getNavGroupsForRole(roleKey),
      {
        title: 'Kolaborasi LIK ITG',
        items: [{ id: 'lik_profile' as AppView, label: 'Profil LIK ITG', icon: Building2 }],
      },
    ],
    [roleKey]
  );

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
    if (activeView !== 'course_detail') {
      setCourseReturnView(activeView);
    }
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
          <p className="text-base font-bold text-slate-900">LIK Academy</p>
          <p className="text-xs text-slate-500">By HIPMI PT ITG · Memuat portal...</p>
        </div>
      </div>
    );
  }

  // Public Website Portal before login (or when viewing LIK ITG main portal)
  if (!lms.user || showLikPublicHome) {
    return (
      <>
        <PublicWebsitePortal
          initialVerifyCode={initialVerifyCode}
          isLoggedIn={!!lms.user}
          newsArticles={lms.newsArticles}
          onEnterLms={() => {
            setShowLikPublicHome(false);
            scrollWindowTop();
          }}
          onOpenAuth={openAuthModal}
          onVerifyCertificate={lms.verifyCertificateByCode}
        />

        <AuthModal
          isOpen={authModalOpen}
          initialMode={authInitialMode}
          onClose={() => setAuthModalOpen(false)}
          onLoginMock={lms.loginAsMockUser}
        />

        {lms.toastMessage && (
          <div className="fixed top-20 right-4 z-50 max-w-sm rounded-lg bg-slate-900 text-white px-4 py-3 text-xs font-medium shadow-lg flex items-center gap-3 print:hidden">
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
  const returnFromCourseView: AppView = allowedViewIds.has(courseReturnView)
    ? courseReturnView
    : allowedViewIds.has('catalog')
      ? 'catalog'
      : navGroups[0]?.items[0]?.id || 'dashboard';

  // Dedicated Full-Page Focus Learning Mode (no sidebar/menu navigation; use Back button to return to menu)
  if (
    activeView === 'course_detail' &&
    allowedViewIds.has('course_detail') &&
    selectedCourse &&
    !isSuspended
  ) {
    return (
      <div className="min-h-screen bg-[#F3FAFB] text-slate-900 flex flex-col overflow-x-hidden">
        <header className="h-14 sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-teal-100 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-3 print:hidden">
          <button
            type="button"
            onClick={() => navigateTo(returnFromCourseView)}
            className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-cyan-50/70 hover:bg-cyan-100 px-3.5 py-1.5 text-xs font-extrabold text-[#084C61] transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Menu</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <span className="hidden sm:inline-block rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[10px] font-extrabold shrink-0">
              Mode Fokus Belajar
            </span>
            <span className="text-xs sm:text-sm font-bold text-slate-800 truncate">
              {selectedCourse.title}
            </span>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
          <CourseDetailView
            course={selectedCourse}
            materials={lms.materialsByCourse[selectedCourse.id] || []}
            quiz={lms.allQuizzesByCourse[selectedCourse.id]}
            moduleQuizzes={lms.moduleQuizzesByCourse[selectedCourse.id] || []}
            enrollment={lms.studentEnrollments.find(
              (e) => e.courseId === selectedCourse.id
            )}
            quotaInfo={lms.getCourseQuotaInfo(selectedCourse)}
            certificate={lms.certificates.find(
              (c) => c.courseId === selectedCourse.id
            )}
            attempts={lms.studentAttempts}
            events={lms.events}
            eventRegistrations={lms.eventRegistrations}
            assignments={lms.assignmentsByCourse[selectedCourse.id] || []}
            submissions={lms.assignmentSubmissions.filter(
              (s) => s.courseId === selectedCourse.id
            )}
            currentUserId={lms.user?.uid}
            onSubmitAssignment={lms.submitAssignment}
            onSubmitModuleQuiz={lms.recordModuleQuizResult}
            onAskAiMentor={lms.askAiMentor}
            userLoggedIn={!!lms.user}
            hideBackButton
            onBack={() => navigateTo(returnFromCourseView)}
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
        </main>

        <AuthModal
          isOpen={authModalOpen}
          initialMode={authInitialMode}
          onClose={() => setAuthModalOpen(false)}
          onLoginMock={lms.loginAsMockUser}
        />

        {lms.toastMessage && (
          <div className="fixed top-16 right-4 z-50 max-w-sm rounded-lg bg-slate-900 text-white px-4 py-3 text-xs font-medium shadow-lg flex items-center gap-3 print:hidden">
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
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F3FAFB] text-slate-900 flex overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden ${
          desktopSidebarOpen ? 'lg:flex lg:w-64' : 'lg:hidden'
        } lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-teal-100 z-30 print:hidden transition-all duration-200`}
      >
        <div className="h-16 px-4 flex items-center justify-between gap-2 border-b border-teal-100 bg-gradient-to-r from-[#064E63] to-[#0B8391] text-white">
          <button
            onClick={() => navigateTo(navGroups[0]?.items[0]?.id || 'dashboard')}
            className="flex items-center gap-2.5 text-left min-w-0"
          >
            <div className="w-8 h-8 rounded-xl bg-[#FFE066] flex items-center justify-center text-[#064E63] font-extrabold text-sm shadow-xs shrink-0">
              🎓
            </div>
            <div className="min-w-0">
              <span className="text-sm font-extrabold tracking-tight text-white block leading-tight truncate">
                LIK Academy
              </span>
              <span className="text-[10px] text-cyan-100 font-semibold block leading-tight truncate">
                By HIPMI PT ITG
              </span>
            </div>
          </button>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-[#FFE066] whitespace-nowrap">
              {ROLE_LABELS[lms.actualRole]}
            </span>
            <button
              type="button"
              onClick={() => setDesktopSidebarOpen(false)}
              title="Sembunyikan menu"
              aria-label="Sembunyikan menu"
              className="p-1.5 rounded-lg text-cyan-100 hover:text-white hover:bg-white/15 transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-4 overflow-y-auto">
          {navGroups.map((group) => {
            const isGroupCollapsed = Boolean(collapsedNavGroups[group.title]);
            return (
              <div key={group.title}>
                <button
                  type="button"
                  onClick={() => toggleNavGroup(group.title)}
                  className="w-full flex items-center justify-between px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-700 mb-1.5 transition-colors"
                >
                  <span className="truncate">{group.title}</span>
                  {isGroupCollapsed ? (
                    <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                  )}
                </button>
                {!isGroupCollapsed && (
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isEventsItem = item.id === 'events';
                      const isStudioItem = item.id === 'instructor_studio';
                      const hasSubmenu = isEventsItem || isStudioItem;
                      const isActive =
                        activeView === item.id ||
                        (item.id === 'catalog' && activeView === 'course_detail');
                      const isSubOpen =
                        (isEventsItem && eventsMenuExpanded) ||
                        (isStudioItem && studioMenuExpanded);
                      return (
                        <div key={item.id} className="space-y-1">
                          <button
                            onClick={() => {
                              if (isEventsItem) {
                                setEventsMenuExpanded((v) => !v);
                                if (activeView !== 'events') {
                                  navigateTo('events');
                                }
                                return;
                              }
                              if (isStudioItem) {
                                setStudioMenuExpanded((v) => !v);
                                if (activeView !== 'instructor_studio') {
                                  navigateTo('instructor_studio');
                                }
                                return;
                              }
                              navigateTo(item.id);
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-all whitespace-nowrap ${
                              isActive
                                ? 'bg-gradient-to-r from-[#0B8391] to-[#0FA3B1] text-white shadow-sm'
                                : 'text-slate-600 hover:bg-cyan-50 hover:text-[#084C61]'
                            }`}
                          >
                            <span className="flex items-center gap-3 min-w-0">
                              <Icon className="w-4 h-4 shrink-0" />
                              <span className="truncate">{item.label}</span>
                            </span>
                            {hasSubmenu &&
                              (isSubOpen ? (
                                <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-80" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                              ))}
                          </button>

                          {isSubOpen && isEventsItem && (
                            <div className="ml-5 pl-3 border-l-2 border-teal-100 space-y-0.5 py-1">
                              {EVENT_SIDEBAR_OPTIONS.map((opt) => {
                                const isSubActive = activeView === 'events' && eventScope === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => {
                                      setEventScope(opt.id);
                                      setEventsMenuExpanded(true);
                                      navigateTo('events');
                                    }}
                                    className={`w-full text-left px-3 py-1.5 rounded-xl text-xs transition-colors ${
                                      isSubActive
                                        ? 'bg-cyan-50 text-[#084C61] font-extrabold'
                                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-medium'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {isSubOpen && isStudioItem && (
                            <div className="ml-5 pl-3 border-l-2 border-teal-100 space-y-0.5 py-1">
                              {STUDIO_SIDEBAR_OPTIONS.map((opt) => {
                                const isSubActive =
                                  activeView === 'instructor_studio' && studioTab === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => {
                                      setStudioTab(opt.id);
                                      setStudioMenuExpanded(true);
                                      navigateTo('instructor_studio');
                                    }}
                                    className={`w-full text-left px-3 py-1.5 rounded-xl text-xs transition-colors ${
                                      isSubActive
                                        ? 'bg-cyan-50 text-[#084C61] font-extrabold'
                                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-medium'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Profile Card with Progress Bar at Bottom */}
        <div className="p-4 border-t border-slate-200/80 bg-slate-50/50 space-y-3">
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] font-semibold">
              <span className="text-slate-500">Kelengkapan Profil</span>
              <span className="text-emerald-700 font-bold">85%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
              <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: '85%' }} />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/60">
            {canOpenProfile ? (
              <button
                onClick={() => openCertificateInProfile()}
                className="min-w-0 text-left hover:opacity-80 transition-opacity flex items-center gap-2.5"
                title="Buka Profil & Sertifikat"
              >
                <div className="w-8 h-8 rounded-full border-2 border-emerald-500 bg-slate-800 flex items-center justify-center text-emerald-300 font-bold text-xs shrink-0 shadow-2xs">
                  {(lms.profile?.displayName || lms.user?.displayName || 'P')[0].toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {lms.profile?.displayName || lms.user.displayName || 'Pengguna'}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate">
                    {ROLE_LABELS[lms.actualRole]}
                  </p>
                </div>
              </button>
            ) : (
              <div className="min-w-0 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full border-2 border-emerald-500 bg-slate-800 flex items-center justify-center text-emerald-300 font-bold text-xs shrink-0 shadow-2xs">
                  {(lms.profile?.displayName || lms.user?.displayName || 'P')[0].toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {lms.profile?.displayName || lms.user.displayName || 'Pengguna'}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate">
                    {ROLE_LABELS[lms.actualRole]}
                  </p>
                </div>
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
              <div>
                <span className="text-base font-extrabold text-slate-900 block leading-tight">LIK Academy</span>
                <span className="text-[10px] text-slate-500 font-medium block leading-tight">By HIPMI PT ITG</span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500"
                aria-label="Tutup menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
              {navGroups.map((group) => {
                const isGroupCollapsed = Boolean(collapsedNavGroups[group.title]);
                return (
                  <div key={group.title}>
                    <button
                      type="button"
                      onClick={() => toggleNavGroup(group.title)}
                      className="w-full flex items-center justify-between px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-700 mb-1.5"
                    >
                      <span className="truncate">{group.title}</span>
                      {isGroupCollapsed ? (
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                      )}
                    </button>
                    {!isGroupCollapsed && (
                      <div className="space-y-1">
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          const isEventsItem = item.id === 'events';
                          const isStudioItem = item.id === 'instructor_studio';
                          const hasSubmenu = isEventsItem || isStudioItem;
                          const isSubOpen =
                            (isEventsItem && eventsMenuExpanded) ||
                            (isStudioItem && studioMenuExpanded);
                          return (
                            <div key={item.id} className="space-y-1">
                              <button
                                onClick={() => {
                                  if (isEventsItem) {
                                    setEventsMenuExpanded((v) => !v);
                                    if (activeView !== 'events') {
                                      navigateTo('events');
                                    }
                                    return;
                                  }
                                  if (isStudioItem) {
                                    setStudioMenuExpanded((v) => !v);
                                    if (activeView !== 'instructor_studio') {
                                      navigateTo('instructor_studio');
                                    }
                                    return;
                                  }
                                  navigateTo(item.id);
                                }}
                                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold ${
                                  activeView === item.id
                                    ? 'bg-gradient-to-r from-[#0B8391] to-[#0FA3B1] text-white'
                                    : 'text-slate-700 hover:bg-cyan-50'
                                }`}
                              >
                                <span className="flex items-center gap-3 min-w-0">
                                  <Icon className="w-4 h-4 shrink-0" />
                                  <span className="truncate">{item.label}</span>
                                </span>
                                {hasSubmenu &&
                                  (isSubOpen ? (
                                    <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                                  ) : (
                                    <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                                  ))}
                              </button>

                              {isSubOpen && isEventsItem && (
                                <div className="ml-5 pl-3 border-l-2 border-teal-100 space-y-0.5 py-1">
                                  {EVENT_SIDEBAR_OPTIONS.map((opt) => (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      onClick={() => {
                                        setEventScope(opt.id);
                                        setEventsMenuExpanded(true);
                                        navigateTo('events');
                                      }}
                                      className={`w-full text-left px-3 py-1.5 rounded-xl text-xs ${
                                        activeView === 'events' && eventScope === opt.id
                                          ? 'bg-cyan-50 text-[#084C61] font-extrabold'
                                          : 'text-slate-500 hover:bg-slate-50 font-medium'
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  ))}
                                </div>
                              )}

                              {isSubOpen && isStudioItem && (
                                <div className="ml-5 pl-3 border-l-2 border-teal-100 space-y-0.5 py-1">
                                  {STUDIO_SIDEBAR_OPTIONS.map((opt) => (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      onClick={() => {
                                        setStudioTab(opt.id);
                                        setStudioMenuExpanded(true);
                                        navigateTo('instructor_studio');
                                      }}
                                      className={`w-full text-left px-3 py-1.5 rounded-xl text-xs ${
                                        activeView === 'instructor_studio' && studioTab === opt.id
                                          ? 'bg-cyan-50 text-[#084C61] font-extrabold'
                                          : 'text-slate-500 hover:bg-slate-50 font-medium'
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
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
      <div
        className={`flex-1 ${
          desktopSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
        } print:pl-0 flex flex-col min-w-0 transition-all duration-200`}
      >
        {/* Top Header */}
        <header className="h-16 sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-teal-100 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setDesktopSidebarOpen((v) => !v)}
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 -ml-1 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-[#084C61] hover:border-teal-200 hover:bg-cyan-50/50 transition-colors text-xs font-semibold shrink-0"
              title={desktopSidebarOpen ? 'Sembunyikan menu samping' : 'Tampilkan menu samping'}
              aria-label={desktopSidebarOpen ? 'Sembunyikan menu samping' : 'Tampilkan menu samping'}
            >
              {desktopSidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <>
                  <PanelLeftOpen className="w-4 h-4 text-[#0B8391]" />
                  <span>Menu</span>
                </>
              )}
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
        <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto space-y-5 sm:space-y-6">
          {isSuspended ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-lg mx-auto">
              <Ban className="w-9 h-9 text-red-600 mx-auto mb-3" />
              <h1 className="text-xl font-bold text-slate-900">
                Akun Anda Sedang Ditangguhkan
              </h1>
              <p className="text-sm text-slate-600 mt-2 mb-5">
                Akses ke portal LIK Academy (By HIPMI PT ITG) untuk akun ini telah dinonaktifkan sementara oleh Admin Master. Hubungi administrator institusi Anda untuk mengaktifkan kembali.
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
                  onSubmitFeedback={lms.submitEventFeedback}
                  onCreateEvent={lms.createEventSession}
                />
              )}

              {activeView === 'catalog' && allowedViewIds.has('catalog') && (
                <CourseCatalogView
                  courses={lms.courses}
                  enrollments={lms.studentEnrollments}
                  courseQuotas={lms.courseQuotas}
                  onSelectCourse={openCourse}
                  onEnroll={lms.enrollCourse}
                />
              )}

              {activeView === 'course_detail' &&
                allowedViewIds.has('course_detail') &&
                selectedCourse && (
                  <CourseDetailView
                    course={selectedCourse}
                    materials={lms.materialsByCourse[selectedCourse.id] || []}
                    quiz={lms.allQuizzesByCourse[selectedCourse.id]}
                    moduleQuizzes={lms.moduleQuizzesByCourse[selectedCourse.id] || []}
                    enrollment={lms.studentEnrollments.find(
                      (e) => e.courseId === selectedCourse.id
                    )}
                    quotaInfo={lms.getCourseQuotaInfo(selectedCourse)}
                    certificate={lms.certificates.find(
                      (c) => c.courseId === selectedCourse.id
                    )}
                    attempts={lms.studentAttempts}
                    events={lms.events}
                    eventRegistrations={lms.eventRegistrations}
                    assignments={lms.assignmentsByCourse[selectedCourse.id] || []}
                    submissions={lms.assignmentSubmissions.filter((s) => s.courseId === selectedCourse.id)}
                    currentUserId={lms.user?.uid}
                    onSubmitAssignment={lms.submitAssignment}
                    onSubmitModuleQuiz={lms.recordModuleQuizResult}
                    onAskAiMentor={lms.askAiMentor}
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
                  hostRegistrations={lms.allHostEventRegistrations}
                  courses={lms.courses}
                  enrollments={lms.studentEnrollments}
                  instructorEnrollments={lms.allInstructorEnrollments}
                  userLoggedIn={!!lms.user}
                  canManageEvents={lms.canManageExams}
                  defaultFacilitatorName={
                    lms.profile?.displayName || lms.user.displayName || ''
                  }
                  selectedScope={eventScope}
                  onChangeScope={(scope) => {
                    setEventScope(scope);
                    setEventsMenuExpanded(true);
                  }}
                  onRequireAuth={() => openAuthModal('login')}
                  onMarkAttending={lms.markEventAttending}
                  onUpdateAttendanceStatus={lms.updateEventAttendanceStatus}
                  onSyncSessionAttendance={lms.syncSessionAttendance}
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

              {activeView === 'news' && allowedViewIds.has('news') && (
                <NewsArticlesView
                  articles={lms.newsArticles}
                  canManage={lms.canManageExams}
                  onCreateArticle={lms.createNewsArticle}
                  onUpdateArticle={lms.updateNewsArticle}
                  onTogglePin={lms.togglePinNewsArticle}
                  onDeleteArticle={lms.deleteNewsArticle}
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

              {activeView === 'instructor_studio' &&
                allowedViewIds.has('instructor_studio') && (
                  <InstructorStudioView
                    courses={lms.courses}
                    courseQuotas={lms.courseQuotas}
                    instructorEnrollments={lms.instructorEnrollments}
                    materialsByCourse={lms.materialsByCourse}
                    allQuizzesByCourse={lms.allQuizzesByCourse}
                    assignments={lms.assignmentsByCourse}
                    submissions={lms.assignmentSubmissions}
                    events={lms.events}
                    hostRegistrations={lms.allHostEventRegistrations}
                    currentUserId={lms.user.uid}
                    effectiveRole={lms.effectiveRole}
                    isInstructor={lms.isInstructor}
                    subscription={lms.subscription}
                    selectedTab={studioTab}
                    onChangeTab={(tab) => {
                      setStudioTab(tab);
                      setStudioMenuExpanded(true);
                    }}
                    onGoSubscription={() => navigateTo('instructor_studio')}
                    onOpenCourse={openCourse}
                    onUpdateCourseQuota={lms.updateCourseQuota}
                    onUpdateCourse={lms.updateCourse}
                    onDeleteCourse={lms.deleteCourse}
                    onAddCourseMaterial={lms.addCourseMaterial}
                    onUpdateMaterial={lms.updateMaterial}
                    onDeleteMaterial={lms.deleteMaterial}
                    onAddQuizQuestion={lms.addQuizQuestion}
                    onDeleteQuizQuestion={lms.deleteQuizQuestion}
                    onGradeAssignment={lms.gradeAssignment}
                    onUpdateAttendanceStatus={lms.updateEventAttendanceStatus}
                    onSyncSessionAttendance={lms.syncSessionAttendance}
                    onGenerateAiQuiz={lms.generateAiQuiz}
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

              {activeView === 'lik_profile' && allowedViewIds.has('lik_profile') && (
                <LikProfileView
                  onOpenCendekiaCourses={() =>
                    navigateTo(allowedViewIds.has('catalog') ? 'catalog' : navGroups[0]?.items[0]?.id || 'dashboard')
                  }
                  onPreviewPublicWeb={() => {
                    setShowLikPublicHome(true);
                    scrollWindowTop();
                  }}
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
                  assignmentsByCourse={lms.assignmentsByCourse}
                  submissions={lms.assignmentSubmissions}
                  moduleQuizzesByCourse={lms.moduleQuizzesByCourse}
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
        <div className="fixed top-20 right-4 z-50 max-w-sm rounded-lg bg-slate-900 text-white px-4 py-3 text-xs font-medium shadow-lg flex items-center gap-3 print:hidden">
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
