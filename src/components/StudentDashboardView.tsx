import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarCheck2,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Layers,
  Link2,
  LogIn,
  MessageSquare,
  MessageSquarePlus,
  Plus,
  Sparkles,
  Star,
  TrendingUp,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { HERO_IMAGE_URL, STARTER_MATERIALS } from '../data/starterData';
import {
  CertificateRecord,
  Course,
  Enrollment,
  EventCategory,
  EventItem,
  EventRegistration,
  ExamSchedule,
  Material,
  NormalizedRole,
  QuizAttempt,
  ROLE_LABELS,
  UserProfile,
} from '../types/lms';
import { buildCertificateIdentifiers } from '../utils/certificateUtils';
import {
  formatShortIdDateTime,
  getModuleDeadlineStatus,
} from '../utils/dateDeadlines';
import { CertificatePreviewCard } from './CertificatePreviewCard';
import { CourseThumbnail } from './CourseThumbnail';

interface StudentDashboardViewProps {
  userLoggedIn: boolean;
  profile: UserProfile | null;
  effectiveRole: NormalizedRole;
  courses: Course[];
  enrollments: Enrollment[];
  materialsByCourse?: Record<string, Material[]>;
  attempts: QuizAttempt[];
  examSchedules: ExamSchedule[];
  events?: EventItem[];
  eventRegistrations?: EventRegistration[];
  certificates: CertificateRecord[];
  onOpenAuth: () => void;
  onSelectCourse: (courseId: string) => void;
  onNavigateCatalog: () => void;
  onNavigateEvents?: () => void;
  onNavigateExams: () => void;
  onNavigateForum?: () => void;
  onNavigateSubscription?: () => void;
  onOpenProfile?: (courseId?: string) => void;
  onVerifyCode?: (code: string) => void;
  onMarkAttending?: (event: EventItem) => Promise<void>;
  onSubmitFeedback?: (event: EventItem, rating: number, comment: string) => Promise<boolean>;
  onCreateEvent?: (input: {
    title: string;
    description: string;
    category: EventCategory;
    courseId: string;
    courseTitle: string;
    facilitatorName: string;
    meetUrl: string;
    scheduledAt: string;
    durationMinutes: number;
    capacity: number;
  }) => Promise<boolean>;
}

export const StudentDashboardView: React.FC<StudentDashboardViewProps> = ({
  userLoggedIn,
  profile,
  effectiveRole,
  courses,
  enrollments,
  materialsByCourse = {},
  attempts,
  examSchedules,
  events = [],
  eventRegistrations = [],
  certificates,
  onOpenAuth,
  onSelectCourse,
  onNavigateCatalog,
  onNavigateEvents,
  onNavigateExams,
  onNavigateForum,
  onNavigateSubscription,
  onOpenProfile,
  onVerifyCode,
  onMarkAttending,
  onSubmitFeedback,
  onCreateEvent,
}) => {
  const [certModalCourse, setCertModalCourse] = useState<Course | null>(null);
  const [transcriptModalOpen, setTranscriptModalOpen] = useState(false);
  const [dashboardTab, setDashboardTab] = useState<'courses' | 'agenda' | 'evaluations'>('courses');

  // Feedback modal state
  const [feedbackModalEvent, setFeedbackModalEvent] = useState<EventItem | null>(null);
  const [feedbackRating, setFeedbackRating] = useState<number>(5);
  const [feedbackComment, setFeedbackComment] = useState<string>('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState<boolean>(false);

  // Create event modal state
  const [showCreateEventModal, setShowCreateEventModal] = useState<boolean>(false);
  const [newEventTitle, setNewEventTitle] = useState<string>('');
  const [newEventCategory, setNewEventCategory] = useState<EventCategory>('Webinar');
  const [newEventCourseId, setNewEventCourseId] = useState<string>(courses[0]?.id || 'general');
  const [newEventFacilitator, setNewEventFacilitator] = useState<string>(
    profile?.displayName || 'Pengajar LIK Academy'
  );
  const [newEventMeetUrl, setNewEventMeetUrl] = useState<string>('https://meet.google.com/new-session');
  const [newEventScheduledAt, setNewEventScheduledAt] = useState<string>('');
  const [newEventDuration, setNewEventDuration] = useState<number>(60);
  const [newEventCapacity, setNewEventCapacity] = useState<number>(100);
  const [newEventDescription, setNewEventDescription] = useState<string>('');
  const [isCreatingEvent, setIsCreatingEvent] = useState<boolean>(false);

  const openFeedbackModal = (ev: EventItem) => {
    const reg = regByEventId.get(ev.id);
    setFeedbackModalEvent(ev);
    setFeedbackRating(reg?.feedbackRating && reg.feedbackRating > 0 ? reg.feedbackRating : 5);
    setFeedbackComment(reg?.feedbackComment || '');
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackModalEvent) return;
    if (!userLoggedIn) {
      onOpenAuth();
      return;
    }
    if (onSubmitFeedback) {
      setIsSubmittingFeedback(true);
      const success = await onSubmitFeedback(feedbackModalEvent, feedbackRating, feedbackComment);
      setIsSubmittingFeedback(false);
      if (success) {
        setFeedbackModalEvent(null);
      }
    } else {
      setFeedbackModalEvent(null);
    }
  };

  const handleCreateEventSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userLoggedIn) {
      onOpenAuth();
      return;
    }
    if (!newEventScheduledAt) {
      alert('Silakan tentukan jadwal (tanggal dan waktu) sesi event.');
      return;
    }
    if (onCreateEvent) {
      setIsCreatingEvent(true);
      const courseObj = courses.find((c) => c.id === newEventCourseId);
      const success = await onCreateEvent({
        title: newEventTitle,
        description: newEventDescription,
        category: newEventCategory,
        courseId: courseObj ? courseObj.id : 'general',
        courseTitle: courseObj ? courseObj.title : 'Program Umum LIK Academy',
        facilitatorName: newEventFacilitator || profile?.displayName || 'Fasilitator LIK Academy',
        meetUrl: newEventMeetUrl,
        scheduledAt: new Date(newEventScheduledAt).toISOString(),
        durationMinutes: Number(newEventDuration) || 60,
        capacity: Number(newEventCapacity) || 100,
      });
      setIsCreatingEvent(false);
      if (success) {
        setShowCreateEventModal(false);
        setNewEventTitle('');
        setNewEventDescription('');
        setNewEventScheduledAt('');
      }
    }
  };

  // Daily Check-in study habit state (inspired by Dicoding Daily Check-in)
  const checkInKey = `cendekia_checkin_${profile?.uid || 'guest'}`;
  const todayIsoDate = new Date().toISOString().slice(0, 10);
  const [checkInDates, setCheckInDates] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(checkInKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const hasCheckedInToday = checkInDates.includes(todayIsoDate);
  const handleDailyCheckIn = () => {
    if (hasCheckedInToday) return;
    const next = Array.from(new Set([todayIsoDate, ...checkInDates])).slice(0, 30);
    setCheckInDates(next);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(checkInKey, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
    }
  };

  const regByEventId = useMemo(() => {
    const map = new Map<string, EventRegistration>();
    for (const r of eventRegistrations) map.set(r.eventId, r);
    return map;
  }, [eventRegistrations]);

  const isMahasiswa = effectiveRole === 'mahasiswa';

  const totalDownloaded = enrollments.reduce(
    (sum, e) => sum + e.downloadedMaterialIds.length,
    0
  );
  const totalCompletedMaterials = enrollments.reduce(
    (sum, e) => sum + e.completedMaterialIds.length,
    0
  );
  const avgQuizScore =
    attempts.length > 0
      ? Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length)
      : 0;
  const activeEnrollments = enrollments.filter(
    (e) => e.status === 'in_progress' || e.status === 'completed'
  );
  const completedCourses = activeEnrollments.filter((e) => e.status === 'completed');
  const issuedCertificateCount = Math.max(certificates.length, completedCourses.length);

  // Academic Mahasiswa metrics (3 SKS equivalent per active course, 0-4.00 GPA scale)
  const totalSks = activeEnrollments.length * 3;
  const completedSks = completedCourses.length * 3;
  const simulatedIpk =
    attempts.length > 0 ? Math.min(4, Math.max(0, (avgQuizScore / 100) * 4)).toFixed(2) : '—';

  const downloadAcademicTranscript = () => {
    const studentName = profile?.displayName || 'Mahasiswa LIK Academy';
    const dept = profile?.department || 'Program Studi Umum';
    const rows = enrollments
      .map((e) => {
        const course = courses.find((c) => c.id === e.courseId);
        const grade =
          e.bestQuizScore >= 85
            ? 'A'
            : e.bestQuizScore >= 75
              ? 'B'
              : e.bestQuizScore >= 60
                ? 'C'
                : e.bestQuizScore > 0
                  ? 'D'
                  : 'Berjalan';
        return `<tr><td>${course?.title || e.courseId}</td><td>3 SKS</td><td>${e.progressPercent}%</td><td>${e.bestQuizScore}</td><td>${grade}</td></tr>`;
      })
      .join('');
    const html = `<!doctype html>
<html lang="id"><head><meta charset="utf-8"/><title>Transkrip Akademik Sementara — ${studentName}</title>
<style>body{font-family:system-ui,sans-serif;background:#f8fafc;padding:40px;color:#0f172a}
.sheet{background:#fff;border:1px solid #cbd5e1;padding:40px;max-width:820px;margin:0 auto}
table{width:100%;border-collapse:collapse;margin-top:24px;font-size:13px}
th,td{border-bottom:1px solid #e2e8f0;padding:10px 8px;text-align:left}th{color:#475569}</style></head>
<body><div class="sheet">
<p style="font-size:12px;color:#2563eb;font-weight:600">TRANSKRIP AKADEMIK SEMENTARA · LIK ACADEMY BY HIPMI PT ITG</p>
<h1 style="margin:6px 0 4px">${studentName}</h1>
<p style="margin:0;color:#475569;font-size:14px">${dept} · Total SKS Aktif: ${totalSks} SKS · IPK Kuis Simulasi: ${simulatedIpk}</p>
<table><thead><tr><th>Mata Kuliah</th><th>Bobot</th><th>Progres</th><th>Nilai Terbaik</th><th>Mutu</th></tr></thead>
<tbody>${rows || '<tr><td colspan="5">Belum ada mata kuliah diambil.</td></tr>'}</tbody></table>
<p style="margin-top:24px;font-size:12px;color:#64748b">Dicetak pada ${new Date().toLocaleString('id-ID')}</p>
</div></body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Transkrip-Mahasiswa-${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Recent score points for SVG spark chart
  const recentScores = [...attempts].slice(0, 7).reverse();

  const buildModalCertificate = (course: Course): CertificateRecord => {
    const existing = certificates.find((c) => c.courseId === course.id);
    if (existing) return existing;
    const enr = enrollments.find((e) => e.courseId === course.id);
    const uid = profile?.uid || 'siswa';
    const ids = buildCertificateIdentifiers(uid, course.id);
    return {
      id: `${uid}_${course.id}`,
      certificateNumber: ids.certificateNumber,
      verificationCode: ids.verificationCode,
      userId: uid,
      recipientName: profile?.displayName || 'Pembelajar LIK Academy',
      recipientRole: effectiveRole,
      department: profile?.department || '',
      courseId: course.id,
      courseTitle: course.title,
      courseCategory: course.category,
      courseLevel: course.level,
      instructorId: course.instructorId,
      instructorName: course.instructorName,
      totalMaterials: Math.max(1, course.materialCount || 1),
      completedMaterials: Math.max(
        course.materialCount || 1,
        enr?.completedMaterialIds.length || 1
      ),
      bestQuizScore: enr?.bestQuizScore || 0,
      issuedAtIso: enr?.updatedAtIso || new Date().toISOString(),
    };
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* HERO CARD - Ruangguru / ruangbelajar Teal-Ocean Theme */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#064E63] via-[#0B8391] to-[#14B8A6] p-6 sm:p-8 text-white shadow-xl">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 h-72 w-72 rounded-full bg-white/10 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 left-12 h-56 w-56 rounded-full bg-[#FFE066]/15 blur-2xl"
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FFE066] text-[#064E63] text-xs font-extrabold shadow-xs">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ruang Belajar LIK Academy · By HIPMI PT ITG</span>
            </div>

            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Halo, {profile?.displayName || 'Pembelajar LIK Academy'}! 👋
              </h1>
              <p className="text-xs sm:text-sm text-cyan-50/95 leading-relaxed">
                Lanjutkan modul pembelajaran bertahapmu, kerjakan kuis di setiap akhir bab, ikuti Live Meet mentor HIPMI, dan raih sertifikat PDF resmi.
              </p>
            </div>

            {/* Glass Metric Panels */}
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="bg-white/15 backdrop-blur-xs border border-white/20 rounded-2xl p-3 sm:p-4 space-y-1">
                <p className="text-[11px] text-cyan-100 font-semibold">Kelas Aktif</p>
                <p className="text-xl sm:text-2xl font-extrabold text-[#FFE066] tabular-nums">
                  {activeEnrollments.length}
                </p>
              </div>
              <div className="bg-white/15 backdrop-blur-xs border border-white/20 rounded-2xl p-3 sm:p-4 space-y-1">
                <p className="text-[11px] text-cyan-100 font-semibold">Agenda Meet</p>
                <p className="text-xl sm:text-2xl font-extrabold text-white tabular-nums">
                  {events.length}
                </p>
              </div>
              <div className="bg-white/15 backdrop-blur-xs border border-white/20 rounded-2xl p-3 sm:p-4 space-y-1">
                <p className="text-[11px] text-cyan-100 font-semibold">Sertifikat PDF</p>
                <p className="text-xl sm:text-2xl font-extrabold text-[#FFE066] tabular-nums">
                  {certificates.length}
                </p>
              </div>
            </div>
          </div>

          {/* Right Avatar & Daily Check-in */}
          <div className="flex flex-col items-center justify-center shrink-0 gap-2.5 bg-white/10 backdrop-blur-xs border border-white/20 rounded-3xl p-5">
            <div className="w-20 h-20 rounded-full border-4 border-[#FFE066] bg-[#064E63] flex items-center justify-center text-[#FFE066] font-extrabold text-2xl shadow-lg">
              {(profile?.displayName || 'M')[0].toUpperCase()}
            </div>
            <span className="text-xs font-extrabold text-white flex items-center gap-1 bg-white/15 px-3 py-1 rounded-full">
              ✓ {ROLE_LABELS[effectiveRole]} Terverifikasi
            </span>
            <button
              type="button"
              onClick={handleDailyCheckIn}
              disabled={hasCheckedInToday}
              className={`rounded-full px-4 py-1.5 text-[11px] font-extrabold transition-all ${
                hasCheckedInToday
                  ? 'bg-emerald-400/25 text-emerald-100 border border-emerald-300/40'
                  : 'bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] text-white hover:brightness-105 shadow-md'
              }`}
            >
              {hasCheckedInToday
                ? `🔥 Hadir Hari Ini (${checkInDates.length} hari)`
                : '⚡ Klaim Check-In Belajar'}
            </button>
          </div>
        </div>
      </section>

      {/* 4 RUANGGURU QUICK-ACCESS FEATURE CARDS */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={onNavigateCatalog}
          className="bg-white border border-teal-100 rounded-3xl p-5 hover:border-[#0FA3B1] hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between group"
        >
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0FA3B1] to-[#0B7285] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
              <BookOpen className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-sm group-hover:text-[#0B7285] transition-colors">
              Katalog &amp; Modul Belajar
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Pilih kelas, ikuti sub-modul bertahap, kerjakan tugas praktik &amp; kuis per bab.
            </p>
          </div>
          <div className="pt-4 flex items-center justify-between">
            <span className="text-xs font-bold text-[#0B7285] group-hover:underline">Buka Katalog</span>
            <div className="w-7 h-7 rounded-full bg-cyan-50 text-[#0B7285] flex items-center justify-center font-bold">
              →
            </div>
          </div>
        </div>

        <div
          onClick={() => setDashboardTab('agenda')}
          className="bg-white border border-teal-100 rounded-3xl p-5 hover:border-sky-400 hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between group"
        >
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
              <Video className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-sm group-hover:text-sky-700 transition-colors">
              Live Mentoring &amp; Meet
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Sesi interaktif Google Meet bersama mentor bisnis HIPMI &amp; dosen ITG.
            </p>
          </div>
          <div className="pt-4 flex items-center justify-between">
            <span className="text-xs font-bold text-sky-600 group-hover:underline">Lihat Agenda</span>
            <div className="w-7 h-7 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
              →
            </div>
          </div>
        </div>

        <div
          onClick={onNavigateForum}
          className="bg-white border border-teal-100 rounded-3xl p-5 hover:border-violet-400 hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between group"
        >
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
              <MessageSquare className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-sm group-hover:text-violet-700 transition-colors">
              Forum &amp; AI Mentor
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Tanya seputar modul, validasi ide startup, dan konsultasi AI Mentor 24/7.
            </p>
          </div>
          <div className="pt-4 flex items-center justify-between">
            <span className="text-xs font-bold text-violet-600 group-hover:underline">Buka Diskusi</span>
            <div className="w-7 h-7 rounded-full bg-violet-50 text-violet-600 flex items-center justify-center font-bold">
              →
            </div>
          </div>
        </div>

        <div
          onClick={() => setDashboardTab('evaluations')}
          className="bg-white border border-teal-100 rounded-3xl p-5 hover:border-amber-400 hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between group"
        >
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FF8A00] to-[#FF5E1A] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
              <Award className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-sm group-hover:text-[#FF7A00] transition-colors">
              Ujian &amp; Sertifikat PDF
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Pantau jadwal evaluasi kuis, tren nilai, dan unduh sertifikat PDF ber-QR.
            </p>
          </div>
          <div className="pt-4 flex items-center justify-between">
            <span className="text-xs font-bold text-[#FF7A00] group-hover:underline">Cek Evaluasi</span>
            <div className="w-7 h-7 rounded-full bg-orange-50 text-[#FF7A00] flex items-center justify-center font-bold">
              →
            </div>
          </div>
        </div>
      </section>

      {/* BANNER - Konsultasi & Asistensi AI Mentor HIPMI */}
      <section className="bg-gradient-to-r from-cyan-50 via-white to-amber-50/70 border border-teal-100 rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0FA3B1] to-[#0B7285] text-white flex items-center justify-center shrink-0 shadow-sm">
            <Sparkles className="w-5 h-5 text-[#FFE066]" />
          </div>
          <div className="space-y-1">
            <span className="inline-block px-3 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FFE066] text-[#064E63]">
              ★ Asistensi Akademik &amp; Inkubasi
            </span>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
              Butuh Bantuan Tugas Modul atau Validasi Ide Bisnis?
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
              Gunakan Forum Diskusi untuk bertanya kepada mentor HIPMI PT ITG atau konsultasikan rancangan startup Anda dengan AI Mentor kapan saja.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            if (onNavigateForum) onNavigateForum();
          }}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] hover:brightness-105 text-white font-extrabold text-xs transition-all shadow-sm shrink-0 self-start md:self-auto"
        >
          Konsultasi Sekarang →
        </button>
      </section>

      {/* Pill Tab Bar */}
      <div className="flex items-center gap-2 p-1.5 bg-white border border-teal-100 rounded-full overflow-x-auto shadow-2xs w-fit max-w-full">
        <button
          type="button"
          onClick={() => setDashboardTab('courses')}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-extrabold transition-all whitespace-nowrap ${
            dashboardTab === 'courses'
              ? 'bg-gradient-to-r from-[#0B8391] to-[#0FA3B1] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#084C61]'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Kelas Aktif ({activeEnrollments.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setDashboardTab('agenda')}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-extrabold transition-all whitespace-nowrap ${
            dashboardTab === 'agenda'
              ? 'bg-gradient-to-r from-[#0B8391] to-[#0FA3B1] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#084C61]'
          }`}
        >
          <Video className="w-3.5 h-3.5" />
          <span>Agenda Meet &amp; Check-In ({events.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setDashboardTab('evaluations')}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-extrabold transition-all whitespace-nowrap ${
            dashboardTab === 'evaluations'
              ? 'bg-gradient-to-r from-[#0B8391] to-[#0FA3B1] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#084C61]'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Jadwal Ujian &amp; Skor ({examSchedules.length})</span>
        </button>
      </div>

      {/* TAB 1: MATA KULIAH & PROGRES STUDI */}
      {dashboardTab === 'courses' && (
        <section className="bg-white border border-teal-100 rounded-3xl p-6 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Lanjutkan Belajar Hari Ini
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Selesaikan sub-modul berurutan, tugas praktik, dan kuis per bab untuk membuka modul berikutnya.
              </p>
            </div>
            <button
              onClick={onNavigateCatalog}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-teal-200 bg-cyan-50 hover:bg-cyan-100 text-xs font-extrabold text-[#084C61] transition-colors shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#0FA3B1]" />
              <span>Katalog Semua Kelas</span>
            </button>
          </div>

          {enrollments.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl px-4">
              <GraduationCap className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-800">
                Belum ada mata kuliah yang diambil
              </p>
              <p className="text-xs text-slate-500 mt-1 mb-4 max-w-md mx-auto">
                Silakan pilih mata kuliah dari katalog untuk mulai mempelajari modul daring, konsultasi AI, dan mengumpulkan tugas praktik.
              </p>
              <button
                onClick={onNavigateCatalog}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition-colors shadow-sm"
              >
                <BookOpen className="w-4 h-4" />
                Pilih Mata Kuliah Sekarang
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {enrollments.map((enrollment) => {
                const course = courses.find((c) => c.id === enrollment.courseId);
                if (!course) return null;
                const isActive =
                  enrollment.status === 'in_progress' || enrollment.status === 'completed';
                const hasCertificate =
                  isActive &&
                  (enrollment.status === 'completed' ||
                    certificates.some((c) => c.courseId === course.id));
                const courseMats =
                  materialsByCourse[course.id] || STARTER_MATERIALS[course.id] || [];
                const nextPendingMat = courseMats.find(
                  (m) => !enrollment.completedMaterialIds.includes(m.id)
                );
                const nextDeadlineInfo = getModuleDeadlineStatus(
                  nextPendingMat?.deadlineAt,
                  false
                );

                return (
                  <div
                    key={enrollment.id}
                    className="border border-teal-100 rounded-3xl p-5 hover:border-[#0FA3B1] hover:shadow-md transition-all flex flex-col justify-between gap-4 bg-[#F3FAFB]/60"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold px-3 py-0.5 rounded-full bg-cyan-100 text-[#084C61]">
                          {course.category} · {course.level}
                        </span>
                        {hasCertificate ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" />
                            Lulus
                          </span>
                        ) : (
                          <span className="text-[11px] font-bold text-[#0B7285] bg-white px-2.5 py-0.5 rounded-full border border-cyan-200">
                            Sedang Berjalan
                          </span>
                        )}
                      </div>

                      <h3
                        onClick={() => onSelectCourse(course.id)}
                        className="font-extrabold text-slate-900 text-base leading-snug hover:text-[#0B8391] transition-colors cursor-pointer"
                      >
                        {course.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Mentor: <span className="font-semibold text-slate-700">{course.instructorName}</span>
                      </p>

                      {isActive && !hasCertificate && nextPendingMat && nextDeadlineInfo && (
                        <p
                          className={`text-[11px] mt-1 inline-flex items-center gap-1.5 tabular-nums ${
                            nextDeadlineInfo.tone === 'overdue'
                              ? 'text-red-600 font-medium'
                              : nextDeadlineInfo.tone === 'soon'
                                ? 'text-amber-700 font-medium'
                                : 'text-slate-500'
                          }`}
                        >
                          <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                          Tenggat {nextPendingMat.title}: {nextDeadlineInfo.formattedDate}
                        </p>
                      )}

                      {/* Visual Progress Bar */}
                      <div className="space-y-1.5 pt-1">
                        <div className="flex justify-between text-[11px] text-slate-500">
                          <span>Progres Pembelajaran</span>
                          <span className="font-extrabold text-[#084C61]">{enrollment.progressPercent}%</span>
                        </div>
                        <div className="w-full bg-slate-200/80 rounded-full h-2.5 overflow-hidden">
                          <div
                            className={`h-2.5 rounded-full transition-all duration-300 ${
                              hasCertificate
                                ? 'bg-emerald-500'
                                : 'bg-gradient-to-r from-[#0FA3B1] to-[#14B8A6]'
                            }`}
                            style={{ width: `${enrollment.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-teal-100/80">
                      <span className="text-xs font-mono font-semibold text-slate-500">
                        Skor Akhir: <strong className="text-slate-900">{enrollment.bestQuizScore || '—'}</strong>
                      </span>

                      <div className="flex items-center gap-2">
                        {hasCertificate && (
                          <button
                            type="button"
                            onClick={() => setCertModalCourse(course)}
                            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-bold transition-colors"
                          >
                            <Award className="w-3.5 h-3.5 text-emerald-600" />
                            Sertifikat
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectCourse(course.id)}
                          className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] hover:brightness-105 text-white text-xs font-extrabold transition-all shadow-xs"
                        >
                          {isActive ? 'Lanjut Belajar →' : 'Masuk Kelas →'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: AGENDA & SESI GOOGLE MEET + DAILY CHECK-IN */}
      {dashboardTab === 'agenda' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white border border-teal-100 rounded-3xl p-6 space-y-5 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-cyan-50 text-[#0B8391] flex items-center justify-center shrink-0">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    Jadwal Pertemuan Zoom &amp; Google Meet
                  </h2>
                  <p className="text-xs text-slate-500">
                    Sesi mata kuliah Anda otomatis terjadwal wajib. Klik Gabung untuk masuk sekaligus absensi otomatis.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setShowCreateEventModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#0B8391] to-[#0FA3B1] hover:brightness-105 text-white font-bold text-xs transition-all shadow-xs whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  Buat Sesi
                </button>
                {onNavigateEvents && (
                  <button
                    onClick={onNavigateEvents}
                    className="text-xs font-bold text-[#0B8391] hover:underline px-2 whitespace-nowrap shrink-0"
                  >
                    Semua Event →
                  </button>
                )}
              </div>
            </div>

            {events.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center border border-dashed border-teal-200 rounded-2xl">
                Belum ada jadwal sesi daring dalam waktu dekat.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {events.map((ev) => {
                  const reg = regByEventId.get(ev.id);
                  const isCourseEnrolled = enrollments.some(
                    (enr) =>
                      enr.courseId === ev.courseId &&
                      (enr.status === 'in_progress' || enr.status === 'completed')
                  );
                  const evPlatform =
                    ev.platform || (ev.meetUrl.toLowerCase().includes('zoom.us') ? 'Zoom' : 'Google Meet');
                  const eventStartMs = new Date(ev.scheduledAt).getTime();
                  const durationMs = (ev.durationMinutes || 60) * 60000;
                  const eventEndMs = eventStartMs + durationMs;
                  const nowMs = Date.now();
                  const isPast = eventEndMs < nowMs;
                  const isLive = nowMs >= eventStartMs && nowMs <= eventEndMs;

                  return (
                    <div
                      key={ev.id}
                      className="border border-teal-100 rounded-2xl p-4 hover:border-[#0FA3B1] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F3FAFB]/50"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span
                            className={`font-extrabold px-2.5 py-0.5 rounded-full text-[10px] ${
                              evPlatform === 'Zoom'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-cyan-100 text-[#084C61]'
                            }`}
                          >
                            {evPlatform}
                          </span>
                          <span className="font-bold text-slate-600 px-2 py-0.5 rounded-full bg-slate-100 text-[10px]">
                            {ev.category}
                          </span>
                          {isLive && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              ● Live
                            </span>
                          )}
                          {reg?.status === 'attending' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              ✓ Hadir Otomatis
                            </span>
                          ) : isCourseEnrolled ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-50 text-[#084C61] border border-cyan-200">
                              Wajib Hadir
                            </span>
                          ) : null}
                          <span className="text-slate-500">· {ev.facilitatorName}</span>
                        </div>
                        <h3 className="font-extrabold text-slate-900 text-sm">{ev.title}</h3>
                        <p className="text-xs font-mono text-[#0B8391] font-semibold">
                          📅 {formatShortIdDateTime(ev.scheduledAt)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {!isPast ? (
                          <a
                            href={ev.meetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => {
                              if (!userLoggedIn) {
                                e.preventDefault();
                                onOpenAuth();
                                return;
                              }
                              if (onMarkAttending) {
                                void onMarkAttending(ev);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#0B8391] to-[#0FA3B1] hover:brightness-105 text-white font-extrabold text-xs transition-all shadow-xs"
                          >
                            <Video className="w-3.5 h-3.5" />
                            {reg?.status === 'attending' ? `Masuk (${evPlatform})` : `Gabung ${evPlatform}`}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openFeedbackModal(ev)}
                            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors"
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                reg?.feedbackRating ? 'fill-amber-500 text-amber-500' : 'text-slate-400'
                              }`}
                            />
                            {reg?.feedbackRating ? `${reg.feedbackRating}★` : 'Beri Ulasan'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Daily Check-in Side Card */}
          <div className="lg:col-span-4 bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-sm flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <CalendarCheck2 className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                  {checkInDates.length} Hari Streak 🔥
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Daily Study Check-in
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pertahankan ritme belajar harian Anda. Check-in setiap hari menjaga konsistensi menyelesaikan modul tepat waktu.
              </p>
            </div>

            <button
              type="button"
              onClick={handleDailyCheckIn}
              disabled={hasCheckedInToday}
              className={`w-full rounded-xl py-2.5 text-xs font-bold transition-all shadow-xs ${
                hasCheckedInToday
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default'
                  : 'bg-slate-900 text-white hover:bg-slate-800 active:scale-98'
              }`}
            >
              {hasCheckedInToday ? '✓ Check-in Hari Ini Tercatat' : 'Tulis Check-in Hari Ini ✍️'}
            </button>
          </div>
        </section>
      )}

      {/* TAB 3: JADWAL UJIAN & TREN NILAI KUIS */}
      {dashboardTab === 'evaluations' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Jadwal Evaluasi, UTS &amp; UAS
                  </h2>
                  <p className="text-xs text-slate-500">
                    Kalender ujian terstruktur dengan pengingat notifikasi otomatis.
                  </p>
                </div>
              </div>
              <button
                onClick={onNavigateExams}
                className="text-xs font-bold text-blue-600 hover:underline"
              >
                Atur Pengingat &rarr;
              </button>
            </div>

            {examSchedules.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center border border-dashed border-slate-200 rounded-xl">
                Belum ada jadwal ujian yang terdaftar.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {examSchedules.map((exam) => (
                  <div key={exam.id} className="p-4 flex items-center justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <span className="text-[11px] font-semibold text-slate-500 uppercase">{exam.courseTitle}</span>
                      <h4 className="text-sm font-bold text-slate-900">{exam.title}</h4>
                      <p className="text-xs font-mono text-blue-600 font-medium">
                        🕒 {new Date(exam.scheduledAt).toLocaleString('id-ID', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tren Skor Kuis Card */}
          <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-sm">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Tren Nilai Evaluasi Kuis
                </h3>
                <p className="text-xs text-slate-500">
                  Grafik riwayat skor pengerjaan kuis terbaru.
                </p>
              </div>
            </div>

            {recentScores.length === 0 ? (
              <div className="text-center py-10 border border-dashed border-slate-200 rounded-xl">
                <TrendingUp className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs text-slate-500">Kerjakan kuis pada modul Anda untuk melihat tren nilai di sini.</p>
              </div>
            ) : (
              <div className="space-y-3 pt-2">
                <div className="flex items-end gap-2 h-36 pt-4 px-2 border-b border-slate-200 bg-slate-50/50 rounded-xl p-3">
                  {recentScores.map((att, idx) => (
                    <div key={att.id || idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                      <span className="text-[11px] font-mono font-bold text-slate-700 tabular-nums">
                        {att.score}
                      </span>
                      <div
                        className={`w-full max-w-[36px] rounded-t-lg transition-all ${
                          att.passed ? 'bg-emerald-600' : 'bg-amber-500'
                        }`}
                        style={{ height: `${Math.max(15, att.score * 0.78)}%` }}
                        title={`Skor ${att.score} (${att.passed ? 'Lulus' : 'Mengulang'})`}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                  <span>Percobaan Awal</span>
                  <span>Terbaru</span>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Certificate Preview Modal */}
      {certModalCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto print:static print:bg-white print:p-0">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-5 sm:p-6 space-y-5 my-8 print:border-0 print:my-0 print:max-w-none">
            <div className="flex items-center justify-between gap-3 print:hidden">
              <h3 className="text-base font-bold text-slate-900">
                Pratinjau Sertifikat Digital
              </h3>
              <div className="flex items-center gap-2">
                {onOpenProfile && (
                  <button
                    onClick={() => {
                      const targetId = certModalCourse.id;
                      setCertModalCourse(null);
                      onOpenProfile(targetId);
                    }}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 whitespace-nowrap"
                  >
                    Buka di Profil Siswa
                  </button>
                )}
                <button
                  onClick={() => setCertModalCourse(null)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  Tutup
                </button>
              </div>
            </div>

            <CertificatePreviewCard
              certificate={buildModalCertificate(certModalCourse)}
              compact
              onVerifyCode={onVerifyCode}
            />
          </div>
        </div>
      )}

      {/* Official Academic Transcript Modal */}
      {transcriptModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full p-6 sm:p-8 space-y-6 my-8 shadow-2xl relative">
            <div className="flex items-start justify-between border-b border-slate-200 pb-5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center text-white font-black text-xl shadow-md">
                  CH
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    HIPMI PT INSTITUT TEKNOLOGI GARUT
                  </span>
                  <h3 className="text-xl font-bold text-slate-900 mt-1">
                    Transkrip Akademik & Inkubasi Bisnis
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setTranscriptModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-semibold p-1"
              >
                ✕
              </button>
            </div>

            {/* Student Metadata Card */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <p className="text-slate-500 font-medium">Nama Mahasiswa</p>
                <p className="font-bold text-slate-800 text-sm">{profile?.displayName || 'Mahasiswa LIK Academy'}</p>
              </div>
              <div>
                <p className="text-slate-500 font-medium">Program Studi / Divisi</p>
                <p className="font-bold text-slate-800 text-sm">{profile?.department || 'Teknologi Informasi & Bisnis'}</p>
              </div>
              <div>
                <p className="text-slate-500 font-medium">Total SKS Diambil</p>
                <p className="font-bold text-emerald-700 text-sm">{totalSks} SKS ({completedSks} Selesai)</p>
              </div>
              <div>
                <p className="text-slate-500 font-medium">IPK Simulasi Kuis</p>
                <p className="font-bold text-blue-700 text-sm">{simulatedIpk} / 4.00</p>
              </div>
            </div>

            {/* Courses Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Mata Kuliah / Inkubasi</th>
                    <th className="py-2.5 px-3">Bobot</th>
                    <th className="py-2.5 px-3">Progres</th>
                    <th className="py-2.5 px-3 text-center">Nilai Kuis</th>
                    <th className="py-2.5 px-3 text-center">Mutu</th>
                    <th className="py-2.5 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {enrollments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-500">
                        Belum ada kursus atau mata kuliah yang diambil.
                      </td>
                    </tr>
                  ) : (
                    enrollments.map((enr) => {
                      const c = courses.find((item) => item.id === enr.courseId);
                      const grade =
                        enr.bestQuizScore >= 85
                          ? 'A'
                          : enr.bestQuizScore >= 75
                            ? 'B'
                            : enr.bestQuizScore >= 60
                              ? 'C'
                              : enr.bestQuizScore > 0
                                ? 'D'
                                : '—';
                      return (
                        <tr key={enr.id} className="hover:bg-slate-50">
                          <td className="py-3 px-3 font-medium text-slate-800">
                            {c?.title || enr.courseId}
                          </td>
                          <td className="py-3 px-3 text-slate-600">3 SKS</td>
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2">
                              <div className="w-16 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                                <div
                                  className="bg-emerald-500 h-1.5 rounded-full"
                                  style={{ width: `${enr.progressPercent}%` }}
                                />
                              </div>
                              <span className="font-semibold text-slate-700">{enr.progressPercent}%</span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center font-bold text-slate-800">
                            {enr.bestQuizScore > 0 ? enr.bestQuizScore : '—'}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className={`px-2 py-0.5 rounded font-bold text-xs ${
                              grade === 'A' ? 'bg-emerald-100 text-emerald-800' :
                              grade === 'B' ? 'bg-blue-100 text-blue-800' :
                              grade === 'C' ? 'bg-amber-100 text-amber-800' :
                              'bg-slate-100 text-slate-600'
                            }`}>
                              {grade}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right font-medium">
                            {enr.status === 'completed' ? (
                              <span className="text-emerald-600">Lulus</span>
                            ) : (
                              <span className="text-amber-600">Berjalan</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Official Certification Stamp / Verification */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-emerald-50/60 border border-emerald-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">
                  VERIFIED
                </div>
                <div>
                  <p className="text-xs font-bold text-emerald-900">Validasi Digital LIK Academy (By HIPMI PT ITG)</p>
                  <p className="text-[11px] text-emerald-700">
                    ID Validasi: CH-ITG-{profile?.uid?.slice(0, 8).toUpperCase() || 'OFFICIAL'}-{Date.now().toString().slice(-4)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs shadow-sm transition-colors flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Cetak Dokumen (Print)
                </button>
                <button
                  type="button"
                  onClick={downloadAcademicTranscript}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium text-xs transition-colors flex items-center gap-1.5"
                >
                  Unduh Berkas HTML
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Feedback Pemateri Modal */}
      {feedbackModalEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-slate-100">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Umpan Balik Pemateri
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-1">
                    {feedbackModalEvent.title}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackModalEvent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleFeedbackSubmit(e)} className="space-y-4">
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/70 text-xs space-y-1">
                <p className="text-slate-500">
                  Fasilitator / Pemateri: <strong className="text-slate-800">{feedbackModalEvent.facilitatorName}</strong>
                </p>
                <p className="text-slate-500">
                  Kategori: <span className="font-semibold text-slate-700">{feedbackModalEvent.category}</span>
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Rating Kepuasan Sesi
                </label>
                <div className="flex items-center gap-1.5 py-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFeedbackRating(star)}
                      className="p-1 focus:outline-none transition-transform hover:scale-115"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= feedbackRating
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-slate-200 hover:text-amber-200'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-3 text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                    {feedbackRating === 1 && '1/5 · Kurang Memuaskan'}
                    {feedbackRating === 2 && '2/5 · Cukup Memuaskan'}
                    {feedbackRating === 3 && '3/5 · Baik & Bermanfaat'}
                    {feedbackRating === 4 && '4/5 · Sangat Baik & Interaktif'}
                    {feedbackRating === 5 && '5/5 · Luar Biasa & Menginspirasi! 🔥'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Ulasan &amp; Masukan untuk Pemateri
                </label>
                <textarea
                  required
                  rows={4}
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                  placeholder="Tuliskan pengalaman belajar Anda, kejelasan penjelasan pemateri, dan saran perbaikan sesi berikutnya..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setFeedbackModalEvent(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingFeedback}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors shadow-xs"
                >
                  {isSubmittingFeedback ? 'Menyimpan...' : 'Kirim Umpan Balik'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Event Modal */}
      {showCreateEventModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl border border-slate-100 my-8">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Tambah Event &amp; Sesi Google Meet Baru
                  </h3>
                  <p className="text-xs text-slate-500">
                    Terbitkan jadwal webinar, mentoring, atau kelas daring baru untuk seluruh peserta.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateEventModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleCreateEventSubmit(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Judul Event / Sesi <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newEventTitle}
                  onChange={(e) => setNewEventTitle(e.target.value)}
                  placeholder="Contoh: Webinar Strategi Marketing & Pitch Deck Startup 2026"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kategori Sesi <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={newEventCategory}
                    onChange={(e) => setNewEventCategory(e.target.value as EventCategory)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="Live Class (ILT)">Live Class (ILT)</option>
                    <option value="Mentoring">Mentoring</option>
                    <option value="Webinar">Webinar</option>
                    <option value="Konsultasi">Konsultasi</option>
                    <option value="Workshop">Workshop</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Fasilitator / Pemateri <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newEventFacilitator}
                    onChange={(e) => setNewEventFacilitator(e.target.value)}
                    placeholder="Nama Dosen / Mentor"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Jadwal Pelaksanaan (Tanggal &amp; Jam) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={newEventScheduledAt}
                    onChange={(e) => setNewEventScheduledAt(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Durasi (Menit)
                    </label>
                    <input
                      type="number"
                      min={15}
                      max={480}
                      value={newEventDuration}
                      onChange={(e) => setNewEventDuration(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Kapasitas
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={5000}
                      value={newEventCapacity}
                      onChange={(e) => setNewEventCapacity(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tautan Google Meet <span className="text-red-500">*</span>
                </label>
                <input
                  type="url"
                  required
                  value={newEventMeetUrl}
                  onChange={(e) => setNewEventMeetUrl(e.target.value)}
                  placeholder="https://meet.google.com/xxx-yyyy-zzz"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Deskripsi Ringkas Sesi <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={newEventDescription}
                  onChange={(e) => setNewEventDescription(e.target.value)}
                  placeholder="Deskripsikan agenda pembahasan, target audiens, dan persiapan sebelum sesi dimulai..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateEventModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isCreatingEvent}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors shadow-xs"
                >
                  {isCreatingEvent ? 'Menerbitkan...' : 'Terbitkan Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
