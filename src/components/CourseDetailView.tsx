import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FolderGit2,
  Lock,
  MessageSquare,
  NotebookPen,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  UserCheck,
  Users,
  Video,
  XCircle,
} from 'lucide-react';
import {
  AiChatMessage,
  Assignment,
  AssignmentSubmission,
  CertificateRecord,
  Course,
  Enrollment,
  EventItem,
  EventRegistration,
  Material,
  ModuleQuiz,
  Quiz,
  QuizAttempt,
} from '../types/lms';
import {
  formatShortIdDateTime,
  getEventTimingStatus,
  getModuleDeadlineStatus,
} from '../utils/dateDeadlines';
import { downloadMaterialFile } from '../utils/downloadMaterial';
import { MarkdownContent } from './MarkdownContent';

function getYouTubeEmbedUrl(url?: string): string | null {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  if (match && match[2].length === 11) {
    return `https://www.youtube-nocookie.com/embed/${match[2]}`;
  }
  return null;
}

interface CourseDetailViewProps {
  course: Course;
  materials: Material[];
  quiz?: Quiz;
  moduleQuizzes?: ModuleQuiz[];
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
  eventRegistrations?: EventRegistration[];
  assignments?: Assignment[];
  submissions?: AssignmentSubmission[];
  currentUserId?: string;
  userLoggedIn: boolean;
  hideBackButton?: boolean;
  onBack: () => void;
  onRequireAuth: () => void;
  onEnroll: (course: Course) => Promise<void>;
  onRecordMaterial: (
    course: Course,
    materialId: string,
    markDownloaded: boolean,
    totalMaterials: number
  ) => Promise<void>;
  onSubmitModuleQuiz?: (
    course: Course,
    chapterNumber: number,
    quizId: string,
    answers: number[],
    totalQuestions: number,
    correctCount: number,
    score: number,
    passed: boolean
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
  onSubmitAssignment?: (
    courseId: string,
    assignmentId: string,
    workUrl: string,
    notes: string
  ) => Promise<boolean>;
  onAskAiMentor?: (params: {
    question: string;
    courseTitle?: string;
    materialTitle?: string;
    materialSummary?: string;
    history?: Array<{ sender: 'user' | 'assistant'; text: string }>;
  }) => Promise<{ success: boolean; answer: string; provider?: string }>;
  onOpenCertificateProfile?: (courseId: string) => void;
  onNavigateEvents?: () => void;
  onMarkAttending?: (event: EventItem) => Promise<void>;
}

export const CourseDetailView: React.FC<CourseDetailViewProps> = ({
  course,
  materials,
  quiz,
  moduleQuizzes = [],
  enrollment,
  quotaInfo,
  certificate,
  attempts,
  events = [],
  eventRegistrations = [],
  assignments = [],
  submissions = [],
  currentUserId,
  userLoggedIn,
  hideBackButton = false,
  onBack,
  onRequireAuth,
  onEnroll,
  onRecordMaterial,
  onSubmitModuleQuiz,
  onSubmitQuiz,
  onSubmitAssignment,
  onAskAiMentor,
  onOpenCertificateProfile,
  onNavigateEvents,
  onMarkAttending,
}) => {
  const [activeTab, setActiveTab] = useState<'material' | 'module_quiz' | 'quiz' | 'assignments' | 'ai_mentor'>('material');
  const [sidebarTab, setSidebarTab] = useState<'modules' | 'notes'>('modules');
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('');
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});
  const [activeModuleQuizChapter, setActiveModuleQuizChapter] = useState<number>(1);
  const [moduleQuizDraftAnswers, setModuleQuizDraftAnswers] = useState<Record<string, number[]>>({});
  const [moduleQuizRetakeIds, setModuleQuizRetakeIds] = useState<Record<string, boolean>>({});
  const [enrolling, setEnrolling] = useState(false);

  // AI Mentor Chat State
  const [aiChatHistory, setAiChatHistory] = useState<AiChatMessage[]>([
    {
      id: 'msg-welcome',
      sender: 'assistant',
      text: `Halo! Saya adalah **Mentor AI LIK Academy · By HIPMI PT ITG** 🚀.\n\nSaya siap membedah konsep materi **"${course.title}"**, memberikan tips bisnis praktis, hingga review alur logika tugas Anda. Ada yang ingin Anda tanyakan atau diskusikan?`,
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [aiInputText, setAiInputText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  // Assignment Submission State
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>(
    assignments[0]?.id || ''
  );
  const [assignmentWorkUrl, setAssignmentWorkUrl] = useState('');
  const [assignmentNotes, setAssignmentNotes] = useState('');
  const [submittingAssignment, setSubmittingAssignment] = useState(false);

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
    () =>
      [...materials].sort((a, b) => {
        const chA = a.chapterNumber ?? a.orderIndex;
        const chB = b.chapterNumber ?? b.orderIndex;
        if (chA !== chB) return chA - chB;
        return a.orderIndex - b.orderIndex;
      }),
    [materials]
  );

  const chapters = useMemo(() => {
    const groups: Array<{
      key: string;
      chapterNumber: number;
      chapterTitle: string;
      items: Array<{ material: Material; flatIndex: number }>;
    }> = [];
    const byKey = new Map<string, number>();

    sortedMaterials.forEach((mat, flatIndex) => {
      const chNum = mat.chapterNumber ?? flatIndex + 1;
      const chTitle = mat.chapterTitle || mat.title;
      const key = mat.chapterNumber !== undefined ? `ch-${chNum}` : `single-${mat.id}`;
      const existingIdx = byKey.get(key);
      if (existingIdx !== undefined) {
        groups[existingIdx].items.push({ material: mat, flatIndex });
      } else {
        byKey.set(key, groups.length);
        groups.push({
          key,
          chapterNumber: chNum,
          chapterTitle: chTitle,
          items: [{ material: mat, flatIndex }],
        });
      }
    });
    return groups;
  }, [sortedMaterials]);

  const completedIds = enrollment?.completedMaterialIds || [];
  const isEnrolled =
    enrollment?.status === 'in_progress' || enrollment?.status === 'completed';

  const submittedAssignmentIds = useMemo(() => {
    const set = new Set<string>();
    submissions.forEach((s) => {
      if (!currentUserId || s.userId === currentUserId) {
        set.add(s.assignmentId);
      }
    });
    return set;
  }, [submissions, currentUserId]);

  const isMaterialSubmissionMet = (mat?: Material): boolean => {
    if (!mat?.requiredAssignmentId) return true;
    const existsInCourse = assignments.some((a) => a.id === mat.requiredAssignmentId);
    if (!existsInCourse) return true;
    return submittedAssignmentIds.has(mat.requiredAssignmentId);
  };

  const requiredAssignmentIds = useMemo(
    () =>
      Array.from(
        new Set(
          sortedMaterials
            .map((m) => m.requiredAssignmentId)
            .filter((id): id is string => Boolean(id && assignments.some((a) => a.id === id)))
        )
      ),
    [sortedMaterials, assignments]
  );

  const allRequiredAssignmentsMet = requiredAssignmentIds.every((id) =>
    submittedAssignmentIds.has(id)
  );

  const moduleQuizByChapter = useMemo(() => {
    const map = new Map<number, ModuleQuiz>();
    moduleQuizzes.forEach((mq) => map.set(mq.chapterNumber, mq));
    return map;
  }, [moduleQuizzes]);

  const moduleQuizResults = enrollment?.moduleQuizResults || {};

  const isModuleQuizPassed = (chapterNum?: number): boolean => {
    if (!chapterNum) return true;
    const mq = moduleQuizByChapter.get(chapterNum);
    if (!mq) return true;
    return Boolean(moduleQuizResults[mq.id]?.passed);
  };

  const isChapterMaterialsAndSubmissionDone = (chapterNum: number): boolean => {
    const ch = chapters.find((c) => c.chapterNumber === chapterNum);
    if (!ch || ch.items.length === 0) return false;
    return ch.items.every(
      ({ material }) => completedIds.includes(material.id) && isMaterialSubmissionMet(material)
    );
  };

  const isModuleQuizUnlocked = (chapterNum: number): boolean => {
    if (!isEnrolled) return false;
    const ch = chapters.find((c) => c.chapterNumber === chapterNum);
    if (!ch || ch.items.length === 0) return false;
    const firstIdx = ch.items[0].flatIndex;
    const prevUnlocked = firstIdx === 0 || isMaterialUnlocked(firstIdx);
    return prevUnlocked && isChapterMaterialsAndSubmissionDone(chapterNum);
  };

  const allModuleQuizzesPassed = chapters.every((ch) => isModuleQuizPassed(ch.chapterNumber));

  const isMaterialUnlocked = (idx: number): boolean => {
    if (!isEnrolled) return false;
    if (idx === 0) return true;
    const targetChapter = sortedMaterials[idx]?.chapterNumber;
    return sortedMaterials.slice(0, idx).every((m) => {
      const doneAndSubmitted = completedIds.includes(m.id) && isMaterialSubmissionMet(m);
      if (!doneAndSubmitted) return false;
      if (
        m.chapterNumber !== undefined &&
        targetChapter !== undefined &&
        m.chapterNumber < targetChapter
      ) {
        return isModuleQuizPassed(m.chapterNumber);
      }
      return true;
    });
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
  const isActiveSubmissionRequiredAndMissing = Boolean(
    activeMaterial && !isMaterialSubmissionMet(activeMaterial)
  );

  const activeChapter = useMemo(() => {
    if (!activeMaterial) return chapters[0];
    return (
      chapters.find((ch) => ch.items.some((it) => it.material.id === activeMaterial.id)) ||
      chapters[0]
    );
  }, [chapters, activeMaterial]);

  // Automatically expand the chapter containing the active sub-module
  useEffect(() => {
    if (!activeChapter) return;
    setExpandedChapters((prev) => ({
      ...prev,
      [activeChapter.key]: true,
    }));
  }, [activeChapter?.key]);

  const toggleChapter = (key: string) => {
    setExpandedChapters((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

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
        sortedMaterials.every((m) => completedIds.includes(m.id)) &&
        allRequiredAssignmentsMet &&
        allModuleQuizzesPassed));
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
    if (userLoggedIn && isMaterialSubmissionMet(mat)) {
      await onRecordMaterial(course, mat.id, true, sortedMaterials.length);
    }
  };

  const openLinkedAssignment = (assignmentId?: string) => {
    if (assignmentId) {
      setSelectedAssignmentId(assignmentId);
    }
    setActiveTab('assignments');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleMarkCompleted = async (mat: Material) => {
    if (!userLoggedIn) {
      onRequireAuth();
      return;
    }
    if (!isEnrolled) return;
    if (!isMaterialSubmissionMet(mat)) {
      openLinkedAssignment(mat.requiredAssignmentId);
      return;
    }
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
  const activeCourseEvents = useMemo(
    () =>
      courseEvents.filter(
        (ev) => getEventTimingStatus(ev.scheduledAt, ev.durationMinutes) !== 'ended'
      ),
    [courseEvents]
  );
  const eventRegById = useMemo(() => {
    const map = new Map<string, EventRegistration>();
    for (const r of eventRegistrations) map.set(r.eventId, r);
    return map;
  }, [eventRegistrations]);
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

  const openModuleQuiz = (chapterNumber: number) => {
    setActiveModuleQuizChapter(chapterNumber);
    setActiveTab('module_quiz');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmitModuleQuizAttempt = async (modQuiz: ModuleQuiz) => {
    if (!userLoggedIn) {
      onRequireAuth();
      return;
    }
    if (!isEnrolled || !isModuleQuizUnlocked(modQuiz.chapterNumber)) return;
    const picks =
      moduleQuizDraftAnswers[modQuiz.id] ||
      new Array(modQuiz.questions.length).fill(-1);
    if (picks.some((a) => a < 0)) return;

    let correctCount = 0;
    modQuiz.questions.forEach((q, idx) => {
      if (picks[idx] === q.correctIndex) correctCount += 1;
    });
    const totalQuestions = modQuiz.questions.length;
    const score = Math.round((correctCount / totalQuestions) * 100);
    const passed = score >= modQuiz.passingScore;

    setModuleQuizRetakeIds((prev) => ({ ...prev, [modQuiz.id]: false }));
    if (onSubmitModuleQuiz) {
      await onSubmitModuleQuiz(
        course,
        modQuiz.chapterNumber,
        modQuiz.id,
        picks,
        totalQuestions,
        correctCount,
        score,
        passed
      );
    }
  };

  const handleCompleteAndAdvance = async (mat: Material) => {
    if (!userLoggedIn) {
      onRequireAuth();
      return;
    }
    if (!isEnrolled) return;
    if (!isMaterialSubmissionMet(mat)) {
      openLinkedAssignment(mat.requiredAssignmentId);
      return;
    }
    if (!completedIds.includes(mat.id)) {
      await onRecordMaterial(course, mat.id, false, sortedMaterials.length);
    }

    const currentChNum = mat.chapterNumber;
    const nextChNum = nextMaterial?.chapterNumber;
    const isChapterBoundary = Boolean(
      currentChNum && (!nextMaterial || (nextChNum && nextChNum !== currentChNum))
    );
    const chapterModQuiz = currentChNum ? moduleQuizByChapter.get(currentChNum) : undefined;

    if (isChapterBoundary && chapterModQuiz && !isModuleQuizPassed(currentChNum)) {
      openModuleQuiz(currentChNum!);
      return;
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

  const handleSendAiMessage = async (customPrompt?: string) => {
    const query = (customPrompt || aiInputText).trim();
    if (!query || aiLoading) return;

    const userMsg: AiChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    };

    setAiChatHistory((prev) => [...prev, userMsg]);
    setAiInputText('');
    setAiLoading(true);

    try {
      if (onAskAiMentor) {
        const res = await onAskAiMentor({
          question: query,
          courseTitle: course.title,
          materialTitle: activeMaterial?.title,
          materialSummary: activeMaterial?.summary,
          history: aiChatHistory.slice(-6),
        });

        const replyMsg: AiChatMessage = {
          id: `msg-reply-${Date.now()}`,
          sender: 'assistant',
          text: res.answer,
          timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        };
        setAiChatHistory((prev) => [...prev, replyMsg]);
      } else {
        const res = await fetch('/api/v1/ai/ask-mentor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: query,
            courseTitle: course.title,
            materialTitle: activeMaterial?.title,
            materialSummary: activeMaterial?.summary,
            history: aiChatHistory.slice(-6),
          }),
        });
        const data = await res.json();
        const replyMsg: AiChatMessage = {
          id: `msg-reply-${Date.now()}`,
          sender: 'assistant',
          text: data.answer || 'Terima kasih atas pertanyaannya! Tetap konsisten belajar.',
          timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        };
        setAiChatHistory((prev) => [...prev, replyMsg]);
      }
    } catch {
      const errMsg: AiChatMessage = {
        id: `msg-err-${Date.now()}`,
        sender: 'assistant',
        text: 'Maaf, koneksi ke Mentor AI terganggu. Silakan periksa jaringan dan coba lagi.',
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      };
      setAiChatHistory((prev) => [...prev, errMsg]);
    } finally {
      setAiLoading(false);
    }
  };

  const handleAssignmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignmentWorkUrl.trim()) return;
    setSubmittingAssignment(true);
    try {
      if (onSubmitAssignment) {
        await onSubmitAssignment(
          course.id,
          selectedAssignmentId || assignments[0]?.id || 'asg-default',
          assignmentWorkUrl,
          assignmentNotes
        );
        setAssignmentWorkUrl('');
        setAssignmentNotes('');
      }
    } finally {
      setSubmittingAssignment(false);
    }
  };

  const currentAssignment = assignments.find((a) => a.id === selectedAssignmentId) || assignments[0];
  const userSubmission = submissions.find(
    (s) => s.assignmentId === (currentAssignment?.id || '') && (s.userId === currentUserId || !currentUserId)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {!hideBackButton ? (
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Menu Portal
          </button>
        ) : (
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
              {course.title}
            </h1>
          </div>
        )}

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
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition-colors disabled:opacity-50 shadow-xs"
            >
              <UserCheck className="w-4 h-4" />
              {enrolling
                ? 'Mendaftar...'
                : `Daftar & Mulai Belajar (Sisa ${quotaInfo.remainingSeats} kursi)`}
            </button>
          )
        ) : (
          <div className="flex items-center gap-3 text-xs text-slate-600 tabular-nums">
            <span className="inline-flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-2xs">
              <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
              <span>Modul: <strong className="text-slate-900">{completedCount}/{totalMaterialsCount}</strong></span>
            </span>
            <span className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1.5 rounded-xl font-semibold shadow-2xs">
              <span>Progres: {Math.max(enrollment?.progressPercent || 0, materialPercent)}%</span>
            </span>
          </div>
        )}
      </div>

      {/* Course Header (Overview if not enrolled, or compact header if enrolled) */}
      {!isEnrolled ? (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 font-bold uppercase text-slate-700">{course.category}</span>
            <span>·</span>
            <span>{course.level}</span>
            <span>·</span>
            <span>Pengajar: <strong className="text-slate-800">{course.instructorName}</strong></span>
            <span>·</span>
            <span className="tabular-nums">{totalMaterialsCount} Modul Berurutan</span>
            <span>·</span>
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
          <h1 className="text-2xl font-extrabold text-slate-900">{course.title}</h1>
          <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
            {course.description}
          </p>
        </div>
      ) : null}

      {/* Automatic Certificate Issuance Banner */}
      {hasCompletedAllMaterials && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-start gap-3">
            <Award className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-slate-900">
                100% Modul Selesai — Sertifikat Kelulusan Resmi Telah Diterbitkan!
              </p>
              <p className="text-xs text-slate-700 mt-0.5 tabular-nums">
                {certificate
                  ? `Nomor Sertifikat: ${certificate.certificateNumber} · Verifikasi QR: ${certificate.verificationCode}`
                  : 'Sertifikat Anda telah tersimpan rapi di menu Profil & Portofolio.'}
              </p>
            </div>
          </div>
          {onOpenCertificateProfile && (
            <button
              onClick={() => onOpenCertificateProfile(course.id)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              <Award className="w-3.5 h-3.5" />
              Lihat Sertifikat & QR
            </button>
          )}
        </div>
      )}

      {/* Related Live Zoom / Google Meet Sessions Banner (Auto-enrolled with Course) */}
      {activeCourseEvents.length > 0 && (
        <div className="bg-gradient-to-r from-[#F3FAFB] to-emerald-50/50 border border-teal-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#0B8391] text-white flex items-center justify-center shrink-0">
                <Video className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#064E63]">
                  Jadwal Pertemuan Daring Kelas ({activeCourseEvents.length} Sesi Aktif)
                </p>
                <p className="text-[11px] text-slate-500">
                  {isEnrolled
                    ? 'Anda otomatis terdaftar wajib mengikuti sesi ini. Absensi tercatat otomatis saat klik Gabung.'
                    : 'Daftar ke mata kuliah ini untuk otomatis terdaftar di seluruh sesi Zoom / Google Meet.'}
                </p>
              </div>
            </div>
            {onNavigateEvents && (
              <button
                type="button"
                onClick={onNavigateEvents}
                className="rounded-full border border-teal-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#084C61] hover:bg-cyan-50 whitespace-nowrap"
              >
                Lihat Semua Jadwal &amp; Absensi
              </button>
            )}
          </div>

          <div className="space-y-2">
            {activeCourseEvents.map((ev) => {
              const evPlatform =
                ev.platform || (ev.meetUrl.toLowerCase().includes('zoom.us') ? 'Zoom' : 'Google Meet');
              const reg = eventRegById.get(ev.id);
              const isPresent = reg?.status === 'attending';

              return (
                <div
                  key={ev.id}
                  className="bg-white border border-teal-100 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          evPlatform === 'Zoom'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-teal-100 text-[#064E63]'
                        }`}
                      >
                        {evPlatform}
                      </span>
                      {isEnrolled && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isPresent
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-cyan-50 text-[#084C61]'
                          }`}
                        >
                          {isPresent ? '✓ Hadir Otomatis' : 'Wajib Hadir · Terdaftar Otomatis'}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-500">· {ev.facilitatorName}</span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 truncate">{ev.title}</p>
                    <p className="text-xs text-slate-600 tabular-nums">
                      Jadwal: {formatShortIdDateTime(ev.scheduledAt)}
                    </p>
                  </div>

                  <a
                    href={ev.meetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      if (!userLoggedIn) {
                        e.preventDefault();
                        onRequireAuth();
                        return;
                      }
                      if (onMarkAttending) {
                        void onMarkAttending(ev);
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#0B8391] to-[#0FA3B1] hover:brightness-105 px-4 py-2 text-xs font-extrabold text-white transition-all whitespace-nowrap shadow-xs shrink-0"
                  >
                    <Video className="w-3.5 h-3.5" />
                    {isPresent ? `Masuk Lagi (${evPlatform})` : `Gabung ${evPlatform}`}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Two-zone study workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Curriculum Sidebar */}
        <aside className="order-2 lg:order-1 lg:col-span-4 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7.5rem)] lg:overflow-y-auto bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          {/* Active Course Mini Progress Card */}
          <div className="pb-3 border-b border-slate-200 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">Kelas Aktif</span>
              <span className="font-mono font-bold text-emerald-700 tabular-nums">
                {completedCount}/{totalMaterialsCount} Modul · {materialPercent}%
              </span>
            </div>
            <p className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
              {course.title}
            </p>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                style={{ width: `${materialPercent}%` }}
              />
            </div>
          </div>

          {/* Sidebar Segmented Tabs: Daftar Modul | Catatan Belajar */}
          <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setSidebarTab('modules')}
              className={`rounded-lg py-1.5 px-2 text-xs font-semibold transition-all whitespace-nowrap ${
                sidebarTab === 'modules'
                  ? 'bg-white text-emerald-800 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Daftar Modul
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab('notes')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 px-2 text-xs font-semibold transition-all whitespace-nowrap ${
                sidebarTab === 'notes'
                  ? 'bg-white text-emerald-800 shadow-xs font-bold'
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
                  Catatan tersimpan otomatis di browser Anda.
                </p>
                {activeMaterial && (
                  <button
                    type="button"
                    onClick={() =>
                      handleNotesChange(
                        `${studyNotes ? `${studyNotes.trimEnd()}\n\n` : ''}[${activeMaterial.title}]\n- `
                      )
                    }
                    className="text-[11px] font-semibold text-emerald-600 hover:underline whitespace-nowrap shrink-0"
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
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white px-3 py-2.5 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
              <p className="text-[11px] text-slate-400 tabular-nums">
                {studyNotes.length} karakter · Tersimpan lokal
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {chapters.map((chapter) => {
                const firstFlatIndex = chapter.items[0]?.flatIndex ?? 0;
                const chapterUnlocked = isEnrolled && isMaterialUnlocked(firstFlatIndex);
                const completedInChapter = chapter.items.filter((item) =>
                  completedIds.includes(item.material.id)
                ).length;
                const isChapterCompleted =
                  chapter.items.length > 0 && completedInChapter === chapter.items.length;
                const isExpanded = Boolean(expandedChapters[chapter.key]) && chapterUnlocked;

                return (
                  <div
                    key={chapter.key}
                    className={`rounded-xl border transition-all overflow-hidden ${
                      !chapterUnlocked
                        ? 'bg-slate-50/70 border-slate-200/60 opacity-75'
                        : isChapterCompleted
                          ? 'bg-emerald-50/30 border-emerald-200/80'
                          : 'bg-white border-slate-200/90 shadow-2xs'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={!chapterUnlocked}
                      onClick={() => {
                        if (!chapterUnlocked) return;
                        toggleChapter(chapter.key);
                      }}
                      className={`w-full text-left p-3 flex items-start gap-2.5 transition-colors ${
                        !chapterUnlocked
                          ? 'cursor-not-allowed text-slate-400'
                          : 'hover:bg-slate-50/80 text-slate-900'
                      }`}
                    >
                      {!chapterUnlocked ? (
                        <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      ) : isChapterCompleted ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                            Modul {chapter.chapterNumber}
                          </span>
                          <span className="text-[10px] font-mono font-semibold text-slate-500 tabular-nums">
                            {completedInChapter}/{chapter.items.length} bagian
                          </span>
                        </div>
                        <p className="text-xs font-bold leading-snug line-clamp-2">
                          {chapter.chapterTitle}
                        </p>
                        {!chapterUnlocked && (
                          <p className="text-[10px] text-slate-400">
                            {!isEnrolled
                              ? 'Terkunci · Daftar kelas dahulu'
                              : `Terkunci · Selesaikan semua bagian Modul ${Math.max(1, chapter.chapterNumber - 1)}`}
                          </p>
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="px-2.5 pb-2.5 pt-1 space-y-1 border-t border-slate-100 bg-slate-50/40">
                        {chapter.items.map(({ material: mat, flatIndex }) => {
                          const isCompleted = completedIds.includes(mat.id);
                          const isDownloaded = enrollment?.downloadedMaterialIds.includes(mat.id);
                          const unlocked = isMaterialUnlocked(flatIndex);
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
                              className={`w-full text-left rounded-lg p-2.5 transition-all flex items-start gap-2.5 ${
                                !unlocked
                                  ? 'text-slate-400 cursor-not-allowed opacity-70'
                                  : isSelected
                                    ? 'bg-emerald-50 text-emerald-950 border border-emerald-500 shadow-2xs font-semibold'
                                    : 'bg-white hover:bg-slate-50 text-slate-800 border border-slate-200/70'
                              }`}
                            >
                              {!unlocked ? (
                                <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                              ) : isCompleted ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                              ) : (
                                <FileText
                                  className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                                    isSelected ? 'text-emerald-600' : 'text-slate-500'
                                  }`}
                                />
                              )}

                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold leading-snug">{mat.title}</p>
                                {(!unlocked || isDownloaded) && (
                                  <p className="text-[10px] text-slate-500 mt-0.5 tabular-nums">
                                    {!unlocked
                                      ? 'Terkunci · Selesaikan bagian sebelumnya'
                                      : 'Diunduh'}
                                  </p>
                                )}
                                {deadlineInfo && isSelected && (
                                  <p
                                    className={`text-[10px] mt-1 inline-flex items-center gap-1 tabular-nums ${
                                      deadlineInfo.tone === 'completed'
                                        ? 'text-emerald-700 font-semibold'
                                        : deadlineInfo.tone === 'overdue'
                                          ? 'text-red-600 font-medium'
                                          : deadlineInfo.tone === 'soon'
                                            ? 'text-amber-700 font-medium'
                                            : 'text-slate-500'
                                    }`}
                                  >
                                    <CalendarClock className="w-3 h-3 shrink-0" />
                                    Tenggat: {deadlineInfo.formattedDate}
                                  </p>
                                )}
                              </div>
                            </button>
                          );
                        })}

                        {/* Chapter Assignment & Module Quiz Rows */}
                        {(() => {
                          const chAssignmentId = chapter.items
                            .map((i) => i.material.requiredAssignmentId)
                            .find(Boolean);
                          const chAssignment = chAssignmentId
                            ? assignments.find((a) => a.id === chAssignmentId)
                            : undefined;
                          const isChSubDone = chAssignment
                            ? submittedAssignmentIds.has(chAssignment.id)
                            : true;
                          const chQuiz = moduleQuizByChapter.get(chapter.chapterNumber);
                          const chQuizUnlocked = isModuleQuizUnlocked(chapter.chapterNumber);
                          const chQuizResult = chQuiz ? moduleQuizResults[chQuiz.id] : undefined;
                          const isChQuizActive =
                            activeTab === 'module_quiz' &&
                            activeModuleQuizChapter === chapter.chapterNumber;

                          return (
                            <>
                              {chAssignment && (
                                <button
                                  type="button"
                                  onClick={() => openLinkedAssignment(chAssignment.id)}
                                  className={`w-full text-left rounded-lg p-2.5 transition-all flex items-start gap-2.5 border ${
                                    isChSubDone
                                      ? 'bg-emerald-50/50 border-emerald-200 text-emerald-900'
                                      : 'bg-amber-50/60 border-amber-200 text-amber-950 hover:bg-amber-100/70'
                                  }`}
                                >
                                  <FolderGit2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#1e3078]" />
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-bold leading-snug">
                                      Submission Tugas Modul {chapter.chapterNumber}
                                    </p>
                                    <p className="text-[10px] mt-0.5 font-medium">
                                      {isChSubDone ? '✓ Sudah Dikumpulkan' : 'Wajib sebelum Kuis Modul'}
                                    </p>
                                  </div>
                                </button>
                              )}

                              {chQuiz && (
                                <button
                                  type="button"
                                  disabled={!chQuizUnlocked}
                                  onClick={() => {
                                    if (!chQuizUnlocked) return;
                                    openModuleQuiz(chapter.chapterNumber);
                                  }}
                                  className={`w-full text-left rounded-lg p-2.5 transition-all flex items-start gap-2.5 border ${
                                    !chQuizUnlocked
                                      ? 'bg-slate-100/60 border-transparent text-slate-400 cursor-not-allowed opacity-75'
                                      : isChQuizActive
                                        ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                                        : chQuizResult?.passed
                                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100/60'
                                          : 'bg-indigo-50/80 border-indigo-200 text-[#1e3078] hover:bg-indigo-100/70'
                                  }`}
                                >
                                  {!chQuizUnlocked ? (
                                    <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                  ) : chQuizResult?.passed ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600" />
                                  ) : (
                                    <ClipboardCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-bold leading-snug">
                                      Kuis Modul {chapter.chapterNumber}
                                    </p>
                                    <p
                                      className={`text-[10px] mt-0.5 tabular-nums ${
                                        isChQuizActive ? 'text-emerald-100' : 'text-slate-500'
                                      }`}
                                    >
                                      {!chQuizUnlocked
                                        ? 'Terkunci · Selesaikan materi & tugas'
                                        : chQuizResult?.passed
                                          ? `✓ Lulus · Skor ${chQuizResult.score}/100`
                                          : `${chQuiz.questions.length} soal · Wajib lulus untuk Modul ${chapter.chapterNumber + 1}`}
                                    </p>
                                  </div>
                                </button>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                );
              })}

              {quiz && (
                <button
                  type="button"
                  onClick={() => {
                    if (isEnrolled) setActiveTab('quiz');
                  }}
                  disabled={!isEnrolled}
                  className={`w-full text-left rounded-xl p-3 transition-all flex items-start gap-3 ${
                    !isEnrolled
                      ? 'bg-slate-50/60 text-slate-400 border border-transparent cursor-not-allowed opacity-75'
                      : activeTab === 'quiz'
                        ? 'bg-emerald-50/80 text-emerald-950 border-2 border-emerald-500 shadow-xs font-semibold'
                        : 'hover:bg-slate-50 text-slate-800 border border-slate-200/60'
                  }`}
                >
                  {isQuizUnlocked ? (
                    <ClipboardCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold leading-snug">
                      Ujian Komprehensif Akhir: {quiz.title}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                      {!isEnrolled
                        ? 'Terkunci · Daftar kelas dahulu'
                        : !isQuizUnlocked
                          ? 'Terkunci · Selesaikan seluruh modul, tugas & kuis modul'
                          : `${quiz.questions.length} soal analisis · KKM ≥${quiz.passingScore}`}
                    </p>
                  </div>
                </button>
              )}
            </div>
          )}
        </aside>

        {/* Main Reading / Enrollment Quota Gate / Quiz Stage */}
        <section className="order-1 lg:order-2 lg:col-span-8 bg-white border border-slate-200 rounded-xl p-4 sm:p-6 lg:p-8">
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
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700 transition-colors disabled:opacity-50 shadow-md shadow-emerald-600/20"
                  >
                    <UserCheck className="w-5 h-5" />
                    {enrolling ? 'Memproses Pendaftaran...' : 'Daftar & Masuk Kelas Sekarang'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Modern Multi-Tab Navigation for Enrolled Students */}
              <div className="bg-slate-100/80 p-1.5 rounded-2xl grid grid-cols-2 sm:grid-cols-4 gap-1.5 border border-slate-200/60 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('material')}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold transition-all text-center ${
                    activeTab === 'material'
                      ? 'bg-emerald-600 text-white font-bold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Modul Belajar</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('assignments')}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold transition-all text-center ${
                    activeTab === 'assignments'
                      ? 'bg-emerald-600 text-white font-bold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <FolderGit2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Tugas Praktik</span>
                  {assignments.length > 0 && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        activeTab === 'assignments'
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {assignments.length}
                    </span>
                  )}
                </button>

                  {quiz && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isQuizUnlocked) setActiveTab('quiz');
                    }}
                    disabled={!isQuizUnlocked}
                    className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold transition-all text-center ${
                      !isQuizUnlocked
                        ? 'text-slate-400 cursor-not-allowed opacity-60'
                        : activeTab === 'quiz'
                          ? 'bg-emerald-600 text-white font-bold shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                    }`}
                  >
                    <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Ujian Akhir</span>
                    {!isQuizUnlocked && <Lock className="w-3 h-3 text-slate-400 shrink-0" />}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setActiveTab('ai_mentor')}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold transition-all text-center ${
                    activeTab === 'ai_mentor'
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-xs font-bold'
                      : 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span className="truncate">AI Mentor HIPMI</span>
                </button>
              </div>

              {activeTab === 'material' && activeMaterial ? (
                <div className="space-y-6">
                  {/* Clean Non-Overlapping Module Header Card */}
                  <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-3.5 shadow-2xs">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800">
                          {activeMaterial.subPartCode
                            ? `Modul ${activeMaterial.chapterNumber || 1} · Bagian ${activeMaterial.subPartCode}`
                            : `Modul ${activeMaterialIndex + 1} dari ${sortedMaterials.length}`}
                        </span>
                        <span className="text-xs text-slate-500 font-semibold tabular-nums">
                          ({activeMaterialIndex + 1}/{sortedMaterials.length})
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          onClick={() => void handleDownload(activeMaterial)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-2xs whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Unduh Materi</span>
                        </button>
                        <button
                          type="button"
                          disabled={isActiveSubmissionRequiredAndMissing}
                          onClick={() => void handleMarkCompleted(activeMaterial)}
                          title={
                            isActiveSubmissionRequiredAndMissing
                              ? 'Selesaikan pengumpulan tugas terlebih dahulu'
                              : undefined
                          }
                          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-semibold transition-all shadow-xs whitespace-nowrap ${
                            isActiveSubmissionRequiredAndMissing
                              ? 'bg-slate-200 text-slate-500 border border-slate-300 cursor-not-allowed'
                              : isActiveCompleted
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'
                          }`}
                        >
                          {isActiveSubmissionRequiredAndMissing ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {isActiveSubmissionRequiredAndMissing
                              ? 'Terkunci · Tugas Belum Selesai'
                              : isActiveCompleted
                                ? 'Modul Selesai ✓'
                                : 'Tandai Selesai'}
                          </span>
                        </button>
                      </div>
                    </div>

                    {activeMaterial.chapterTitle && (
                      <p className="text-xs font-semibold text-emerald-800">
                        {activeMaterial.chapterTitle}
                      </p>
                    )}

                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight leading-snug">
                      {activeMaterial.title}
                    </h2>

                    {activeDeadline && (
                      <div className="flex items-center gap-2 pt-0.5 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200/70 shadow-2xs">
                          <CalendarClock className="w-3.5 h-3.5 text-slate-400" />
                          <span>Tenggat Pengerjaan: <strong className="text-slate-800">{activeDeadline.formattedDate}</strong></span>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Responsive Video Player Embed */}
                  {activeMaterial.videoUrl && (
                    <div className="space-y-3 bg-slate-950 rounded-2xl p-4 sm:p-5 border border-slate-800 text-white shadow-lg">
                      <div className="flex items-center justify-between text-xs font-medium px-1">
                        <span className="inline-flex items-center gap-2 text-emerald-400 font-bold">
                          <Video className="w-4 h-4 text-emerald-400" />
                          Video Modul Pembelajaran Resmi
                        </span>
                        <a
                          href={activeMaterial.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-slate-400 hover:text-emerald-400 text-[11px] font-medium transition-colors"
                        >
                          Buka di YouTube <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                      <div className="relative aspect-video rounded-xl overflow-hidden bg-black shadow-inner border border-slate-800">
                        <iframe
                          src={getYouTubeEmbedUrl(activeMaterial.videoUrl) || activeMaterial.videoUrl}
                          title={activeMaterial.title}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="w-full h-full border-0"
                        />
                      </div>
                    </div>
                  )}

                  <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-5 text-sm text-slate-700 leading-relaxed shadow-2xs">
                    <p className="font-bold mb-1 flex items-center gap-1.5 text-xs uppercase tracking-wider text-emerald-800">
                      <span>💡 Ringkasan &amp; Sasaran Belajar</span>
                    </p>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {activeMaterial.summary}
                    </p>
                  </div>

                  {activeMaterial.attachmentUrl && (
                    <div className="rounded-2xl border border-teal-200 bg-[#F3FAFB] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0B8391] to-[#0FA3B1] text-white flex items-center justify-center shrink-0 font-extrabold text-[11px]">
                          {activeMaterial.fileType || 'FILE'}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#084C61] uppercase tracking-wider">
                            Lampiran Materi
                          </p>
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {activeMaterial.attachmentName || activeMaterial.fileName}
                          </p>
                          <p className="text-[11px] text-slate-500">Siap diunduh</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDownload(activeMaterial)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] px-4 py-2 text-xs font-extrabold text-white hover:brightness-105 shadow-xs shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Unduh File Materi
                      </button>
                    </div>
                  )}

                  <article className="py-2 prose prose-slate max-w-none">
                    <MarkdownContent content={activeMaterial.contentHtml || activeMaterial.contentMarkdown} />
                  </article>

                  {/* Linked Practical Assignment Box for Milestone Sub-Parts */}
                  {(() => {
                    const linkedAsg = activeMaterial.requiredAssignmentId
                      ? assignments.find((a) => a.id === activeMaterial.requiredAssignmentId)
                      : undefined;
                    if (!linkedAsg) return null;
                    const userSub = submissions.find(
                      (s) =>
                        s.assignmentId === linkedAsg.id &&
                        (!currentUserId || s.userId === currentUserId)
                    );
                    return (
                      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <FolderGit2 className="w-4 h-4 text-[#1e3078] shrink-0" />
                            <span className="text-xs font-bold uppercase tracking-wider text-[#1e3078]">
                              Penugasan Praktik Modul {activeMaterial.chapterNumber || ''}
                            </span>
                            {userSub ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                Sudah Dikumpulkan ✓
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                Belum Dikumpulkan
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-bold text-slate-900">{linkedAsg.title}</p>
                          <p className="text-xs text-slate-600 line-clamp-2">{linkedAsg.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAssignmentId(linkedAsg.id);
                            setActiveTab('assignments');
                          }}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1e3078] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16245c] transition-colors whitespace-nowrap shrink-0 shadow-xs"
                        >
                          <FolderGit2 className="w-3.5 h-3.5" />
                          {userSub ? 'Lihat Tugas Saya' : 'Kumpulkan Tugas'}
                        </button>
                      </div>
                    );
                  })()}

              {/* Sticky Sequential Progression Footer */}
              <div className="sticky bottom-3 z-30 mt-6 rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-sm p-3.5 shadow-md flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {prevMaterial && (
                    <button
                      type="button"
                      onClick={() => selectMaterial(prevMaterial.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Bagian Sebelumnya
                    </button>
                  )}
                  <p className="text-xs text-slate-500">
                    {isActiveSubmissionRequiredAndMissing
                      ? 'Kumpulkan tugas praktik di akhir bab ini terlebih dahulu sebelum dapat melanjutkan.'
                      : isActiveCompleted
                        ? nextMaterial
                          ? `Bagian ${activeMaterial.subPartCode || activeMaterialIndex + 1} tuntas.`
                          : 'Seluruh modul tuntas 100%.'
                        : 'Tandai selesai untuk membuka bagian berikutnya.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isActiveSubmissionRequiredAndMissing && (
                    <button
                      type="button"
                      onClick={() => openLinkedAssignment(activeMaterial.requiredAssignmentId)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700 transition-colors whitespace-nowrap shadow-xs"
                    >
                      <FolderGit2 className="w-3.5 h-3.5" />
                      <span>Kumpulkan Tugas</span>
                    </button>
                  )}

                  {!isActiveCompleted ? (
                    <button
                      type="button"
                      disabled={isActiveSubmissionRequiredAndMissing}
                      onClick={() => void handleCompleteAndAdvance(activeMaterial)}
                      title={
                        isActiveSubmissionRequiredAndMissing
                          ? 'Selesaikan pengumpulan tugas/submission terlebih dahulu untuk membuka tombol lanjut'
                          : undefined
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shadow-xs ${
                        isActiveSubmissionRequiredAndMissing
                          ? 'bg-slate-200 text-slate-500 border border-slate-300 cursor-not-allowed'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      {isActiveSubmissionRequiredAndMissing ? (
                        <Lock className="w-3.5 h-3.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      {(() => {
                        const isBoundary = Boolean(
                          activeMaterial.chapterNumber &&
                            (!nextMaterial ||
                              nextMaterial.chapterNumber !== activeMaterial.chapterNumber)
                        );
                        const chModQuiz = activeMaterial.chapterNumber
                          ? moduleQuizByChapter.get(activeMaterial.chapterNumber)
                          : undefined;
                        if (isBoundary && chModQuiz && !isModuleQuizPassed(activeMaterial.chapterNumber)) {
                          return `Selesai Materi & Buka Kuis Modul ${activeMaterial.chapterNumber}`;
                        }
                        if (nextMaterial) {
                          return nextMaterial.chapterNumber &&
                            activeMaterial.chapterNumber &&
                            nextMaterial.chapterNumber !== activeMaterial.chapterNumber
                            ? `Selesai Bab ${activeMaterial.chapterNumber} & Buka Modul ${nextMaterial.chapterNumber}`
                            : `Selesai & Lanjut ke ${nextMaterial.subPartCode || 'Bagian Berikutnya'}`;
                        }
                        return quiz ? 'Selesai & Buka Ujian Akhir' : 'Tandai Modul Selesai';
                      })()}
                    </button>
                  ) : (() => {
                    const isBoundary = Boolean(
                      activeMaterial.chapterNumber &&
                        (!nextMaterial ||
                          nextMaterial.chapterNumber !== activeMaterial.chapterNumber)
                    );
                    const chModQuiz = activeMaterial.chapterNumber
                      ? moduleQuizByChapter.get(activeMaterial.chapterNumber)
                      : undefined;
                    const needsModQuiz = Boolean(
                      isBoundary && chModQuiz && !isModuleQuizPassed(activeMaterial.chapterNumber)
                    );

                    if (needsModQuiz && activeMaterial.chapterNumber) {
                      return (
                        <button
                          type="button"
                          disabled={isActiveSubmissionRequiredAndMissing}
                          onClick={() => openModuleQuiz(activeMaterial.chapterNumber!)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shadow-xs ${
                            isActiveSubmissionRequiredAndMissing
                              ? 'bg-slate-200 text-slate-500 border border-slate-300 cursor-not-allowed'
                              : 'bg-[#1e3078] text-white hover:bg-[#16245c]'
                          }`}
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          <span>Kerjakan Kuis Modul {activeMaterial.chapterNumber}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      );
                    }

                    if (nextMaterial) {
                      return (
                        <button
                          type="button"
                          disabled={isActiveSubmissionRequiredAndMissing}
                          onClick={() => {
                            if (isActiveSubmissionRequiredAndMissing) return;
                            selectMaterial(nextMaterial.id);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shadow-xs ${
                            isActiveSubmissionRequiredAndMissing
                              ? 'bg-slate-200 text-slate-500 border border-slate-300 cursor-not-allowed'
                              : 'bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                        >
                          {isActiveSubmissionRequiredAndMissing && <Lock className="w-3.5 h-3.5" />}
                          <span>
                            {nextMaterial.chapterNumber &&
                            activeMaterial.chapterNumber &&
                            nextMaterial.chapterNumber !== activeMaterial.chapterNumber
                              ? `Selanjutnya: Buka Modul ${nextMaterial.chapterNumber}`
                              : `Lanjut ke ${nextMaterial.subPartCode || 'Bagian Berikutnya'}`}
                          </span>
                          {!isActiveSubmissionRequiredAndMissing && <ArrowRight className="w-3.5 h-3.5" />}
                        </button>
                      );
                    }

                    if (quiz) {
                      return (
                        <button
                          type="button"
                          disabled={isActiveSubmissionRequiredAndMissing}
                          onClick={() => {
                            if (isActiveSubmissionRequiredAndMissing) return;
                            setActiveTab('quiz');
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shadow-xs ${
                            isActiveSubmissionRequiredAndMissing
                              ? 'bg-slate-200 text-slate-500 border border-slate-300 cursor-not-allowed'
                              : 'bg-emerald-600 text-white hover:bg-emerald-700'
                          }`}
                        >
                          {isActiveSubmissionRequiredAndMissing && <Lock className="w-3.5 h-3.5" />}
                          <span>Buka Ujian Komprehensif Akhir</span>
                          {!isActiveSubmissionRequiredAndMissing && <ArrowRight className="w-3.5 h-3.5" />}
                        </button>
                      );
                    }
                    return null;
                  })()}
                </div>
              </div>
            </div>
          ) : activeTab === 'module_quiz' ? (
            (() => {
              const modQuiz = moduleQuizByChapter.get(activeModuleQuizChapter);
              if (!modQuiz) {
                return (
                  <div className="py-12 text-center space-y-3">
                    <p className="text-sm font-semibold text-slate-700">Kuis modul tidak ditemukan.</p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('material')}
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                    >
                      Kembali ke Materi
                    </button>
                  </div>
                );
              }

              const modQuizUnlocked = isModuleQuizUnlocked(modQuiz.chapterNumber);
              const savedResult = moduleQuizResults[modQuiz.id];
              const isRetaking = Boolean(moduleQuizRetakeIds[modQuiz.id]);
              const showResultView = Boolean(savedResult) && !isRetaking;
              const draftPicks =
                moduleQuizDraftAnswers[modQuiz.id] ||
                new Array(modQuiz.questions.length).fill(-1);
              const allAnswered = draftPicks.every((p) => p >= 0);
              const nextChapter = chapters.find(
                (c) => c.chapterNumber > modQuiz.chapterNumber
              );
              const nextChapterFirstMat = nextChapter?.items[0]?.material;

              if (!modQuizUnlocked) {
                return (
                  <div className="py-10 max-w-xl mx-auto text-center space-y-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto">
                      <Lock className="w-6 h-6" />
                    </div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Kuis Modul {modQuiz.chapterNumber} Terkunci
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Selesaikan seluruh bagian materi serta submission tugas praktik pada Modul{' '}
                      {modQuiz.chapterNumber} terlebih dahulu untuk mengerjakan kuis ini.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('material')}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Kembali ke Materi
                    </button>
                  </div>
                );
              }

              return (
                <div className="space-y-6">
                  {/* Header Card */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-100 text-[#1e3078]">
                        Evaluasi Modul {modQuiz.chapterNumber} · KKM ≥ {modQuiz.passingScore}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('material')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Kembali ke Materi Modul {modQuiz.chapterNumber}
                      </button>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                      {modQuiz.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600">{modQuiz.description}</p>
                  </div>

                  {showResultView && savedResult ? (
                    <div className="space-y-6">
                      {/* Instant Result Banner */}
                      <div
                        className={`rounded-2xl border p-6 space-y-2 ${
                          savedResult.passed
                            ? 'bg-emerald-50 border-emerald-300'
                            : 'bg-amber-50 border-amber-300'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          {savedResult.passed ? (
                            <CheckCircle2 className="w-7 h-7 text-emerald-700 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-7 h-7 text-amber-700 shrink-0 mt-0.5" />
                          )}
                          <div className="space-y-1">
                            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
                              {savedResult.passed
                                ? `Selamat! Anda telah menyelesaikan Kuis Modul ${modQuiz.chapterNumber}`
                                : `Skor Kuis Modul ${modQuiz.chapterNumber} Belum Memenuhi KKM (≥${modQuiz.passingScore})`}
                            </h3>
                            <p className="text-sm text-slate-700 tabular-nums">
                              Skor Anda: <strong className="text-slate-900">{savedResult.score}/100</strong> ·{' '}
                              <strong className="text-emerald-800">
                                Betul {savedResult.correctCount} dari {savedResult.totalQuestions} soal
                              </strong>
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Immediate Answer Key & Correct/Wrong Breakdown */}
                      <div className="space-y-4">
                        <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                          Rincian Jawaban Benar &amp; Salah
                        </h4>
                        {modQuiz.questions.map((q, qIdx) => {
                          const userPick = savedResult.answers[qIdx];
                          const isCorrect = userPick === q.correctIndex;
                          return (
                            <div
                              key={q.id}
                              className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
                                isCorrect
                                  ? 'border-emerald-200 bg-emerald-50/30'
                                  : 'border-red-200 bg-red-50/30'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <p className="text-sm font-bold text-slate-900 leading-snug">
                                  {qIdx + 1}. {q.prompt}
                                </p>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                                    isCorrect
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-red-100 text-red-700'
                                  }`}
                                >
                                  {isCorrect ? '✓ Benar' : '✕ Salah'}
                                </span>
                              </div>

                              <div className="space-y-1.5">
                                {q.options.map((opt, oIdx) => {
                                  const isRightOpt = oIdx === q.correctIndex;
                                  const isUserOpt = oIdx === userPick;
                                  return (
                                    <div
                                      key={oIdx}
                                      className={`rounded-xl px-3 py-2 text-xs border flex items-center justify-between gap-2 ${
                                        isRightOpt
                                          ? 'bg-emerald-100/80 border-emerald-400 text-emerald-950 font-semibold'
                                          : isUserOpt && !isCorrect
                                            ? 'bg-red-100/80 border-red-300 text-red-900 font-semibold'
                                            : 'bg-white border-slate-200/70 text-slate-600'
                                      }`}
                                    >
                                      <span>
                                        <strong className="font-mono mr-1.5">
                                          {String.fromCharCode(65 + oIdx)}.
                                        </strong>
                                        {opt}
                                      </span>
                                      {isRightOpt && (
                                        <span className="text-[10px] font-bold text-emerald-800 shrink-0">
                                          ✓ Jawaban Benar
                                        </span>
                                      )}
                                      {isUserOpt && !isRightOpt && (
                                        <span className="text-[10px] font-bold text-red-700 shrink-0">
                                          ✕ Pilihan Anda
                                        </span>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>

                              <p className="text-xs text-slate-600 bg-white border border-slate-200/80 rounded-xl p-3 leading-relaxed">
                                <strong className="text-slate-800">Pembahasan:</strong> {q.explanation}
                              </p>
                            </div>
                          );
                        })}
                      </div>

                      {/* Bottom Sticky Next Module Action Bar */}
                      <div className="sticky bottom-3 z-30 rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-sm p-3.5 shadow-md flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setModuleQuizDraftAnswers((prev) => ({
                              ...prev,
                              [modQuiz.id]: new Array(modQuiz.questions.length).fill(-1),
                            }));
                            setModuleQuizRetakeIds((prev) => ({ ...prev, [modQuiz.id]: true }));
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Ulangi Kuis Modul {modQuiz.chapterNumber}
                        </button>

                        {nextChapterFirstMat ? (
                          <button
                            type="button"
                            disabled={!savedResult.passed}
                            onClick={() => {
                              if (!savedResult.passed) return;
                              selectMaterial(nextChapterFirstMat.id);
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shadow-xs ${
                              savedResult.passed
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                : 'bg-slate-200 text-slate-500 border border-slate-300 cursor-not-allowed'
                            }`}
                          >
                            {!savedResult.passed && <Lock className="w-3.5 h-3.5" />}
                            <span>Selanjutnya: Buka Modul {nextChapter.chapterNumber}</span>
                            {savedResult.passed && <ArrowRight className="w-3.5 h-3.5" />}
                          </button>
                        ) : quiz ? (
                          <button
                            type="button"
                            disabled={!savedResult.passed}
                            onClick={() => {
                              if (!savedResult.passed) return;
                              setActiveTab('quiz');
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shadow-xs ${
                              savedResult.passed
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                : 'bg-slate-200 text-slate-500 border border-slate-300 cursor-not-allowed'
                            }`}
                          >
                            {!savedResult.passed && <Lock className="w-3.5 h-3.5" />}
                            <span>Selanjutnya: Ujian Komprehensif Akhir</span>
                            {savedResult.passed && <ArrowRight className="w-3.5 h-3.5" />}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {modQuiz.questions.map((q, qIdx) => (
                        <div
                          key={q.id}
                          className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
                        >
                          <p className="text-sm font-bold text-slate-900 leading-snug">
                            {qIdx + 1}. {q.prompt}
                          </p>
                          <div className="space-y-2">
                            {q.options.map((opt, oIdx) => {
                              const picked = draftPicks[qIdx] === oIdx;
                              return (
                                <button
                                  key={oIdx}
                                  type="button"
                                  onClick={() => {
                                    const next = [...draftPicks];
                                    next[qIdx] = oIdx;
                                    setModuleQuizDraftAnswers((prev) => ({
                                      ...prev,
                                      [modQuiz.id]: next,
                                    }));
                                  }}
                                  className={`w-full text-left rounded-xl border p-3 text-xs sm:text-sm transition-all flex items-start gap-2.5 ${
                                    picked
                                      ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-semibold shadow-2xs'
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
                      ))}

                      <div className="sticky bottom-3 z-30 rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-sm p-3.5 shadow-md flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs text-slate-600 tabular-nums">
                          Terjawab:{' '}
                          <strong className="text-slate-900">
                            {draftPicks.filter((p) => p >= 0).length}/{modQuiz.questions.length}
                          </strong>{' '}
                          soal
                        </p>
                        <button
                          type="button"
                          disabled={!allAnswered}
                          onClick={() => void handleSubmitModuleQuizAttempt(modQuiz)}
                          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Selesai &amp; Periksa Jawaban Kuis Modul {modQuiz.chapterNumber}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()
          ) : activeTab === 'quiz' && quiz ? (
            !isQuizUnlocked ? (
              <div className="py-8 max-w-xl mx-auto text-center space-y-4">
                <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto">
                  <Lock className="w-6 h-6" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">
                  Ujian Komprehensif Akhir Terkunci
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed tabular-nums">
                  Anda baru menyelesaikan{' '}
                  <strong className="text-slate-900">
                    {completedCount} dari {sortedMaterials.length} bagian materi
                  </strong>
                  . Tuntaskan seluruh modul, pengumpulan tugas tiap modul, serta lulus semua Kuis Modul untuk membuka{' '}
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

                    <div className="grid grid-cols-2 gap-4 py-4 border-y border-slate-200">
                      <div>
                        <p className="text-xs text-slate-500">Jumlah Soal</p>
                        <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                          {quiz.questions.length} Butir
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
                      <h4 className="text-sm font-semibold text-slate-900">
                        Rincian Jawaban Benar &amp; Salah ({lastResult.correctCount} Benar dari {lastResult.totalQuestions} Soal)
                      </h4>
                      {quiz.questions.map((q, idx) => {
                        const userAnswer = selectedAnswers[idx];
                        const isCorrect = userAnswer === q.correctIndex;
                        return (
                          <div
                            key={q.id}
                            className={`border rounded-xl p-4 space-y-2.5 ${
                              isCorrect ? 'border-emerald-200 bg-emerald-50/20' : 'border-red-200 bg-red-50/20'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-semibold text-slate-900">
                                {idx + 1}. {q.prompt}
                              </p>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                                  isCorrect
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-red-100 text-red-700'
                                }`}
                              >
                                {isCorrect ? '✓ Benar' : '✕ Salah'}
                              </span>
                            </div>
                            {!isCorrect && userAnswer >= 0 && (
                              <p className="text-xs text-red-700">
                                Pilihan Anda: <strong>{q.options[userAnswer]}</strong>
                              </p>
                            )}
                            <p className="text-xs text-emerald-800">
                              Jawaban benar: <strong>{q.options[q.correctIndex]}</strong>
                            </p>
                            <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-md border border-slate-200/70">
                              {q.explanation}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        onClick={startQuiz}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Ulangi Ujian Komprehensif
                      </button>

                      {lastResult.passed && onOpenCertificateProfile && (
                        <button
                          type="button"
                          onClick={() => onOpenCertificateProfile(course.id)}
                          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition-colors shadow-xs"
                        >
                          <Award className="w-4 h-4" />
                          Lihat &amp; Unduh Sertifikat PDF
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          ) : activeTab === 'assignments' ? (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Penugasan & Proyek Praktik Bisnis</h2>
                <p className="text-xs text-slate-600 mt-1">
                  Uji pemahaman Anda melalui proyek nyata: unggah pitch deck, tautan BMC, atau repositori koding untuk dinilai oleh mentor & dosen.
                </p>
              </div>

              {assignments.length === 0 ? (
                <div className="py-12 text-center border border-dashed border-slate-300 rounded-xl space-y-3">
                  <FileCheck2 className="w-10 h-10 text-slate-400 mx-auto" />
                  <p className="text-sm font-semibold text-slate-700">Belum Ada Tugas Proyek Terbuka</p>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Instruktur belum menerbitkan tugas proyek praktik untuk mata kuliah ini. Fokuslah menyelesaikan modul dan kuis evaluasi.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Assignment Selectors */}
                  {assignments.length > 1 && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {assignments.map((asg, idx) => {
                        const isSelected = (currentAssignment?.id || assignments[0].id) === asg.id;
                        return (
                          <button
                            key={asg.id}
                            type="button"
                            onClick={() => setSelectedAssignmentId(asg.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                              isSelected
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            Proyek #{idx + 1}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {currentAssignment && (
                    <div className="border border-slate-200 rounded-xl p-5 space-y-4 bg-slate-50/50">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-slate-200">
                        <div>
                          <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md mb-1.5">
                            Format: {currentAssignment.submissionFormat.replace('_', ' ').toUpperCase()}
                          </span>
                          <h3 className="text-base font-bold text-slate-900">{currentAssignment.title}</h3>
                          <p className="text-xs text-slate-500 mt-1 tabular-nums">
                            Batas Pengumpulan: {formatShortIdDateTime(currentAssignment.dueDateIso)} · Nilai Maks: {currentAssignment.maxScore}
                          </p>
                        </div>
                        {userSubmission ? (
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold shrink-0 ${
                              userSubmission.status === 'reviewed'
                                ? 'bg-emerald-100 text-emerald-800'
                                : userSubmission.status === 'needs_revision'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {userSubmission.status === 'reviewed'
                              ? `✓ Dinilai: ${userSubmission.score}/100`
                              : userSubmission.status === 'needs_revision'
                                ? '! Perlu Revisi'
                                : '⏳ Menunggu Review'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-200 text-slate-700 shrink-0">
                            Belum Mengumpulkan
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                        {currentAssignment.description}
                      </p>

                      {/* Previous Submission Box */}
                      {userSubmission && (
                        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
                          <p className="text-xs font-bold text-slate-900">Hasil Pengumpulan Anda:</p>
                          <div className="flex items-center gap-2 text-xs text-blue-600">
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                            <a
                              href={userSubmission.workUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline truncate"
                            >
                              {userSubmission.workUrl}
                            </a>
                          </div>
                          {userSubmission.notes && (
                            <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded-md">
                              Catatan Siswa: "{userSubmission.notes}"
                            </p>
                          )}
                          {userSubmission.feedback && (
                            <div className="mt-2 p-3 bg-emerald-50 border border-emerald-200 rounded-lg space-y-1">
                              <p className="text-xs font-bold text-emerald-900">
                                Feedback Pengajar ({userSubmission.gradedBy || 'Dosen'}):
                              </p>
                              <p className="text-xs text-emerald-800 leading-relaxed">
                                {userSubmission.feedback}
                              </p>
                            </div>
                          )}

                          {activeMaterial?.requiredAssignmentId === currentAssignment.id && (
                            <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                              <p className="text-xs font-semibold text-emerald-800">
                                ✓ Syarat tugas untuk Bagian {activeMaterial.subPartCode || ''} sudah terpenuhi.
                              </p>
                              <button
                                type="button"
                                onClick={() => setActiveTab('material')}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors shadow-2xs"
                              >
                                <ArrowLeft className="w-3.5 h-3.5" />
                                Kembali ke Materi &amp; Lanjut
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Submission Form */}
                      <form onSubmit={handleAssignmentSubmit} className="space-y-3 pt-2">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Tautan Berkas Tugas / Pitch Deck / Repositori GitHub
                          </label>
                          <input
                            type="url"
                            required
                            placeholder="https://drive.google.com/... atau https://github.com/..."
                            value={assignmentWorkUrl}
                            onChange={(e) => setAssignmentWorkUrl(e.target.value)}
                            className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-blue-500 focus:outline-hidden"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Catatan atau Penjelasan Proyek (Opsional)
                          </label>
                          <textarea
                            rows={2}
                            placeholder="Ringkasan poin penting, instruksi akses file, atau keterangan tambahan..."
                            value={assignmentNotes}
                            onChange={(e) => setAssignmentNotes(e.target.value)}
                            className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-blue-500 focus:outline-hidden"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={submittingAssignment || !assignmentWorkUrl.trim()}
                          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-colors disabled:opacity-50"
                        >
                          <FolderGit2 className="w-3.5 h-3.5" />
                          {submittingAssignment
                            ? 'Menyimpan Tugas...'
                            : userSubmission
                              ? 'Kirim Ulang / Perbarui Tugas'
                              : 'Kumpulkan Tugas Sekarang'}
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : activeTab === 'ai_mentor' ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-emerald-600 text-white flex items-center justify-center shadow-xs">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      Mentor AI Bisnis & Teknologi HIPMI
                      <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full uppercase">
                        Gemini 2.5
                      </span>
                    </h2>
                    <p className="text-xs text-slate-500">
                      Konsultasikan ide bisnis, validasi MVP, atau pemahaman koding 24/7.
                    </p>
                  </div>
                </div>
              </div>

              {/* Chat Message Window */}
              <div className="h-[380px] overflow-y-auto space-y-3.5 p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                {aiChatHistory.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.sender === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                        msg.sender === 'user'
                          ? 'bg-blue-600 text-white rounded-br-none shadow-xs'
                          : 'bg-white text-slate-900 border border-slate-200 rounded-bl-none shadow-xs'
                      }`}
                    >
                      <MarkdownContent content={msg.text} />
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1 px-1">
                      {msg.sender === 'user' ? 'Anda' : 'Mentor AI'} · {msg.timestamp}
                    </span>
                  </div>
                ))}

                {aiLoading && (
                  <div className="flex items-start gap-2 text-xs text-slate-500 italic p-2">
                    <Sparkles className="w-4 h-4 text-amber-500 animate-spin" />
                    <span>Mentor AI sedang merumuskan jawaban terbaik untuk Anda...</span>
                  </div>
                )}
              </div>

              {/* Quick Prompt Suggestions */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] font-semibold text-slate-500">Pertanyaan Populer:</span>
                <button
                  type="button"
                  onClick={() =>
                    void handleSendAiMessage(
                      `Bisa jelaskan ringkasan materi "${activeMaterial?.title || course.title}" dalam 3 poin actionable?`
                    )
                  }
                  className="rounded-full bg-slate-100 hover:bg-slate-200 px-3 py-1 text-[11px] font-medium text-slate-700 transition-colors"
                >
                  💡 Rangkum materi ini
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void handleSendAiMessage(
                      'Bagaimana cara memvalidasi ide bisnis dengan modal minim dan mewawancarai calon pelanggan?'
                    )
                  }
                  className="rounded-full bg-slate-100 hover:bg-slate-200 px-3 py-1 text-[11px] font-medium text-slate-700 transition-colors"
                >
                  🚀 Validasi ide bisnis
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void handleSendAiMessage(
                      'Bagaimana rumus menghitung Harga Pokok Penjualan (HPP) dan Break-Even Point (BEP)?'
                    )
                  }
                  className="rounded-full bg-slate-100 hover:bg-slate-200 px-3 py-1 text-[11px] font-medium text-slate-700 transition-colors"
                >
                  💰 Hitung HPP & BEP
                </button>
              </div>

              {/* Chat Input Bar */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Ketik pertanyaan atau kendala belajar Anda di sini..."
                  value={aiInputText}
                  onChange={(e) => setAiInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleSendAiMessage();
                  }}
                  disabled={aiLoading}
                  className="flex-1 text-xs rounded-xl border border-slate-300 px-4 py-2.5 text-slate-900 focus:border-blue-600 focus:outline-hidden bg-white shadow-xs"
                />
                <button
                  type="button"
                  onClick={() => void handleSendAiMessage()}
                  disabled={aiLoading || !aiInputText.trim()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs font-bold text-white transition-colors disabled:opacity-50 shrink-0 shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  Kirim
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Pilih modul di sebelah kiri untuk mulai belajar.</p>
          )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
