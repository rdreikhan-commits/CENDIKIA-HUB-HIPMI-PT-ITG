import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Link2,
  LogIn,
  MessageSquare,
  TrendingUp,
  Video,
} from 'lucide-react';
import { HERO_IMAGE_URL, STARTER_MATERIALS } from '../data/starterData';
import {
  CertificateRecord,
  Course,
  Enrollment,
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
}) => {
  const [certModalCourse, setCertModalCourse] = useState<Course | null>(null);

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
    const studentName = profile?.displayName || 'Mahasiswa CendekiaHub';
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
<p style="font-size:12px;color:#2563eb;font-weight:600">TRANSKRIP AKADEMIK SEMENTARA · CENDEKIAHUB</p>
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
      recipientName: profile?.displayName || 'Pembelajar CendekiaHub',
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
    <div className="space-y-8">
      {/* Hero / Welcome Banner */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 lg:p-8 flex flex-col justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <p className="text-xs font-medium text-blue-600">
                {userLoggedIn
                  ? isMahasiswa
                    ? `Portal Akademik Mahasiswa · ${profile?.department || 'Lintas Program Studi'}`
                    : `Portal ${ROLE_LABELS[effectiveRole]}${profile?.department ? ` · ${profile.department}` : ''}`
                  : 'Selamat Datang di CendekiaHub'}
              </p>
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">
              {userLoggedIn
                ? isMahasiswa
                  ? `Ringkasan Studi Mahasiswa, ${profile?.displayName || 'Mahasiswa'}`
                  : `Selamat belajar kembali, ${profile?.displayName || 'Pembelajar'}`
                : 'Platform Pembelajaran Universal untuk Segala Bidang Ilmu'}
            </h1>
            <p className="text-sm lg:text-base text-slate-600 mt-3 leading-relaxed max-w-2xl">
              {userLoggedIn
                ? isMahasiswa
                  ? 'Kelola mata kuliah aktif (KRS), pantau akumulasi SKS ekuivalen, unduh modul perkuliahan, jadwal UTS/UAS, dan transkrip akademik Anda.'
                  : 'Pantau penyelesaian modul unduhan, hasil kuis daring, dan jadwal ujian Anda dalam satu tempat.'
                : 'Unduh materi belajar untuk akses luring, kerjakan kuis daring berbatas waktu, ikuti forum diskusi, dan kelola kursus Anda sesuai peran.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {!userLoggedIn ? (
              <>
                <button
                  onClick={onOpenAuth}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4" />
                  Masuk / Daftar Akun
                </button>
                <button
                  onClick={onNavigateCatalog}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4" />
                  Jelajahi Katalog
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={onNavigateCatalog}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4" />
                  {isMahasiswa ? 'Ambil Mata Kuliah' : 'Jelajahi Kursus'}
                </button>
                <button
                  onClick={onNavigateExams}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <Clock className="w-4 h-4" />
                  {isMahasiswa ? 'Jadwal UTS / UAS' : 'Cek Jadwal Ujian'}
                </button>
                {onNavigateEvents && (
                  <button
                    onClick={onNavigateEvents}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    <Video className="w-4 h-4 text-blue-600" />
                    Event & Google Meet
                  </button>
                )}
                {isMahasiswa && (
                  <button
                    onClick={downloadAcademicTranscript}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    <FileText className="w-4 h-4 text-blue-600" />
                    Unduh Transkrip
                  </button>
                )}
                {!isMahasiswa && effectiveRole === 'pelajar' && onNavigateSubscription && (
                  <button
                    onClick={onNavigateSubscription}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    Jadi Instruktur
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        <div className="lg:col-span-5 min-h-[200px] lg:min-h-full bg-slate-100 relative">
          <CourseThumbnail
            src={HERO_IMAGE_URL}
            alt="Ruang belajar digital CendekiaHub"
            category="CendekiaHub LMS"
          />
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>{isMahasiswa ? 'Mata Kuliah & SKS' : 'Kursus Diikuti'}</span>
            <BookOpen className="w-4 h-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {isMahasiswa ? `${totalSks} SKS` : activeEnrollments.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {isMahasiswa
              ? `${activeEnrollments.length} mata kuliah aktif (${completedSks} SKS lulus)`
              : `${completedCourses.length} selesai dari ${activeEnrollments.length} kursus aktif`}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>{isMahasiswa ? 'Modul Kuliah Diunduh' : 'Materi Selesai & Diunduh'}</span>
            <Download className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {totalCompletedMaterials}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {totalDownloaded} berkas diunduh luring
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>{isMahasiswa ? 'IPK Simulasi Evaluasi' : 'Rata-Rata Nilai Kuis'}</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {isMahasiswa
              ? simulatedIpk
              : attempts.length > 0
                ? `${avgQuizScore}`
                : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {isMahasiswa
              ? `Rata-rata nilai ${avgQuizScore}/100 (${attempts.length} evaluasi)`
              : `Dari ${attempts.length} percobaan kuis`}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>{isMahasiswa ? 'Sertifikat & Kelulusan' : 'Sertifikat Kelulusan'}</span>
            <Award className="w-4 h-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {issuedCertificateCount}
          </p>
          <div className="mt-1 flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-500">Terbit otomatis 100% materi</span>
            {userLoggedIn && onOpenProfile && (
              <button
                onClick={() => onOpenProfile()}
                className="font-medium text-blue-600 hover:underline whitespace-nowrap"
              >
                Lihat Profil
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Grid: Enrolled Progress + Score Trend & Upcoming Exams */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-semibold text-slate-900">Progres Kursus Anda</h2>
            <button
              onClick={onNavigateCatalog}
              className="text-xs font-medium text-blue-600 hover:underline whitespace-nowrap"
            >
              Lihat Semua Kursus
            </button>
          </div>

          {enrollments.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-slate-200 rounded-lg px-4">
              <GraduationCap className="w-8 h-8 text-slate-400 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-800">
                Belum ada kursus yang diikuti
              </p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Pilih kursus dari katalog untuk mulai mengunduh materi dan mengerjakan kuis.
              </p>
              <button
                onClick={onNavigateCatalog}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors"
              >
                Pilih Kursus Pertama
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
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
                    className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                        <span>{course.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{course.level}</span>
                        {!isActive && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-blue-700 font-medium">
                              Siap Masuk Kelas
                            </span>
                          </>
                        )}
                        {hasCertificate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Selesai
                            </span>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectCourse(course.id)}
                        className="text-left text-sm font-semibold text-slate-900 hover:text-blue-700 transition-colors truncate block max-w-full"
                      >
                        {course.title}
                      </button>
                      {isActive && !hasCertificate && nextPendingMat && nextDeadlineInfo && (
                        <p
                          className={`text-[11px] mt-1 inline-flex items-center gap-1 tabular-nums ${
                            nextDeadlineInfo.tone === 'overdue'
                              ? 'text-red-600 font-medium'
                              : nextDeadlineInfo.tone === 'soon'
                                ? 'text-amber-700 font-medium'
                                : 'text-slate-500'
                          }`}
                        >
                          <CalendarClock className="w-3 h-3 shrink-0" />
                          Tenggat {nextPendingMat.title}: {nextDeadlineInfo.formattedDate}
                        </p>
                      )}
                      <div className="mt-2.5 flex items-center gap-3">
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              hasCertificate ? 'bg-emerald-600' : 'bg-blue-600'
                            }`}
                            style={{ width: `${enrollment.progressPercent}%` }}
                          />
                        </div>
                        <span className="text-xs font-mono font-medium text-slate-700 tabular-nums shrink-0">
                          {enrollment.progressPercent}%
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {hasCertificate && (
                        <button
                          onClick={() => setCertModalCourse(course)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 transition-colors whitespace-nowrap"
                        >
                          <Award className="w-3.5 h-3.5" />
                          Pratinjau Sertifikat
                        </button>
                      )}
                      <button
                        onClick={() => onSelectCourse(course.id)}
                        className="inline-flex items-center rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
                      >
                        {isActive ? 'Lanjut Belajar' : 'Masuk Kelas'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Daily Check-in Study Rhythm Widget (Dicoding-inspired) */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Daily Check-in</h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {checkInDates.length > 0
                    ? `${checkInDates.length} hari tercatat · Konsistensi belajar terjaga`
                    : 'Bangun ritme belajar rutin setiap hari'}
                </p>
              </div>
              <CalendarCheck2 className="w-5 h-5 text-blue-600 shrink-0" />
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Check-in rutin membantu Anda menuntaskan setiap modul sebelum tenggat dan menjaga konsistensi belajar.
            </p>
            <button
              type="button"
              onClick={handleDailyCheckIn}
              disabled={hasCheckedInToday}
              className={`w-full rounded-lg px-4 py-2 text-xs font-medium transition-colors ${
                hasCheckedInToday
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {hasCheckedInToday
                ? 'Check-in Hari Ini Tercatat ✓'
                : 'Tulis Check-in Hari Ini'}
            </button>
          </div>

          {/* Upcoming Events & Google Meet Widget (Asah My Schedule inspired) */}
          {events.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900">
                  Event & Google Meet Dekat
                </h2>
                {onNavigateEvents && (
                  <button
                    onClick={onNavigateEvents}
                    className="text-xs font-medium text-blue-600 hover:underline whitespace-nowrap"
                  >
                    Semua Event
                  </button>
                )}
              </div>
              <div className="divide-y divide-slate-100">
                {events.slice(0, 2).map((ev) => {
                  const reg = regByEventId.get(ev.id);
                  return (
                    <div key={ev.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] text-slate-500">
                            {ev.category} · {ev.facilitatorName}
                          </p>
                          <p className="text-sm font-medium text-slate-900 leading-snug mt-0.5">
                            {ev.title}
                          </p>
                          <p className="text-xs font-mono text-blue-600 mt-1 tabular-nums">
                            {formatShortIdDateTime(ev.scheduledAt)} · {ev.durationMinutes} mnt
                          </p>
                        </div>
                        {reg && (
                          <span
                            className={`text-[11px] font-medium px-2 py-0.5 rounded border whitespace-nowrap shrink-0 ${
                              reg.status === 'attending'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-blue-50 text-blue-700 border-blue-200'
                            }`}
                          >
                            {reg.status === 'attending' ? 'Attending' : 'Terdaftar'}
                          </span>
                        )}
                      </div>
                      <a
                        href={ev.meetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          if (userLoggedIn && onMarkAttending) {
                            void onMarkAttending(ev);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                      >
                        <Video className="w-3.5 h-3.5" />
                        Gabung Google Meet
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Presensi Event Summary (Asah Attendances inspired) */}
          {eventRegistrations.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-semibold text-slate-900">Presensi Sesi</h2>
                {onNavigateEvents && (
                  <button
                    onClick={onNavigateEvents}
                    className="text-xs font-medium text-blue-600 hover:underline whitespace-nowrap"
                  >
                    Detail Presensi
                  </button>
                )}
              </div>
              <div className="divide-y divide-slate-100">
                {eventRegistrations.slice(0, 3).map((reg) => (
                  <div
                    key={reg.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="font-medium text-slate-800 truncate">{reg.eventTitle}</span>
                    <span
                      className={`px-2 py-0.5 rounded border font-medium whitespace-nowrap shrink-0 ${
                        reg.status === 'attending'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-blue-50 text-blue-700 border-blue-200'
                      }`}
                    >
                      {reg.status === 'attending' ? 'Attending' : 'Terdaftar'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quiz Score Trend */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-1">Tren Nilai Kuis</h2>
            <p className="text-xs text-slate-500 mb-4">
              Riwayat skor pengerjaan kuis daring terbaru
            </p>
            {recentScores.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center border border-dashed border-slate-200 rounded-lg">
                Kerjakan kuis pertama Anda untuk melihat grafik tren skor.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex items-end gap-2 h-32 pt-4 px-2 border-b border-slate-200">
                  {recentScores.map((att, idx) => (
                    <div key={att.id || idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                      <span className="text-[11px] font-mono text-slate-600 tabular-nums">
                        {att.score}
                      </span>
                      <div
                        className={`w-full max-w-[36px] rounded-t-md ${
                          att.passed ? 'bg-blue-600' : 'bg-amber-500'
                        }`}
                        style={{ height: `${Math.max(12, att.score * 0.78)}%` }}
                        title={`Skor ${att.score} (${att.passed ? 'Lulus' : 'Mengulang'})`}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Percobaan Awal</span>
                  <span>Terbaru</span>
                </div>
              </div>
            )}
          </div>

          {/* Upcoming Exams Preview */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900">Jadwal Ujian Dekat</h2>
              <button
                onClick={onNavigateExams}
                className="text-xs font-medium text-blue-600 hover:underline whitespace-nowrap"
              >
                Atur Pengingat
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {examSchedules.slice(0, 3).map((exam) => (
                <div key={exam.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-xs text-slate-500 truncate">{exam.courseTitle}</p>
                  <p className="text-sm font-medium text-slate-900 mt-0.5">{exam.title}</p>
                  <p className="text-xs font-mono text-blue-600 mt-1 tabular-nums">
                    {new Date(exam.scheduledAt).toLocaleString('id-ID', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}{' '}
                    · {exam.durationMinutes} menit
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Important Links Panel (Asah Student Portal inspired) */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Link2 className="w-4 h-4 text-rose-600" />
              <h2 className="text-base font-semibold text-slate-900">Tautan Penting</h2>
            </div>
            <div className="flex flex-col gap-2 text-xs">
              <button
                type="button"
                onClick={onNavigateCatalog}
                className="text-left text-blue-600 hover:underline flex items-center gap-2"
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                Katalog Kursus & Modul Unduhan
              </button>
              {onNavigateEvents && (
                <button
                  type="button"
                  onClick={onNavigateEvents}
                  className="text-left text-blue-600 hover:underline flex items-center gap-2"
                >
                  <Video className="w-3.5 h-3.5 shrink-0" />
                  Jadwal Event, ILT & Link Google Meet
                </button>
              )}
              <button
                type="button"
                onClick={onNavigateExams}
                className="text-left text-blue-600 hover:underline flex items-center gap-2"
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                Kalender Ujian & Pengingat PWA
              </button>
              {onNavigateForum && (
                <button
                  type="button"
                  onClick={onNavigateForum}
                  className="text-left text-blue-600 hover:underline flex items-center gap-2"
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                  Forum Diskusi Akademik & Tanya Mentor
                </button>
              )}
              {onOpenProfile && (
                <button
                  type="button"
                  onClick={() => onOpenProfile()}
                  className="text-left text-blue-600 hover:underline flex items-center gap-2"
                >
                  <Award className="w-3.5 h-3.5 shrink-0" />
                  Profil Pembelajar & Sertifikat QR
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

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
    </div>
  );
};
