import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Lock,
  NotebookPen,
  Play,
  RotateCcw,
  UserCheck,
  Users,
  Video,
  XCircle,
} from 'lucide-react';
import {
  CertificateRecord,
  Course,
  Enrollment,
  EventItem,
  Material,
  Quiz,
  QuizAttempt,
} from '../types/lms';
import {
  formatShortIdDateTime,
  getModuleDeadlineStatus,
} from '../utils/dateDeadlines';
import { downloadMaterialFile } from '../utils/downloadMaterial';
import { MarkdownContent } from './MarkdownContent';

interface CourseDetailViewProps {
  course: Course;
  materials: Material[];
  quiz?: Quiz;
  enrollment?: Enrollment;
  quotaInfo: {
    maxQuota: number;
    enrolledCount: number;
    remainingSeats: number;
    isFull: boolean;
  };
  certificate?: CertificateRecord;
  attempts: QuizAttempt[];
  events?: EventItem[];
  userLoggedIn: boolean;
  onBack: () => void;
  onRequireAuth: () => void;
  onEnroll: (course: Course) => Promise<void>;
  onRecordMaterial: (
    course: Course,
    materialId: string,
    markDownloaded: boolean,
    totalMaterials: number
  ) => Promise<void>;
  onSubmitQuiz: (
    course: Course,
    quiz: Quiz,
    answers: number[],
    durationSeconds: number,
    totalMaterials: number
  ) => Promise<{
    score: number;
    passed: boolean;
    correctCount: number;
    totalQuestions: number;
    wrongQuestionIndices: number[];
  } | null>;
  onOpenCertificateProfile?: (courseId: string) => void;
  onNavigateEvents?: () => void;
  onMarkAttending?: (event: EventItem) => Promise<void>;
}

export const CourseDetailView: React.FC<CourseDetailViewProps> = ({
  course,
  materials,
  quiz,
  enrollment,
  quotaInfo,
  certificate,
  attempts,
  events = [],
  userLoggedIn,
  onBack,
  onRequireAuth,
  onEnroll,
  onRecordMaterial,
  onSubmitQuiz,
  onOpenCertificateProfile,
  onNavigateEvents,
  onMarkAttending,
}) => {
  const [activeTab, setActiveTab] = useState<'material' | 'quiz'>('material');
  const [sidebarTab, setSidebarTab] = useState<'modules' | 'notes'>('modules');
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('');
  const [enrolling, setEnrolling] = useState(false);

  const notesStorageKey = `cendekia_notes_${course.id}`;
  const [studyNotes, setStudyNotes] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    try {
      return localStorage.getItem(notesStorageKey) || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      setStudyNotes(localStorage.getItem(notesStorageKey) || '');
    } catch {
      setStudyNotes('');
    }
  }, [notesStorageKey]);

  const handleNotesChange = (val: string) => {
    setStudyNotes(val);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(notesStorageKey, val);
      } catch {
        // Ignore quota errors
      }
    }
  };

  // Quiz state
  const [quizPhase, setQuizPhase] = useState<'intro' | 'active' | 'result'>('intro');
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [quizStartTime, setQuizStartTime] = useState<number>(0);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [lastResult, setLastResult] = useState<{
    score: number;
    passed: boolean;
    correctCount: number;
    totalQuestions: number;
    wrongQuestionIndices: number[];
  } | null>(null);

  const sortedMaterials = useMemo(
    () => [...materials].sort((a, b) => a.orderIndex - b.orderIndex),
    [materials]
  );

  const completedIds = enrollment?.completedMaterialIds || [];
  const isEnrolled =
    enrollment?.status === 'in_progress' || enrollment?.status === 'completed';

  const isMaterialUnlocked = (idx: number): boolean => {
    if (!isEnrolled) return false;
    if (idx === 0) return true;
    return sortedMaterials.slice(0, idx).every((m) => completedIds.includes(m.id));
  };

  const firstPendingIndex = useMemo(() => {
    const idx = sortedMaterials.findIndex((m) => !completedIds.includes(m.id));
    return idx === -1 ? Math.max(0, sortedMaterials.length - 1) : idx;
  }, [sortedMaterials, completedIds]);

  useEffect(() => {
    if (sortedMaterials.length === 0) return;
    const currentIdx = sortedMaterials.findIndex((m) => m.id === selectedMaterialId);
    if (currentIdx === -1 || !isMaterialUnlocked(currentIdx)) {
      const targetIdx = isEnrolled ? firstPendingIndex : 0;
      setSelectedMaterialId(sortedMaterials[targetIdx]?.id || sortedMaterials[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortedMaterials, selectedMaterialId, isEnrolled, firstPendingIndex]);

  const activeMaterialIndex = Math.max(
    0,
    sortedMaterials.findIndex((m) => m.id === selectedMaterialId)
  );
  const activeMaterial = sortedMaterials[activeMaterialIndex] || sortedMaterials[0];

  const handleFinishQuiz = async () => {
    if (!quiz || submittingQuiz) return;
    setSubmittingQuiz(true);
    const elapsed = Math.max(1, Math.round((Date.now() - quizStartTime) / 1000));
    const res = await onSubmitQuiz(
      course,
      quiz,
      selectedAnswers,
      elapsed,
      sortedMaterials.length
    );
    if (res) {
      setLastResult(res);
      setQuizPhase('result');
    }
    setSubmittingQuiz(false);
  };

  // Timer effect
  useEffect(() => {
    if (quizPhase !== 'active') return;
    if (secondsLeft <= 0) {
      void handleFinishQuiz();
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizPhase, secondsLeft]);

  const completedCount = completedIds.length;
  const totalMaterialsCount = Math.max(
    1,
    sortedMaterials.length || course.materialCount || 1
  );
  const materialPercent = Math.min(
    100,
    Math.round((completedCount / totalMaterialsCount) * 100)
  );
  const hasCompletedAllMaterials =
    isEnrolled &&
    (Boolean(certificate) ||
      (sortedMaterials.length > 0 &&
        sortedMaterials.every((m) => completedIds.includes(m.id))));
  const remainingModulesForQuiz = Math.max(
    0,
    sortedMaterials.filter((m) => !completedIds.includes(m.id)).length
  );
  const isQuizUnlocked = isEnrolled && hasCompletedAllMaterials;

  const startQuiz = () => {
    if (!userLoggedIn) {
      onRequireAuth();
      return;
    }
    if (!quiz || !isQuizUnlocked) return;
    setSelectedAnswers(new Array(quiz.questions.length).fill(-1));
    setCurrentQIndex(0);
    setSecondsLeft(quiz.durationMinutes * 60);
    setQuizStartTime(Date.now());
    setQuizPhase('active');
  };

  const handleDownload = async (mat: Material) => {
    if (!isEnrolled) return;
    downloadMaterialFile(mat, course.title);
    if (userLoggedIn) {
      await onRecordMaterial(course, mat.id, true, sortedMaterials.length);
    }
  };

  const handleMarkCompleted = async (mat: Material) => {
    if (!userLoggedIn) {
      onRequireAuth();
      return;
    }
    if (!isEnrolled) return;
    await onRecordMaterial(course, mat.id, false, sortedMaterials.length);
  };

  const handleEnrollClick = async () => {
    if (!userLoggedIn) {
      onRequireAuth();
      return;
    }
    if (quotaInfo.isFull) return;
    setEnrolling(true);
    try {
      await onEnroll(course);
    } finally {
      setEnrolling(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const courseAttempts = attempts.filter((a) => a.courseId === course.id);
  const courseEvents = useMemo(
    () => events.filter((ev) => ev.courseId === course.id),
    [events, course.id]
  );
  const nextCourseEvent = courseEvents[0];
  const prevMaterial = activeMaterialIndex > 0 ? sortedMaterials[activeMaterialIndex - 1] : undefined;
  const nextMaterial = sortedMaterials[activeMaterialIndex + 1];
  const isActiveCompleted = Boolean(
    activeMaterial && completedIds.includes(activeMaterial.id)
  );
  const activeDeadline = activeMaterial
    ? getModuleDeadlineStatus(activeMaterial.deadlineAt, isActiveCompleted)
    : null;

  const selectMaterial = (matId: string) => {
    setActiveTab('material');
    setSelectedMaterialId(matId);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCompleteAndAdvance = async (mat: Material) => {
    if (!userLoggedIn) {
      onRequireAuth();
      return;
    }
    if (!isEnrolled) return;
    if (!completedIds.includes(mat.id)) {
      await onRecordMaterial(course, mat.id, false, sortedMaterials.length);
    }
    if (nextMaterial) {
      selectMaterial(nextMaterial.id);
    } else if (quiz) {
      setActiveTab('quiz');
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Katalog
        </button>

        {!isEnrolled ? (
          quotaInfo.isFull ? (
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2 tabular-nums">
              <Users className="w-3.5 h-3.5 shrink-0" />
              Kuota Penuh ({quotaInfo.enrolledCount}/{quotaInfo.maxQuota})
            </span>
          ) : (
            <button
              disabled={enrolling}
              onClick={() => void handleEnrollClick()}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              <UserCheck className="w-4 h-4" />
              {enrolling
                ? 'Mendaftar...'
                : `Daftar & Mulai Belajar (Sisa ${quotaInfo.remainingSeats} kursi)`}
            </button>
          )
        ) : (
          <div className="flex items-center gap-3 text-xs text-slate-600 tabular-nums">
            <span>
              Materi Selesai:{' '}
              <strong className="font-mono text-slate-900">
                {completedCount}/{totalMaterialsCount}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Progres:{' '}
              <strong className="font-mono font-semibold text-blue-700">
                {Math.max(enrollment?.progressPercent || 0, materialPercent)}%
              </strong>
            </span>
          </div>
        )}
      </div>

      {/* Course Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
          <span>{course.category}</span>
          <span aria-hidden="true">·</span>
          <span>{course.level}</span>
          <span aria-hidden="true">·</span>
          <span>Pengajar: {course.instructorName}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{totalMaterialsCount} Modul Berurutan</span>
          <span aria-hidden="true">·</span>
          <span
            className={`inline-flex items-center gap-1 font-medium tabular-nums ${
              quotaInfo.isFull ? 'text-red-600' : 'text-emerald-700'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            Kuota: {quotaInfo.enrolledCount}/{quotaInfo.maxQuota} (
            {quotaInfo.isFull ? 'Penuh' : `Sisa ${quotaInfo.remainingSeats}`})
          </span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900">{course.title}</h1>
        <p className="text-sm text-slate-600 mt-2 max-w-3xl leading-relaxed">
          {course.description}
        </p>
      </div>

      {/* Automatic Certificate Issuance Banner */}
      {hasCompletedAllMaterials && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Award className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-900">
                100% Materi Selesai — Sertifikat Digital Resmi & QR Verifikasi Telah Terbit
              </p>
              <p className="text-xs text-slate-700 mt-0.5 tabular-nums">
                {certificate
                  ? `Nomor Sertifikat: ${certificate.certificateNumber} · Kode QR: ${certificate.verificationCode}`
                  : 'Sertifikat kelulusan digital Anda sedang disiapkan di Profil Anda.'}
              </p>
            </div>
          </div>
          {onOpenCertificateProfile && (
            <button
              onClick={() => onOpenCertificateProfile(course.id)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Award className="w-3.5 h-3.5" />
              Pratinjau Sertifikat & QR
            </button>
          )}
        </div>
      )}

      {/* Related Live Event / Google Meet Session Banner */}
      {nextCourseEvent && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Video className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-500">
                {nextCourseEvent.category} · Fasilitator: {nextCourseEvent.facilitatorName}
              </p>
              <p className="text-sm font-semibold text-slate-900 truncate">
                {nextCourseEvent.title}
              </p>
              <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                Jadwal Google Meet: {formatShortIdDateTime(nextCourseEvent.scheduledAt)} ({nextCourseEvent.durationMinutes} mnt)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onNavigateEvents && (
              <button
                type="button"
                onClick={onNavigateEvents}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                Semua Event
              </button>
            )}
            <a
              href={nextCourseEvent.meetUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                if (userLoggedIn && onMarkAttending) {
                  void onMarkAttending(nextCourseEvent);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              <Video className="w-3.5 h-3.5" />
              Gabung Google Meet
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}

      {/* Two-zone study workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Curriculum Sidebar (Dicoding-inspired Daftar Modul / Catatan Belajar) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7.5rem)] lg:overflow-y-auto bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          {/* Active Course Mini Progress Card */}
          <div className="pb-3 border-b border-slate-200 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-500">Kelas Aktif</span>
              <span className="font-mono font-semibold text-blue-700 tabular-nums">
                {completedCount}/{totalMaterialsCount} modul · {materialPercent}%
              </span>
            </div>
            <p className="text-sm font-semibold text-slate-900 leading-snug line-clamp-2">
              {course.title}
            </p>
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full transition-all"
                style={{ width: `${materialPercent}%` }}
              />
            </div>
          </div>

          {/* Sidebar Segmented Tabs: Daftar Modul | Catatan Belajar */}
          <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setSidebarTab('modules')}
              className={`rounded-md py-1.5 px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                sidebarTab === 'modules'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Daftar Modul
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab('notes')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                sidebarTab === 'notes'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <NotebookPen className="w-3.5 h-3.5" />
              Catatan Belajar
            </button>
          </div>

          {sidebarTab === 'notes' ? (
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-slate-500">
                  Catatan pribadi tersimpan otomatis di peramban Anda.
                </p>
                {activeMaterial && (
                  <button
                    type="button"
                    onClick={() =>
                      handleNotesChange(
                        `${studyNotes ? `${studyNotes.trimEnd()}\n\n` : ''}[${activeMaterial.title}]\n- `
                      )
                    }
                    className="text-[11px] font-medium text-blue-600 hover:underline whitespace-nowrap shrink-0"
                  >
                    + Sisipkan Modul
                  </button>
                )}
              </div>
              <textarea
                rows={12}
                value={studyNotes}
                onChange={(e) => handleNotesChange(e.target.value)}
                placeholder="Tulis poin penting, pertanyaan untuk dosen/mentor, atau rangkuman belajar..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 focus:bg-white px-3 py-2.5 text-xs text-slate-800 leading-relaxed focus:outline-none focus:border-blue-400"
              />
              <p className="text-[11px] text-slate-400 tabular-nums">
                {studyNotes.length} karakter · Tersimpan lokal
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {sortedMaterials.map((mat, idx) => {
                const isCompleted = completedIds.includes(mat.id);
                const isDownloaded = enrollment?.downloadedMaterialIds.includes(mat.id);
                const unlocked = isMaterialUnlocked(idx);
                const isSelected =
                  isEnrolled && activeTab === 'material' && activeMaterial?.id === mat.id;
                const deadlineInfo = getModuleDeadlineStatus(mat.deadlineAt, isCompleted);

                return (
                  <button
                    key={mat.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      if (!unlocked) return;
                      selectMaterial(mat.id);
                    }}
                    className={`w-full text-left rounded-lg p-3 transition-colors flex items-start gap-3 ${
                      !unlocked
                        ? 'bg-slate-50/70 text-slate-400 border border-transparent cursor-not-allowed'
                        : isSelected
                          ? 'bg-blue-50 text-blue-900 border border-blue-200'
                          : 'hover:bg-slate-50 text-slate-800 border border-transparent'
                    }`}
                  >
                    {!unlocked ? (
                      <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    ) : isCompleted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <FileText className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium leading-snug">{mat.title}</p>
                      <p className="text-xs text-slate-500 mt-1 tabular-nums">
                        {!isEnrolled
                          ? 'Terkunci · Daftar kelas dahulu'
                          : !unlocked
                            ? `Terkunci · Selesaikan Modul ${idx} dahulu`
                            : `${mat.fileType} · ${mat.durationMinutes} mnt${isDownloaded ? ' · Diunduh' : ''}`}
                      </p>
                      {deadlineInfo && (
                        <p
                          className={`text-[11px] mt-1 inline-flex items-center gap-1 tabular-nums ${
                            deadlineInfo.tone === 'completed'
                              ? 'text-emerald-700'
                              : deadlineInfo.tone === 'overdue'
                                ? 'text-red-600 font-medium'
                                : deadlineInfo.tone === 'soon'
                                  ? 'text-amber-700 font-medium'
                                  : 'text-slate-500'
                          }`}
                        >
                          <CalendarClock className="w-3 h-3 shrink-0" />
                          Deadline: {deadlineInfo.formattedDate}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}

              {quiz && (
                <button
                  type="button"
                  onClick={() => {
                    if (isEnrolled) setActiveTab('quiz');
                  }}
                  disabled={!isEnrolled}
                  className={`w-full text-left rounded-lg p-3 transition-colors flex items-start gap-3 ${
                    !isEnrolled
                      ? 'bg-slate-50/70 text-slate-400 border border-transparent cursor-not-allowed'
                      : activeTab === 'quiz'
                        ? 'bg-blue-50 text-blue-900 border border-blue-200'
                        : 'hover:bg-slate-50 text-slate-800 border border-transparent'
                  }`}
                >
                  {isQuizUnlocked ? (
                    <ClipboardCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  ) : (
                    <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-snug">Kuis Daring: {quiz.title}</p>
                    <p className="text-xs text-slate-500 mt-1 tabular-nums">
                      {!isEnrolled
                        ? 'Terkunci · Daftar kelas dahulu'
                        : !isQuizUnlocked
                          ? `Terkunci · Selesaikan ${remainingModulesForQuiz} modul lagi (100%)`
                          : `${quiz.questions.length} soal · ${quiz.durationMinutes} menit · Lulus ≥${quiz.passingScore}`}
                    </p>
                  </div>
                </button>
              )}
            </div>
          )}
        </aside>

        {/* Main Reading / Enrollment Quota Gate / Quiz Stage */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 lg:p-8">
          {!isEnrolled ? (
            <div className="py-8 max-w-xl mx-auto text-center space-y-4">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center mx-auto ${
                  quotaInfo.isFull
                    ? 'bg-red-50 text-red-600'
                    : 'bg-blue-50 text-blue-600'
                }`}
              >
                <Users className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                {quotaInfo.isFull
                  ? 'Kuota Peserta Kelas Sudah Penuh'
                  : 'Daftar ke Kelas Ini & Mulai Belajar'}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {quotaInfo.isFull
                  ? `Kapasitas kelas "${course.title}" telah mencapai batas maksimal (${quotaInfo.enrolledCount}/${quotaInfo.maxQuota} peserta). Silakan pilih kelas lain atau tunggu penambahan kuota oleh ${course.instructorName}.`
                  : `Pendaftaran menggunakan sistem kuota langsung tanpa menunggu persetujuan. Saat ini tersedia ${quotaInfo.remainingSeats} dari ${quotaInfo.maxQuota} kursi. Setelah mendaftar, Anda dapat langsung membuka Modul 1 dan menyelesaikan materi secara berurutan.`}
              </p>

              <div className="max-w-xs mx-auto space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                  <span>Keterisian Kuota</span>
                  <strong className="font-mono text-slate-900">
                    {quotaInfo.enrolledCount} / {quotaInfo.maxQuota}
                  </strong>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      quotaInfo.isFull ? 'bg-red-500' : 'bg-blue-600'
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round((quotaInfo.enrolledCount / Math.max(1, quotaInfo.maxQuota)) * 100)
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div className="pt-2">
                {quotaInfo.isFull ? (
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center gap-2 rounded-lg bg-slate-200 px-5 py-2.5 text-sm font-medium text-slate-500 cursor-not-allowed"
                  >
                    <Lock className="w-4 h-4" />
                    Kuota Penuh ({quotaInfo.enrolledCount}/{quotaInfo.maxQuota})
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={enrolling}
                    onClick={() => void handleEnrollClick()}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    <UserCheck className="w-4 h-4" />
                    {enrolling ? 'Memproses Pendaftaran...' : 'Daftar & Masuk Kelas Sekarang'}
                  </button>
                )}
              </div>
            </div>
          ) : activeTab === 'material' && activeMaterial ? (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <p className="text-xs text-slate-500 mb-1 tabular-nums">
                    Modul {activeMaterialIndex + 1} dari {sortedMaterials.length} · Berkas Unduhan:{' '}
                    {activeMaterial.fileName} ({activeMaterial.fileSizeLabel})
                  </p>
                  <h2 className="text-xl font-bold text-slate-900">{activeMaterial.title}</h2>
                  {activeDeadline && (
                    <p
                      className={`mt-1.5 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium tabular-nums ${
                        activeDeadline.tone === 'completed'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : activeDeadline.tone === 'overdue'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : activeDeadline.tone === 'soon'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                      {activeDeadline.label}: {activeDeadline.formattedDate}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={() => void handleDownload(activeMaterial)}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    <Download className="w-4 h-4 text-blue-600" />
                    Unduh Materi ({activeMaterial.fileType})
                  </button>
                  <button
                    onClick={() => void handleMarkCompleted(activeMaterial)}
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      isActiveCompleted
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {isActiveCompleted ? 'Modul Selesai' : 'Tandai Selesai'}
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-sm text-slate-700 leading-relaxed">
                <strong className="text-slate-900">Ringkasan Modul:</strong> {activeMaterial.summary}
              </div>

              <article className="py-1">
                <MarkdownContent content={activeMaterial.contentMarkdown} />
              </article>

              {/* Sequential Progression Footer */}
              <div className="pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {prevMaterial && (
                    <button
                      type="button"
                      onClick={() => selectMaterial(prevMaterial.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Modul Sebelumnya
                    </button>
                  )}
                  <p className="text-xs text-slate-500">
                    {isActiveCompleted
                      ? nextMaterial
                        ? `Modul ${activeMaterialIndex + 1} tuntas.`
                        : 'Seluruh modul tuntas 100%.'
                      : 'Baca & tandai selesai untuk membuka modul berikutnya.'}
                  </p>
                </div>

                {!isActiveCompleted ? (
                  <button
                    type="button"
                    onClick={() => void handleCompleteAndAdvance(activeMaterial)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {nextMaterial ? 'Selesai & Lanjut ke Modul Berikutnya' : quiz ? 'Selesai & Buka Kuis' : 'Tandai Modul Selesai'}
                  </button>
                ) : nextMaterial ? (
                  <button
                    type="button"
                    onClick={() => selectMaterial(nextMaterial.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    Lanjut ke Modul Berikutnya
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : quiz ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab('quiz')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                  >
                    Buka Kuis Daring
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : null}
              </div>
            </div>
          ) : activeTab === 'quiz' && quiz ? (
            !isQuizUnlocked ? (
              <div className="py-8 max-w-xl mx-auto text-center space-y-4">
                <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto">
                  <Lock className="w-6 h-6" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">
                  Kuis Daring Terkunci Hingga 100% Materi Selesai
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed tabular-nums">
                  Anda baru menyelesaikan{' '}
                  <strong className="text-slate-900">
                    {completedCount} dari {sortedMaterials.length} modul
                  </strong>
                  . Selesaikan seluruh modul secara berurutan untuk membuka Kuis Daring{' '}
                  <strong className="text-slate-900">{quiz.title}</strong>.
                </p>
                <div className="max-w-xs mx-auto">
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all"
                      style={{ width: `${materialPercent}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('material');
                    const target = sortedMaterials[firstPendingIndex] || sortedMaterials[0];
                    if (target) setSelectedMaterialId(target.id);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors"
                >
                  Lanjutkan Modul Aktif
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div>
                {quizPhase === 'intro' && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-bold text-slate-900">{quiz.title}</h2>
                      <p className="text-sm text-slate-600 mt-1">{quiz.description}</p>
                    </div>

                    <div className="grid grid-cols-3 gap-4 py-4 border-y border-slate-200">
                      <div>
                        <p className="text-xs text-slate-500">Jumlah Soal</p>
                        <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                          {quiz.questions.length} Butir
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Batas Waktu</p>
                        <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                          {quiz.durationMinutes} Menit
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Syarat Lulus</p>
                        <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                          Skor {quiz.passingScore}
                        </p>
                      </div>
                    </div>

                    {courseAttempts.length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 mb-2">
                          Riwayat Percobaan Anda
                        </h3>
                        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                          {courseAttempts.slice(0, 3).map((att) => (
                            <div
                              key={att.id}
                              className="px-4 py-2.5 flex items-center justify-between text-xs"
                            >
                              <span className="text-slate-600 tabular-nums">
                                {new Date(att.createdAtIso).toLocaleString('id-ID')}
                              </span>
                              <span
                                className={`font-mono font-semibold tabular-nums ${
                                  att.passed ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                Skor {att.score} ({att.passed ? 'Lulus' : 'Belum Lulus'})
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <button
                      onClick={startQuiz}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
                    >
                      <Play className="w-4 h-4" />
                      Mulai Kuis Daring Sekarang
                    </button>
                  </div>
                )}

                {quizPhase === 'active' && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                      <span className="text-xs font-medium text-slate-600 tabular-nums">
                        Pertanyaan {currentQIndex + 1} dari {quiz.questions.length}
                      </span>
                      <div
                        className={`inline-flex items-center gap-1.5 text-sm font-mono font-semibold tabular-nums ${
                          secondsLeft < 60 ? 'text-red-600' : 'text-slate-900'
                        }`}
                      >
                        <Clock className="w-4 h-4" />
                        {formatTimer(secondsLeft)}
                      </div>
                    </div>

                    {/* Question Navigator */}
                    <div className="flex flex-wrap gap-1.5">
                      {quiz.questions.map((q, idx) => {
                        const answered = selectedAnswers[idx] !== -1;
                        return (
                          <button
                            key={q.id}
                            onClick={() => setCurrentQIndex(idx)}
                            className={`w-8 h-8 rounded-md text-xs font-mono font-medium transition-colors tabular-nums ${
                              currentQIndex === idx
                                ? 'bg-blue-600 text-white'
                                : answered
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {idx + 1}
                          </button>
                        );
                      })}
                    </div>

                    <div>
                      <h3 className="text-base font-semibold text-slate-900 leading-relaxed mb-4">
                        {quiz.questions[currentQIndex].prompt}
                      </h3>
                      <div className="space-y-2.5">
                        {quiz.questions[currentQIndex].options.map((opt, oIdx) => {
                          const isPicked = selectedAnswers[currentQIndex] === oIdx;
                          return (
                            <button
                              key={oIdx}
                              onClick={() => {
                                const next = [...selectedAnswers];
                                next[currentQIndex] = oIdx;
                                setSelectedAnswers(next);
                              }}
                              className={`w-full text-left rounded-lg border p-3.5 text-sm transition-colors flex items-start gap-3 ${
                                isPicked
                                  ? 'border-blue-600 bg-blue-50 text-slate-900 font-medium'
                                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <span className="font-mono text-xs text-slate-500 mt-0.5">
                                {String.fromCharCode(65 + oIdx)}.
                              </span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                      <button
                        onClick={() => setCurrentQIndex((i) => Math.max(0, i - 1))}
                        disabled={currentQIndex === 0}
                        className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                      >
                        Sebelumnya
                      </button>

                      {currentQIndex < quiz.questions.length - 1 ? (
                        <button
                          onClick={() =>
                            setCurrentQIndex((i) => Math.min(quiz.questions.length - 1, i + 1))
                          }
                          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
                        >
                          Soal Berikutnya
                        </button>
                      ) : (
                        <button
                          onClick={() => void handleFinishQuiz()}
                          disabled={submittingQuiz}
                          className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                          {submittingQuiz ? 'Menilai...' : 'Kumpulkan Jawaban'}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {quizPhase === 'result' && lastResult && (
                  <div className="space-y-6">
                    <div
                      className={`rounded-xl border p-6 ${
                        lastResult.passed
                          ? 'bg-emerald-50 border-emerald-200'
                          : 'bg-amber-50 border-amber-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {lastResult.passed ? (
                          <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0" />
                        ) : (
                          <XCircle className="w-6 h-6 text-amber-700 shrink-0" />
                        )}
                        <div>
                          <h3 className="text-lg font-bold text-slate-900">
                            {lastResult.passed
                              ? 'Selamat! Anda Lulus Evaluasi Kuis'
                              : 'Skor Belum Memenuhi Batas Kelulusan'}
                          </h3>
                          <p className="text-sm text-slate-700 tabular-nums mt-0.5">
                            Skor Akhir: <strong>{lastResult.score}/100</strong> ({lastResult.correctCount} dari{' '}
                            {lastResult.totalQuestions} jawaban benar)
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="text-sm font-semibold text-slate-900">Pembahasan Jawaban</h4>
                      {quiz.questions.map((q, idx) => {
                        const userAnswer = selectedAnswers[idx];
                        const isCorrect = userAnswer === q.correctIndex;
                        return (
                          <div
                            key={q.id}
                            className="border border-slate-200 rounded-lg p-4 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-medium text-slate-900">
                                {idx + 1}. {q.prompt}
                              </p>
                              <span
                                className={`text-xs font-medium shrink-0 ${
                                  isCorrect ? 'text-emerald-700' : 'text-red-600'
                                }`}
                              >
                                {isCorrect ? 'Benar' : 'Salah'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600">
                              Jawaban benar: <strong>{q.options[q.correctIndex]}</strong>
                            </p>
                            <p className="text-xs text-slate-500 bg-slate-50 p-2.5 rounded-md">
                              {q.explanation}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    <button
                      onClick={startQuiz}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Ulangi Kuis
                    </button>
                  </div>
                )}
              </div>
            )
          ) : (
            <p className="text-sm text-slate-500">Pilih modul di sebelah kiri untuk mulai belajar.</p>
          )}
        </section>
      </div>
    </div>
  );
};
