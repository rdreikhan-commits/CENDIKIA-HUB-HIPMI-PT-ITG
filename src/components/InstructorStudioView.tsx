import React, { useMemo, useRef, useState } from 'react';
import {
  BookPlus,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  Layers,
  Lock,
  Pencil,
  Plus,
  PlusCircle,
  Presentation,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  AiGeneratedQuestion,
  Assignment,
  AssignmentSubmission,
  Course,
  CourseQuota,
  Enrollment,
  Material,
  MaterialFileType,
  NormalizedRole,
  Quiz,
  QuizQuestion,
  UserSubscription,
} from '../types/lms';
import { STARTER_INSTRUCTOR_IDS } from '../data/starterData';
import { RichWordEditor, ensureHtmlContent } from './RichWordEditor';

interface InstructorStudioViewProps {
  courses: Course[];
  courseQuotas: Record<string, CourseQuota>;
  instructorEnrollments: Enrollment[];
  materialsByCourse?: Record<string, Material[]>;
  allQuizzesByCourse?: Record<string, Quiz>;
  assignments?: Record<string, Assignment[]>;
  submissions?: AssignmentSubmission[];
  currentUserId?: string;
  effectiveRole: NormalizedRole;
  isInstructor: boolean;
  subscription: UserSubscription | null;
  onGoSubscription: () => void;
  onOpenCourse: (courseId: string) => void;
  onUpdateCourseQuota: (course: Course, nextMaxQuota: number) => Promise<boolean>;
  onUpdateCourse?: (
    courseId: string,
    updates: {
      title?: string;
      subtitle?: string;
      description?: string;
      category?: string;
      level?: 'Dasar' | 'Menengah' | 'Mahir';
      maxQuota?: number;
    }
  ) => Promise<boolean>;
  onDeleteCourse?: (courseId: string) => Promise<boolean>;
  onAddCourseMaterial: (
    course: Course,
    input: {
      title: string;
      summary: string;
      contentMarkdown: string;
      contentHtml?: string;
      fileType: MaterialFileType;
      durationMinutes: number;
      deadlineAt?: string;
      videoUrl?: string;
      chapterNumber?: number;
      chapterTitle?: string;
      attachmentUrl?: string;
      attachmentName?: string;
      attachmentMimeType?: string;
      attachmentSizeLabel?: string;
    }
  ) => Promise<boolean>;
  onUpdateMaterial?: (
    courseId: string,
    materialId: string,
    updates: {
      title?: string;
      summary?: string;
      contentMarkdown?: string;
      contentHtml?: string;
      videoUrl?: string;
      fileType?: MaterialFileType;
      durationMinutes?: number;
      deadlineAt?: string;
      chapterNumber?: number;
      chapterTitle?: string;
      attachmentUrl?: string;
      attachmentName?: string;
      attachmentMimeType?: string;
      attachmentSizeLabel?: string;
    }
  ) => Promise<boolean>;
  onDeleteMaterial?: (courseId: string, materialId: string) => Promise<boolean>;
  onAddQuizQuestion?: (quizId: string, question: Omit<QuizQuestion, 'id'>) => Promise<boolean>;
  onDeleteQuizQuestion?: (quizId: string, questionId: string) => Promise<boolean>;
  onGradeAssignment?: (
    submissionId: string,
    score: number,
    feedback: string,
    status?: 'reviewed' | 'needs_revision'
  ) => Promise<boolean>;
  onGenerateAiQuiz?: (params: {
    materialTitle: string;
    materialContent: string;
    count?: number;
  }) => Promise<{ success: boolean; questions: AiGeneratedQuestion[] }>;
  onCreateCourse: (input: {
    title: string;
    subtitle: string;
    description: string;
    category: string;
    level: 'Dasar' | 'Menengah' | 'Mahir';
    maxQuota: number;
    materialTitle: string;
    materialSummary: string;
    materialContent: string;
    materialContentHtml?: string;
    materialFileType: MaterialFileType;
    materialDeadlineAt?: string;
    materialVideoUrl?: string;
    attachmentUrl?: string;
    attachmentName?: string;
    attachmentMimeType?: string;
    attachmentSizeLabel?: string;
    quizTitle: string;
    questionPrompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }) => Promise<string | undefined>;
}

function detectFileTypeFromName(fileName: string): MaterialFileType {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.ppt') || lower.endsWith('.pptx')) return 'PPTX';
  if (lower.endsWith('.doc') || lower.endsWith('.docx')) return 'DOCX';
  if (lower.endsWith('.pdf')) return 'PDF';
  if (lower.endsWith('.xls') || lower.endsWith('.xlsx') || lower.endsWith('.csv')) return 'Worksheet';
  return 'Markdown';
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function stripHtmlTags(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export const InstructorStudioView: React.FC<InstructorStudioViewProps> = ({
  courses,
  courseQuotas,
  instructorEnrollments,
  materialsByCourse = {},
  allQuizzesByCourse = {},
  submissions = [],
  currentUserId,
  effectiveRole,
  isInstructor,
  onOpenCourse,
  onUpdateCourseQuota,
  onUpdateCourse,
  onDeleteCourse,
  onAddCourseMaterial,
  onUpdateMaterial,
  onDeleteMaterial,
  onAddQuizQuestion,
  onDeleteQuizQuestion,
  onGradeAssignment,
  onGenerateAiQuiz,
  onCreateCourse,
}) => {
  const [studioTab, setStudioTab] = useState<
    'courses_quota' | 'material_builder' | 'quiz_builder' | 'grading'
  >('courses_quota');

  const isInstitutional =
    effectiveRole === 'dosen' ||
    effectiveRole === 'instruktur' ||
    effectiveRole === 'admin_master';

  const manageableCourses = useMemo(
    () =>
      courses.filter((c) => {
        if (effectiveRole === 'admin_master') return true;
        if (c.instructorId === currentUserId) return true;
        if (
          (effectiveRole === 'dosen' || effectiveRole === 'instruktur') &&
          (STARTER_INSTRUCTOR_IDS as readonly string[]).includes(c.instructorId)
        ) {
          return true;
        }
        return false;
      }),
    [courses, effectiveRole, currentUserId]
  );

  const ownCourses = courses.filter((c) => c.instructorId === currentUserId);

  // Target course for dedicated Material Builder & Quiz Builder
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const activeCourse =
    manageableCourses.find((c) => c.id === selectedCourseId) || manageableCourses[0] || null;

  // Material Builder States (Unified Word Editor + File Upload + Edit existing)
  const [editingMatId, setEditingMatId] = useState<string | null>(null);
  const [matChapterNumber, setMatChapterNumber] = useState<number>(1);
  const [matChapterTitle, setMatChapterTitle] = useState<string>('');
  const [matTitle, setMatTitle] = useState('');
  const [matSummary, setMatSummary] = useState('');
  const [matContentHtml, setMatContentHtml] = useState('');
  const [matFileType, setMatFileType] = useState<MaterialFileType>('PPTX');
  const [matVideoUrl, setMatVideoUrl] = useState('');
  const [matDuration, setMatDuration] = useState(25);
  const [matDeadlineLocal, setMatDeadlineLocal] = useState('');
  const [matAttachmentUrl, setMatAttachmentUrl] = useState('');
  const [matAttachmentName, setMatAttachmentName] = useState('');
  const [matAttachmentMime, setMatAttachmentMime] = useState('');
  const [matAttachmentSize, setMatAttachmentSize] = useState('');
  const [matExternalFileLink, setMatExternalFileLink] = useState('');
  const [savingMaterial, setSavingMaterial] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Quiz Builder States
  const [newQuestionPrompt, setNewQuestionPrompt] = useState('');
  const [newOptA, setNewOptA] = useState('');
  const [newOptB, setNewOptB] = useState('');
  const [newOptC, setNewOptC] = useState('');
  const [newOptD, setNewOptD] = useState('');
  const [newCorrectIndex, setNewCorrectIndex] = useState(0);
  const [newExplanation, setNewExplanation] = useState('');
  const [addingQuestion, setAddingQuestion] = useState(false);
  const [generatingAiQuiz, setGeneratingAiQuiz] = useState(false);

  // Create New Course Drawer/Modal State
  const [showCreateCourseModal, setShowCreateCourseModal] = useState(false);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Bisnis');
  const [level, setLevel] = useState<'Dasar' | 'Menengah' | 'Mahir'>('Dasar');
  const [maxQuota, setMaxQuota] = useState(40);
  const [submittingCourse, setSubmittingCourse] = useState(false);

  // Edit Course Modal State
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSubtitle, setEditSubtitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState('Teknologi');
  const [editLevel, setEditLevel] = useState<'Dasar' | 'Menengah' | 'Mahir'>('Dasar');
  const [editQuota, setEditQuota] = useState(40);
  const [savingCourseEdit, setSavingCourseEdit] = useState(false);

  // Grading & Quota States
  const [gradingDrafts, setGradingDrafts] = useState<
    Record<string, { score: number; feedback: string }>
  >({});
  const [savingGradeId, setSavingGradeId] = useState<string | null>(null);
  const [quotaDrafts, setQuotaDrafts] = useState<Record<string, string>>({});
  const [savingQuotaId, setSavingQuotaId] = useState<string | null>(null);

  if (!isInstructor && !isInstitutional) {
    return (
      <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center max-w-xl mx-auto">
        <Lock className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <h1 className="text-xl font-bold text-slate-900">Akses Terbatas untuk Pengajar</h1>
        <p className="text-sm text-slate-600 mt-2">
          Halaman Studio Pengajar hanya tersedia untuk akun Dosen, Instruktur, dan Admin Master.
        </p>
      </div>
    );
  }

  const activeParticipants = instructorEnrollments
    .filter((e) => e.status === 'in_progress' || e.status === 'completed')
    .slice(0, 8);

  const resetMaterialForm = (targetCourse?: Course | null) => {
    const courseMats = targetCourse ? materialsByCourse[targetCourse.id] || [] : activeCourseMaterials;
    const firstOrLast = courseMats[courseMats.length - 1];
    const defaultCh = firstOrLast?.chapterNumber ?? (courseMats.length > 0 ? courseMats.length : 1);
    const defaultChTitle =
      firstOrLast?.chapterTitle ||
      `${String(defaultCh).padStart(2, '0')}. Modul ${defaultCh}`;
    setEditingMatId(null);
    setMatChapterNumber(defaultCh);
    setMatChapterTitle(defaultChTitle);
    setMatTitle('');
    setMatSummary('');
    setMatContentHtml('');
    setMatFileType('PPTX');
    setMatVideoUrl('');
    setMatDuration(25);
    setMatDeadlineLocal('');
    setMatAttachmentUrl('');
    setMatAttachmentName('');
    setMatAttachmentMime('');
    setMatAttachmentSize('');
    setMatExternalFileLink('');
  };

  const selectModuleTarget = (chapterNum: number, titleOverride?: string) => {
    const matched = activeCourseMaterials.find((m) => m.chapterNumber === chapterNum);
    const numStr = String(chapterNum).padStart(2, '0');
    setMatChapterNumber(chapterNum);
    setMatChapterTitle(titleOverride ?? matched?.chapterTitle ?? `${numStr}. Modul ${chapterNum}`);
  };

  const startNewModuleDraft = (nextModuleNum: number) => {
    resetMaterialForm();
    const numStr = String(nextModuleNum).padStart(2, '0');
    setMatChapterNumber(nextModuleNum);
    setMatChapterTitle(`${numStr}. Topik Modul ${nextModuleNum}`);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const detectedType = detectFileTypeFromName(file.name);
    setMatFileType(detectedType);
    setMatAttachmentName(file.name);
    setMatAttachmentMime(file.type || 'application/octet-stream');
    setMatAttachmentSize(formatFileSize(file.size));
    setMatExternalFileLink('');
    if (!matTitle.trim()) {
      setMatTitle(file.name.replace(/\.[^/.]+$/, ''));
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMatAttachmentUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse) return;
    const plainText = stripHtmlTags(matContentHtml);
    const effectiveAttachmentUrl = matAttachmentUrl || matExternalFileLink.trim() || undefined;
    const effectiveAttachmentName =
      matAttachmentName ||
      (matExternalFileLink.trim()
        ? `${matTitle.trim() || 'Lampiran Materi'}`
        : undefined);
    const safeMarkdown =
      plainText.length >= 5
        ? plainText
        : matSummary.trim() || 'Lihat berkas lampiran materi yang diunggah.';

    const resolvedChapterNum = Math.max(1, Math.min(50, Math.round(matChapterNumber || 1)));
    const resolvedChapterTitle =
      matChapterTitle.trim() ||
      `${String(resolvedChapterNum).padStart(2, '0')}. Modul ${resolvedChapterNum}`;

    setSavingMaterial(true);
    try {
      if (editingMatId && onUpdateMaterial) {
        const ok = await onUpdateMaterial(activeCourse.id, editingMatId, {
          title: matTitle.trim(),
          summary: matSummary.trim() || `Materi ${matTitle.trim()}`,
          contentMarkdown: safeMarkdown,
          contentHtml: matContentHtml,
          fileType: matFileType,
          durationMinutes: matDuration,
          videoUrl: matVideoUrl.trim() || undefined,
          deadlineAt: matDeadlineLocal ? new Date(matDeadlineLocal).toISOString() : undefined,
          chapterNumber: resolvedChapterNum,
          chapterTitle: resolvedChapterTitle,
          attachmentUrl: effectiveAttachmentUrl,
          attachmentName: effectiveAttachmentName,
          attachmentMimeType: matAttachmentMime || undefined,
          attachmentSizeLabel: matAttachmentSize || (effectiveAttachmentUrl ? 'Tautan' : undefined),
        });
        if (ok) resetMaterialForm();
      } else {
        const ok = await onAddCourseMaterial(activeCourse, {
          title: matTitle.trim(),
          summary: matSummary.trim() || `Materi ${matTitle.trim()}`,
          contentMarkdown: safeMarkdown,
          contentHtml: matContentHtml,
          fileType: matFileType,
          durationMinutes: matDuration,
          videoUrl: matVideoUrl.trim() || undefined,
          deadlineAt: matDeadlineLocal ? new Date(matDeadlineLocal).toISOString() : undefined,
          chapterNumber: resolvedChapterNum,
          chapterTitle: resolvedChapterTitle,
          attachmentUrl: effectiveAttachmentUrl,
          attachmentName: effectiveAttachmentName,
          attachmentMimeType: matAttachmentMime || undefined,
          attachmentSizeLabel: matAttachmentSize || (effectiveAttachmentUrl ? 'Tautan' : undefined),
        });
        if (ok) resetMaterialForm();
      }
    } finally {
      setSavingMaterial(false);
    }
  };

  const startEditingMaterial = (mat: Material, fallbackChapterNum = 1) => {
    const chNum = mat.chapterNumber ?? fallbackChapterNum;
    setEditingMatId(mat.id);
    setMatChapterNumber(chNum);
    setMatChapterTitle(mat.chapterTitle || `${String(chNum).padStart(2, '0')}. Modul ${chNum}`);
    setMatTitle(mat.title);
    setMatSummary(mat.summary);
    setMatContentHtml(ensureHtmlContent(mat.contentHtml || mat.contentMarkdown));
    setMatFileType(mat.fileType);
    setMatDuration(mat.durationMinutes);
    setMatVideoUrl(mat.videoUrl || '');
    setMatDeadlineLocal(mat.deadlineAt ? mat.deadlineAt.slice(0, 16) : '');
    setMatAttachmentUrl(mat.attachmentUrl || '');
    setMatAttachmentName(mat.attachmentName || '');
    setMatAttachmentMime(mat.attachmentMimeType || '');
    setMatAttachmentSize(mat.attachmentSizeLabel || '');
    setStudioTab('material_builder');
  };

  const handleDeleteMaterial = async (courseId: string, materialId: string) => {
    if (!onDeleteMaterial) return;
    if (confirm('Apakah Anda yakin ingin menghapus modul materi ini?')) {
      if (editingMatId === materialId) resetMaterialForm();
      await onDeleteMaterial(courseId, materialId);
    }
  };

  const handleCreateCourseQuick = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingCourse(true);
    const createdId = await onCreateCourse({
      title,
      subtitle,
      description,
      category,
      level,
      maxQuota,
      materialTitle: '01. Pengenalan & Konsep Dasar',
      materialSummary: subtitle || 'Ringkasan pengantar materi kursus.',
      materialContent: description || 'Silakan tambahkan uraian atau unggah PPT pada tab Bikin & Upload Materi.',
      materialFileType: 'PPTX',
      quizTitle: `Kuis Evaluasi — ${title.trim()}`,
      questionPrompt: `Apa tujuan utama mempelajari ${title.trim()}?`,
      options: [
        'Menguasai konsep dan praktik terbaik secara terstruktur',
        'Sekadar menghafal istilah tanpa praktik',
        'Mengabaikan studi kasus lapangan',
        'Tidak relevan dengan capaian pembelajaran',
      ],
      correctIndex: 0,
      explanation: 'Kelas dirancang agar peserta memahami konsep sekaligus mampu mempraktikkannya.',
    });
    setSubmittingCourse(false);
    if (createdId) {
      setTitle('');
      setSubtitle('');
      setDescription('');
      setMaxQuota(40);
      setShowCreateCourseModal(false);
      setSelectedCourseId(createdId);
      setStudioTab('material_builder');
    }
  };

  const openEditCourseModal = (course: Course) => {
    setEditingCourse(course);
    setEditTitle(course.title);
    setEditSubtitle(course.subtitle || '');
    setEditDescription(course.description);
    setEditCategory(course.category);
    setEditLevel(course.level);
    setEditQuota(courseQuotas[course.id]?.maxQuota ?? course.maxQuota ?? 40);
  };

  const handleSaveCourseEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse || !onUpdateCourse) return;
    setSavingCourseEdit(true);
    try {
      await onUpdateCourse(editingCourse.id, {
        title: editTitle,
        subtitle: editSubtitle,
        description: editDescription,
        category: editCategory,
        level: editLevel,
        maxQuota: editQuota,
      });
      setEditingCourse(null);
    } finally {
      setSavingCourseEdit(false);
    }
  };

  const handleDeleteCourse = async (course: Course) => {
    if (!onDeleteCourse) return;
    if (confirm(`Apakah Anda yakin ingin menghapus kursus "${course.title}"?`)) {
      await onDeleteCourse(course.id);
    }
  };

  const handleAddQuizQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse || !onAddQuizQuestion) return;
    const quiz = allQuizzesByCourse[activeCourse.id];
    if (!quiz) return;
    setAddingQuestion(true);
    try {
      await onAddQuizQuestion(quiz.id, {
        prompt: newQuestionPrompt.trim(),
        options: [newOptA.trim(), newOptB.trim(), newOptC.trim(), newOptD.trim()],
        correctIndex: newCorrectIndex,
        explanation: newExplanation.trim() || 'Sesuai materi modul.',
      });
      setNewQuestionPrompt('');
      setNewOptA('');
      setNewOptB('');
      setNewOptC('');
      setNewOptD('');
      setNewCorrectIndex(0);
      setNewExplanation('');
    } finally {
      setAddingQuestion(false);
    }
  };

  const handleGenerateAiQuestionIntoBuilder = async () => {
    if (!activeCourse || !onGenerateAiQuiz) return;
    const mats = materialsByCourse[activeCourse.id] || [];
    const sampleMat = mats[mats.length - 1];
    const sourceText =
      stripHtmlTags(matContentHtml) ||
      sampleMat?.contentMarkdown ||
      activeCourse.description ||
      activeCourse.title;
    setGeneratingAiQuiz(true);
    try {
      const res = await onGenerateAiQuiz({
        materialTitle: sampleMat?.title || activeCourse.title,
        materialContent: sourceText,
        count: 1,
      });
      if (res.success && res.questions[0]) {
        const q = res.questions[0];
        setNewQuestionPrompt(q.prompt);
        setNewOptA(q.options[0] || '');
        setNewOptB(q.options[1] || '');
        setNewOptC(q.options[2] || '');
        setNewOptD(q.options[3] || '');
        setNewCorrectIndex(q.correctIndex || 0);
        setNewExplanation(q.explanation || '');
      }
    } finally {
      setGeneratingAiQuiz(false);
    }
  };

  const handleDeleteQuizQuestion = async (quizId: string, questionId: string) => {
    if (!onDeleteQuizQuestion) return;
    if (confirm('Apakah Anda yakin ingin menghapus butir soal kuis ini?')) {
      await onDeleteQuizQuestion(quizId, questionId);
    }
  };

  const handleSaveGrade = async (submissionId: string) => {
    if (!onGradeAssignment) return;
    const draft = gradingDrafts[submissionId];
    if (!draft) return;
    setSavingGradeId(submissionId);
    try {
      await onGradeAssignment(submissionId, draft.score, draft.feedback, 'reviewed');
    } finally {
      setSavingGradeId(null);
    }
  };

  const exportGradebookCsv = () => {
    const rows = [
      [
        'ID Pengumpulan',
        'Nama Siswa',
        'Email',
        'ID Kursus',
        'ID Tugas',
        'Nilai',
        'Status',
        'Feedback',
        'Tanggal Kumpul',
      ],
      ...submissions.map((s) => [
        s.id,
        s.userName,
        s.userEmail || '-',
        s.courseId,
        s.assignmentId,
        s.score !== undefined ? String(s.score) : 'Belum Dinilai',
        s.status,
        `"${(s.feedback || '').replace(/"/g, '""')}"`,
        s.submittedAtIso,
      ]),
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `Rekap_Nilai_LIK_Academy_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSaveQuota = async (course: Course) => {
    const fallbackQuota = courseQuotas[course.id]?.maxQuota ?? course.maxQuota ?? 50;
    const rawVal = quotaDrafts[course.id];
    const parsed = rawVal !== undefined ? Number(rawVal) : fallbackQuota;
    if (!Number.isFinite(parsed) || parsed < 1) return;
    setSavingQuotaId(course.id);
    try {
      await onUpdateCourseQuota(course, parsed);
    } finally {
      setSavingQuotaId(null);
    }
  };

  const activeCourseMaterials = activeCourse ? materialsByCourse[activeCourse.id] || [] : [];
  const activeCourseQuiz = activeCourse ? allQuizzesByCourse[activeCourse.id] : undefined;

  const existingModules = useMemo(() => {
    const map = new Map<
      number,
      { chapterNumber: number; chapterTitle: string; items: Material[] }
    >();
    const sorted = [...activeCourseMaterials].sort((a, b) => {
      const chA = a.chapterNumber ?? a.orderIndex;
      const chB = b.chapterNumber ?? b.orderIndex;
      if (chA !== chB) return chA - chB;
      return a.orderIndex - b.orderIndex;
    });
    sorted.forEach((mat, idx) => {
      const chNum = mat.chapterNumber ?? idx + 1;
      const chTitle =
        mat.chapterTitle || `${String(chNum).padStart(2, '0')}. Modul ${chNum}`;
      const existing = map.get(chNum);
      if (existing) {
        existing.items.push(mat);
      } else {
        map.set(chNum, { chapterNumber: chNum, chapterTitle: chTitle, items: [mat] });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.chapterNumber - b.chapterNumber);
  }, [activeCourseMaterials]);

  const nextModuleNumber =
    (existingModules[existingModules.length - 1]?.chapterNumber ?? 0) + 1;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Hero Banner Studio Pengajar */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#064E63] via-[#0B8391] to-[#14B8A6] p-6 sm:p-8 text-white shadow-lg">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE066] text-[#064E63] text-xs font-extrabold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {effectiveRole === 'dosen'
                  ? 'Ruang Kerja Pengajar Institusional'
                  : 'Studio Mentor & Pengajar'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Studio Materi, Soal &amp; Kelas Digital
            </h1>
            <p className="text-xs sm:text-sm text-cyan-50/95 leading-relaxed">
              Buat dan edit materi dengan editor bergaya Word, unggah slide PPT/PPTX atau PDF, serta susun bank soal kuis dengan mudah dalam satu tempat.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="bg-white/15 backdrop-blur-xs border border-white/25 rounded-2xl px-4 py-2.5 text-xs">
              <span className="text-cyan-100 block text-[10px] uppercase font-bold tracking-wider">
                Kelas Dikelola
              </span>
              <span className="font-extrabold text-white text-sm">
                {manageableCourses.length} Kelas · ∞ Tak Terbatas
              </span>
              <span className="text-[10px] text-[#FFE066] block font-bold">
                ✓ Akses Penuh Pengajar (Tanpa Langganan)
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowCreateCourseModal(true)}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] px-5 py-3 text-xs font-extrabold text-white hover:brightness-105 shadow-md whitespace-nowrap"
            >
              <BookPlus className="w-4 h-4" />
              + Buat Kelas Baru
            </button>
          </div>
        </div>
      </section>

      {/* 4 Clear & Friendly Navigation Tabs */}
      <div className="flex items-center gap-2 p-1.5 bg-white border border-teal-100 rounded-full overflow-x-auto shadow-2xs w-fit max-w-full">
        <button
          type="button"
          onClick={() => setStudioTab('courses_quota')}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-extrabold transition-all whitespace-nowrap ${
            studioTab === 'courses_quota'
              ? 'bg-gradient-to-r from-[#0B8391] to-[#0FA3B1] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#084C61]'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Kelola Kelas ({manageableCourses.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (!editingMatId && !matChapterTitle) {
              resetMaterialForm(activeCourse);
            }
            setStudioTab('material_builder');
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-extrabold transition-all whitespace-nowrap ${
            studioTab === 'material_builder'
              ? 'bg-gradient-to-r from-[#0B8391] to-[#0FA3B1] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#084C61]'
          }`}
        >
          <FilePlus2 className="w-3.5 h-3.5" />
          <span>Bikin &amp; Upload Materi</span>
        </button>

        <button
          type="button"
          onClick={() => setStudioTab('quiz_builder')}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-extrabold transition-all whitespace-nowrap ${
            studioTab === 'quiz_builder'
              ? 'bg-gradient-to-r from-[#0B8391] to-[#0FA3B1] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#084C61]'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Bikin &amp; Kelola Soal</span>
        </button>

        <button
          type="button"
          onClick={() => setStudioTab('grading')}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-extrabold transition-all whitespace-nowrap ${
            studioTab === 'grading'
              ? 'bg-gradient-to-r from-[#0B8391] to-[#0FA3B1] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#084C61]'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Penilaian Tugas ({submissions.length})</span>
        </button>
      </div>

      {/* TAB 1: KELOLA KELAS & KUOTA */}
      {studioTab === 'courses_quota' && (
        <section className="bg-white border border-teal-100 rounded-3xl p-6 space-y-6 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-cyan-50 text-[#0B8391] flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Daftar Kelas yang Anda Kelola
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Klik tombol <strong>Bikin Materi</strong> atau <strong>Bikin Soal</strong> pada kelas mana saja untuk langsung menyusun modul dan evaluasi.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateCourseModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 border border-teal-200 px-4 py-2 text-xs font-extrabold text-[#084C61] hover:bg-cyan-100 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Buat Kelas Baru
            </button>
          </div>

          {manageableCourses.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center border border-dashed border-teal-200 rounded-2xl">
              Belum ada kelas. Klik &ldquo;+ Buat Kelas Baru&rdquo; untuk mulai menerbitkan program.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {manageableCourses.map((course) => {
                const q = courseQuotas[course.id];
                const currentMax = q?.maxQuota ?? course.maxQuota ?? 50;
                const enrolledCount = q?.enrolledCount ?? 0;
                const remainingSeats = Math.max(0, currentMax - enrolledCount);
                const isFull = enrolledCount >= currentMax;
                const fillPct = Math.min(
                  100,
                  Math.round((enrolledCount / Math.max(1, currentMax)) * 100)
                );
                const draftVal = quotaDrafts[course.id] ?? String(currentMax);
                const isBusy = savingQuotaId === course.id;
                const courseMats = materialsByCourse[course.id] || [];
                const courseQuiz = allQuizzesByCourse[course.id];

                return (
                  <div
                    key={course.id}
                    className="border border-teal-100 rounded-3xl p-5 hover:border-[#0FA3B1] hover:shadow-md transition-all bg-[#F3FAFB]/40 space-y-4"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-100 text-[#084C61]">
                            {course.category} · {course.level}
                          </span>
                          <span className="text-slate-500 font-semibold">
                            {courseMats.length || course.materialCount} Materi ·{' '}
                            {courseQuiz?.questions.length || 0} Soal
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              isFull
                                ? 'bg-red-50 text-red-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {isFull ? 'Kuota Penuh' : `Sisa ${remainingSeats} Kursi`}
                          </span>
                        </div>

                        <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                          {course.title}
                        </h3>

                        <div className="space-y-1 pt-0.5 max-w-md">
                          <div className="flex justify-between text-[11px] text-slate-500">
                            <span>Keterisian Kuota</span>
                            <span className="font-bold text-slate-800">
                              {enrolledCount} / {currentMax} Peserta ({fillPct}%)
                            </span>
                          </div>
                          <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                            <div
                              className={`h-2 rounded-full transition-all ${
                                isFull ? 'bg-red-500' : 'bg-[#0FA3B1]'
                              }`}
                              style={{ width: `${fillPct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {/* Quota inline editor */}
                        <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-full px-3 py-1">
                          <label
                            htmlFor={`quota-${course.id}`}
                            className="text-[11px] text-slate-500 font-semibold"
                          >
                            Kuota:
                          </label>
                          <input
                            id={`quota-${course.id}`}
                            type="number"
                            min={Math.max(1, enrolledCount)}
                            max={5000}
                            value={draftVal}
                            onChange={(e) =>
                              setQuotaDrafts((prev) => ({
                                ...prev,
                                [course.id]: e.target.value,
                              }))
                            }
                            className="w-14 text-center text-xs font-mono font-bold text-slate-900 focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleSaveQuota(course)}
                            className="px-2.5 py-1 rounded-full bg-[#0B8391] hover:brightness-105 text-white font-bold text-[11px] disabled:opacity-50"
                            title="Simpan Kuota"
                          >
                            <Save className="w-3 h-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCourseId(course.id);
                            resetMaterialForm(course);
                            setStudioTab('material_builder');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0B8391] to-[#0FA3B1] px-4 py-2 text-xs font-extrabold text-white hover:brightness-105 shadow-xs"
                        >
                          <FilePlus2 className="w-3.5 h-3.5" />
                          Bikin Materi
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCourseId(course.id);
                            setStudioTab('quiz_builder');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] px-4 py-2 text-xs font-extrabold text-white hover:brightness-105 shadow-xs"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          Bikin Soal
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenCourse(course.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#0B8391]" />
                          Preview
                        </button>

                        {onUpdateCourse && (
                          <button
                            type="button"
                            onClick={() => openEditCourseModal(course)}
                            className="p-2 rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                            title="Edit Info Kelas"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {!course.isStarter && onDeleteCourse && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteCourse(course)}
                            title="Hapus Kelas"
                            className="p-2 rounded-full border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeParticipants.length > 0 && (
            <div className="space-y-2 pt-2">
              <p className="text-xs font-bold text-slate-500">Peserta Terdaftar Terbaru</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {activeParticipants.map((enr) => {
                  const courseTitle =
                    courses.find((c) => c.id === enr.courseId)?.title || enr.courseId;
                  return (
                    <div
                      key={enr.id}
                      className="rounded-2xl border border-slate-200 px-4 py-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">{enr.userName}</p>
                        <p className="text-slate-500 truncate">{courseTitle}</p>
                      </div>
                      <span className="font-mono font-bold shrink-0 text-emerald-700 tabular-nums">
                        {enr.status === 'completed'
                          ? 'Lulus (100%)'
                          : `Aktif (${enr.progressPercent}%)`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: BIKIN & UPLOAD MATERI (WORD EDITOR + PPT/PDF/DOCX UPLOAD) */}
      {studioTab === 'material_builder' && activeCourse && (
        <div className="space-y-6">
          {/* Course Target Picker */}
          <div className="bg-white border border-teal-100 rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-cyan-50 text-[#0B8391] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <label
                  htmlFor="material-course-select"
                  className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-400"
                >
                  Pilih Kelas untuk Bikin / Edit Materi
                </label>
                <select
                  id="material-course-select"
                  value={activeCourse.id}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    const nextCourse = manageableCourses.find((c) => c.id === nextId) || null;
                    setSelectedCourseId(nextId);
                    resetMaterialForm(nextCourse);
                  }}
                  className="mt-0.5 text-sm font-extrabold text-[#084C61] bg-transparent focus:outline-none cursor-pointer"
                >
                  {manageableCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({(materialsByCourse[c.id] || []).length || c.materialCount} modul)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {editingMatId && (
                <button
                  type="button"
                  onClick={() => resetMaterialForm()}
                  className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  + Buat Materi Baru
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenCourse(activeCourse.id)}
                className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 border border-teal-200 px-4 py-2 text-xs font-bold text-[#084C61] hover:bg-cyan-100"
              >
                <Eye className="w-3.5 h-3.5" />
                Lihat di Ruang Belajar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 8 cols: Roomy Word Editor + Flexible File Upload */}
            <form
              onSubmit={(e) => void handleSaveMaterial(e)}
              className="lg:col-span-8 bg-white border border-teal-100 rounded-3xl p-5 sm:p-6 space-y-5 shadow-2xs"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    {editingMatId ? 'Edit Materi Terpilih' : 'Buat & Unggah Materi Baru'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pilih masuk ke Modul 1, Modul 2, atau buat modul baru, lalu unggah PPT/PDF/Word atau ketik langsung.
                  </p>
                </div>
                <span className="rounded-full bg-[#FFE066] px-3 py-1 text-[11px] font-extrabold text-[#064E63]">
                  Mode Fleksibel
                </span>
              </div>

              {/* Pemisah & Penempatan Bab / Modul (Modul 1, Modul 2, dst.) */}
              <div className="rounded-2xl border border-teal-200 bg-cyan-50/40 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-[#084C61]">
                      Penempatan Bab / Modul (Pisahkan Modul 1, Modul 2, dst.)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Pilih modul yang sudah ada untuk menambah sub-materi ke dalamnya, atau klik{' '}
                      <strong>+ Buat Modul {nextModuleNumber}</strong> untuk membuka bab baru.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => startNewModuleDraft(nextModuleNumber)}
                    className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] px-3.5 py-1.5 text-[11px] font-extrabold text-white hover:brightness-105 shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Buat Modul {nextModuleNumber}
                  </button>
                </div>

                {existingModules.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {existingModules.map((mod) => {
                      const isSelected = matChapterNumber === mod.chapterNumber;
                      return (
                        <button
                          key={mod.chapterNumber}
                          type="button"
                          onClick={() => selectModuleTarget(mod.chapterNumber, mod.chapterTitle)}
                          className={`rounded-full px-3 py-1.5 text-[11px] font-extrabold border transition-all ${
                            isSelected
                              ? 'bg-[#0B8391] text-white border-[#0B8391] shadow-2xs'
                              : 'bg-white text-slate-700 border-teal-200 hover:border-[#0FA3B1]'
                          }`}
                        >
                          Modul {mod.chapterNumber} ({mod.items.length} materi)
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-3">
                    <label
                      htmlFor="mat-chapter-number"
                      className="block text-[11px] font-bold text-slate-700 mb-1"
                    >
                      Nomor Modul
                    </label>
                    <input
                      id="mat-chapter-number"
                      type="number"
                      min={1}
                      max={50}
                      value={matChapterNumber}
                      onChange={(e) => {
                        const val = Math.max(1, Number(e.target.value) || 1);
                        selectModuleTarget(val);
                      }}
                      className="w-full rounded-xl border border-teal-200 bg-white px-3 py-2 text-xs font-extrabold text-[#084C61] tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-9">
                    <label
                      htmlFor="mat-chapter-title"
                      className="block text-[11px] font-bold text-slate-700 mb-1"
                    >
                      Nama / Judul Modul (Ditampilkan di Sidebar Siswa)
                    </label>
                    <input
                      id="mat-chapter-title"
                      type="text"
                      maxLength={140}
                      value={matChapterTitle}
                      onChange={(e) => setMatChapterTitle(e.target.value)}
                      placeholder={`Contoh: 0${matChapterNumber}. Strategi Pemasaran & Validasi Pasar`}
                      className="w-full rounded-xl border border-teal-200 bg-white px-3.5 py-2 text-xs font-semibold focus:border-[#0FA3B1] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Metadata Inputs */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-7">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Judul Materi / Pertemuan
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={140}
                    value={matTitle}
                    onChange={(e) => setMatTitle(e.target.value)}
                    placeholder="Contoh: Bab 2 · Presentasi Pitch Deck & Strategi Pasar"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium focus:border-[#0FA3B1] focus:outline-none"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Jenis File Utama
                  </label>
                  <select
                    value={matFileType}
                    onChange={(e) => setMatFileType(e.target.value as MaterialFileType)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium focus:border-[#0FA3B1] focus:outline-none"
                  >
                    <option value="PPTX">PowerPoint (.PPT / .PPTX)</option>
                    <option value="PDF">Dokumen PDF (.PDF)</option>
                    <option value="DOCX">Dokumen Word (.DOCX)</option>
                    <option value="Worksheet">Excel / Lembar Kerja</option>
                    <option value="Slide">Ringkasan Slide</option>
                    <option value="Markdown">Artikel / Catatan</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Durasi (mnt)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={600}
                    value={matDuration}
                    onChange={(e) => setMatDuration(Number(e.target.value) || 25)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Ringkasan Singkat Materi (Opsional)
                  </label>
                  <input
                    type="text"
                    maxLength={400}
                    value={matSummary}
                    onChange={(e) => setMatSummary(e.target.value)}
                    placeholder="Inti bahasan atau sasaran belajar..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Link Video YouTube Pembelajaran (Opsional)
                  </label>
                  <input
                    type="url"
                    value={matVideoUrl}
                    onChange={(e) => setMatVideoUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Flexible File Upload Box (PPT, PPTX, PDF, DOCX, XLSX, CSV) */}
              <div className="rounded-2xl border-2 border-dashed border-teal-200 bg-[#F3FAFB] p-4 sm:p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#0B8391] to-[#0FA3B1] text-white flex items-center justify-center shrink-0">
                      <Presentation className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-[#084C61]">
                        Upload Berkas Presentasi / Dokumen (PPT, PPTX, PDF, Word, Excel)
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Siswa dapat mengunduh file presentasi atau dokumen ini langsung dari halaman materi.
                      </p>
                    </div>
                  </div>

                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".ppt,.pptx,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.md"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#0FA3B1] px-4 py-2 text-xs font-extrabold text-[#084C61] hover:bg-cyan-50 shadow-2xs whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#0FA3B1]" />
                      Pilih File (PPT / PDF / Word)
                    </button>
                  </div>
                </div>

                {matAttachmentName ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-white border border-teal-200 px-3.5 py-2.5 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="rounded-lg bg-emerald-100 text-emerald-800 px-2 py-0.5 font-extrabold text-[10px]">
                        {matFileType}
                      </span>
                      <span className="font-bold text-slate-900 truncate">{matAttachmentName}</span>
                      {matAttachmentSize && (
                        <span className="text-slate-400 shrink-0">({matAttachmentSize})</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMatAttachmentUrl('');
                        setMatAttachmentName('');
                        setMatAttachmentMime('');
                        setMatAttachmentSize('');
                      }}
                      className="text-red-600 hover:underline font-semibold shrink-0"
                    >
                      Hapus File
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-500 shrink-0">Atau tempel link file:</span>
                    <input
                      type="url"
                      value={matExternalFileLink}
                      onChange={(e) => setMatExternalFileLink(e.target.value)}
                      placeholder="https://docs.google.com/presentation/... (Opsional)"
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    />
                  </div>
                )}
              </div>

              {/* Word-Style Rich Text Editor */}
              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-slate-800">
                  Isi Penjelasan Materi (Editor Bergaya Microsoft Word)
                </label>
                <RichWordEditor
                  value={matContentHtml}
                  onChange={setMatContentHtml}
                  minHeight={240}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-500 font-medium">Tenggat (Opsional):</span>
                  <input
                    type="datetime-local"
                    value={matDeadlineLocal}
                    onChange={(e) => setMatDeadlineLocal(e.target.value)}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
                  />
                </div>

                <div className="flex items-center gap-2">
                  {editingMatId && (
                    <button
                      type="button"
                      onClick={() => resetMaterialForm()}
                      className="rounded-full border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                    >
                      Batal Edit
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={savingMaterial || !matTitle.trim()}
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] px-6 py-2.5 text-xs font-extrabold text-white hover:brightness-105 shadow-md disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    {savingMaterial
                      ? 'Menyimpan...'
                      : editingMatId
                        ? 'Simpan Perubahan Materi'
                        : 'Terbitkan Materi ke Kelas'}
                  </button>
                </div>
              </div>
            </form>

            {/* Right 4 cols: Daftar Materi yang Sudah Ada di Kelas Ini (Dikelompokkan per Modul) */}
            <aside className="lg:col-span-4 bg-white border border-teal-100 rounded-3xl p-5 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Struktur Modul ({existingModules.length} Modul)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Total {activeCourseMaterials.length} sub-materi
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startNewModuleDraft(nextModuleNumber)}
                  className="inline-flex items-center gap-1 rounded-full bg-cyan-50 border border-teal-200 px-3 py-1.5 text-[11px] font-extrabold text-[#084C61] hover:bg-cyan-100 shrink-0"
                >
                  <Plus className="w-3 h-3" />
                  Modul {nextModuleNumber}
                </button>
              </div>

              {existingModules.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-2xl">
                  Belum ada materi pada kelas ini.
                </p>
              ) : (
                <div className="space-y-3.5 max-h-[640px] overflow-y-auto pr-1">
                  {existingModules.map((mod) => (
                    <div
                      key={mod.chapterNumber}
                      className="rounded-2xl border border-teal-100 bg-[#F3FAFB]/60 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-teal-100/80">
                        <div className="min-w-0">
                          <span className="inline-block rounded-full bg-[#0B8391] text-white px-2 py-0.5 text-[10px] font-extrabold mr-1.5">
                            Modul {mod.chapterNumber}
                          </span>
                          <span className="text-xs font-extrabold text-[#084C61] line-clamp-1">
                            {mod.chapterTitle}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            resetMaterialForm();
                            selectModuleTarget(mod.chapterNumber, mod.chapterTitle);
                          }}
                          className="shrink-0 rounded-full bg-white border border-teal-200 px-2.5 py-1 text-[10px] font-extrabold text-[#0B8391] hover:bg-cyan-50"
                          title={`Tambah sub-materi ke Modul ${mod.chapterNumber}`}
                        >
                          + Isi Modul {mod.chapterNumber}
                        </button>
                      </div>

                      <div className="space-y-2">
                        {mod.items.map((mat) => (
                          <div
                            key={mat.id}
                            className={`rounded-xl border p-2.5 text-xs transition-all space-y-1.5 ${
                              editingMatId === mat.id
                                ? 'border-[#0FA3B1] bg-cyan-50'
                                : 'border-slate-200 bg-white hover:border-teal-200'
                            }`}
                          >
                            <p className="font-bold text-slate-900 leading-snug">
                              #{mat.orderIndex}. {mat.title}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-md bg-cyan-100 text-[#084C61] px-1.5 py-0.5 text-[10px] font-bold">
                                {mat.fileType}
                              </span>
                              {mat.attachmentName && (
                                <span className="rounded-md bg-emerald-100 text-emerald-800 px-1.5 py-0.5 text-[10px] font-bold truncate max-w-[140px]">
                                  📎 {mat.attachmentName}
                                </span>
                              )}
                              {mat.videoUrl && (
                                <span className="rounded-md bg-amber-100 text-amber-800 px-1.5 py-0.5 text-[10px] font-bold">
                                  Video
                                </span>
                              )}
                            </div>

                            <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-slate-100">
                              {onUpdateMaterial && (
                                <button
                                  type="button"
                                  onClick={() => startEditingMaterial(mat, mod.chapterNumber)}
                                  className="inline-flex items-center gap-1 rounded-full bg-slate-50 border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold text-[#084C61] hover:border-[#0FA3B1]"
                                >
                                  <Pencil className="w-3 h-3" />
                                  Edit di Word
                                </button>
                              )}
                              {onDeleteMaterial && (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteMaterial(activeCourse.id, mat.id)}
                                  className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700 hover:bg-red-100"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* TAB 3: BIKIN & KELOLA SOAL (INTUITIVE QUIZ BUILDER) */}
      {studioTab === 'quiz_builder' && activeCourse && (
        <div className="space-y-6">
          {/* Course Target Picker */}
          <div className="bg-white border border-teal-100 rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 text-[#FF7A00] flex items-center justify-center shrink-0">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <label
                  htmlFor="quiz-course-select"
                  className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-400"
                >
                  Pilih Kelas untuk Bikin / Edit Soal Evaluasi
                </label>
                <select
                  id="quiz-course-select"
                  value={activeCourse.id}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="mt-0.5 text-sm font-extrabold text-[#084C61] bg-transparent focus:outline-none cursor-pointer"
                >
                  {manageableCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({allQuizzesByCourse[c.id]?.questions.length || 0} soal)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {onGenerateAiQuiz && (
              <button
                type="button"
                onClick={() => void handleGenerateAiQuestionIntoBuilder()}
                disabled={generatingAiQuiz}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE066] hover:brightness-95 px-4 py-2 text-xs font-extrabold text-[#064E63] shadow-2xs disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {generatingAiQuiz ? 'Menyusun Soal AI...' : 'Isi Otomatis Contoh Soal dari AI ✨'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 6 cols: Simple Question Creator */}
            <form
              onSubmit={(e) => void handleAddQuizQuestion(e)}
              className="lg:col-span-6 bg-white border border-teal-100 rounded-3xl p-6 space-y-4 shadow-2xs"
            >
              <div className="pb-3 border-b border-slate-100">
                <h2 className="text-base font-extrabold text-slate-900">
                  Tambah Pertanyaan Baru
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tulis soal, isi 4 pilihan jawaban, lalu klik tombol <strong>&ldquo;Benar&rdquo;</strong> tepat di opsi kunci jawaban.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Pertanyaan
                </label>
                <textarea
                  rows={3}
                  required
                  value={newQuestionPrompt}
                  onChange={(e) => setNewQuestionPrompt(e.target.value)}
                  placeholder="Ketik pertanyaan evaluasi di sini..."
                  className="w-full rounded-2xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#0FA3B1] focus:outline-none"
                />
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs font-bold text-slate-700">
                  Pilihan Jawaban (Klik &ldquo;✓ Kunci&rdquo; pada jawaban yang benar)
                </label>
                {[
                  { idx: 0, label: 'A', val: newOptA, set: setNewOptA },
                  { idx: 1, label: 'B', val: newOptB, set: setNewOptB },
                  { idx: 2, label: 'C', val: newOptC, set: setNewOptC },
                  { idx: 3, label: 'D', val: newOptD, set: setNewOptD },
                ].map((opt) => {
                  const isCorrect = newCorrectIndex === opt.idx;
                  return (
                    <div
                      key={opt.idx}
                      className={`flex items-center gap-2 rounded-2xl border p-1.5 transition-all ${
                        isCorrect
                          ? 'border-emerald-400 bg-emerald-50/70'
                          : 'border-slate-200 bg-slate-50/40'
                      }`}
                    >
                      <span className="w-7 h-7 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-xs font-extrabold text-[#084C61] shrink-0">
                        {opt.label}
                      </span>
                      <input
                        type="text"
                        required
                        value={opt.val}
                        onChange={(e) => opt.set(e.target.value)}
                        placeholder={`Ketik pilihan ${opt.label}...`}
                        className="flex-1 bg-transparent px-2 py-1.5 text-xs font-medium text-slate-900 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setNewCorrectIndex(opt.idx)}
                        className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition-all shrink-0 ${
                          isCorrect
                            ? 'bg-emerald-600 text-white shadow-2xs'
                            : 'bg-white border border-slate-200 text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {isCorrect ? '✓ Kunci Benar' : 'Jadikan Kunci'}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Pembahasan Singkat (Ditampilkan ke siswa setelah menjawab)
                </label>
                <input
                  type="text"
                  value={newExplanation}
                  onChange={(e) => setNewExplanation(e.target.value)}
                  placeholder="Jelaskan alasan jawaban tersebut benar..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={addingQuestion || !activeCourseQuiz}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] px-5 py-3 text-xs font-extrabold text-white hover:brightness-105 shadow-md disabled:opacity-50"
              >
                <PlusCircle className="w-4 h-4" />
                {addingQuestion ? 'Menambahkan Soal...' : '+ Simpan Soal ke Bank Kuis'}
              </button>
            </form>

            {/* Right 6 cols: Visual Question Bank List */}
            <section className="lg:col-span-6 bg-white border border-teal-100 rounded-3xl p-6 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Bank Soal Aktif ({activeCourseQuiz?.questions.length || 0} Butir)
                  </h3>
                  <p className="text-xs text-slate-500">
                    {activeCourseQuiz?.title || 'Ujian & Evaluasi Kelas'}
                  </p>
                </div>
              </div>

              {!activeCourseQuiz || activeCourseQuiz.questions.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center border border-dashed border-slate-200 rounded-2xl">
                  Belum ada butir soal untuk kelas ini.
                </p>
              ) : (
                <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
                  {activeCourseQuiz.questions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-slate-200 bg-[#F3FAFB]/50 p-4 space-y-2.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-bold text-slate-900 leading-snug">
                          {idx + 1}. {q.prompt}
                        </p>
                        {onDeleteQuizQuestion && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleDeleteQuizQuestion(activeCourseQuiz.id, q.id)
                            }
                            className="p-1.5 rounded-full text-red-600 hover:bg-red-50 shrink-0"
                            title="Hapus Soal"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {q.options.map((opt, optIdx) => (
                          <div
                            key={optIdx}
                            className={`rounded-xl px-2.5 py-1.5 text-[11px] flex items-center gap-1.5 ${
                              optIdx === q.correctIndex
                                ? 'bg-emerald-100 text-emerald-900 font-bold'
                                : 'bg-white border border-slate-200 text-slate-600'
                            }`}
                          >
                            <span>{String.fromCharCode(65 + optIdx)}.</span>
                            <span className="truncate">{opt}</span>
                          </div>
                        ))}
                      </div>

                      {q.explanation && (
                        <p className="text-[11px] text-slate-500 italic">
                          Pembahasan: {q.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 4: PENILAIAN TUGAS */}
      {studioTab === 'grading' && (
        <section className="bg-white border border-teal-100 rounded-3xl p-6 space-y-6 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-[#0B8391]" />
                Penilaian Tugas &amp; Proyek Praktik Mahasiswa
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Tinjau kiriman tautan tugas, pitch deck, atau repositori koding, berikan nilai 0–100 dan umpan balik.
              </p>
            </div>
            <button
              type="button"
              onClick={exportGradebookCsv}
              disabled={submissions.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-teal-200 bg-cyan-50 hover:bg-cyan-100 text-[#084C61] text-xs font-extrabold disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              Ekspor Nilai (CSV)
            </button>
          </div>

          {submissions.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-teal-200 rounded-2xl space-y-2">
              <FileCheck2 className="w-10 h-10 text-[#0FA3B1] mx-auto" />
              <p className="text-sm font-bold text-slate-800">Belum Ada Tugas Masuk</p>
              <p className="text-xs text-slate-500">
                Tugas praktik yang dikumpulkan siswa akan tampil di sini untuk dinilai.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {submissions.map((sub) => {
                const draft = gradingDrafts[sub.id] || {
                  score: sub.score ?? 85,
                  feedback: sub.feedback || '',
                };
                const isBusy = savingGradeId === sub.id;
                const courseTitle =
                  courses.find((c) => c.id === sub.courseId)?.title || sub.courseId;

                return (
                  <div
                    key={sub.id}
                    className="border border-teal-100 rounded-2xl p-5 space-y-3 bg-[#F3FAFB]/60"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-slate-200 pb-2.5">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900">
                            {sub.userName}
                          </span>
                          <span
                            className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                              sub.status === 'reviewed'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {sub.status === 'reviewed'
                              ? `Dinilai: ${sub.score}/100`
                              : 'Menunggu Review'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {courseTitle} · Dikumpulkan: {sub.submittedAtIso.slice(0, 10)}
                        </p>
                      </div>

                      <a
                        href={sub.workUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B8391] bg-white border border-teal-200 px-3.5 py-1.5 rounded-full shrink-0 hover:bg-cyan-50"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Buka Berkas Tugas
                      </a>
                    </div>

                    {sub.notes && (
                      <p className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-200">
                        <strong>Catatan Siswa:</strong> &ldquo;{sub.notes}&rdquo;
                      </p>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1 items-end">
                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Nilai (0–100)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={draft.score}
                          onChange={(e) =>
                            setGradingDrafts((prev) => ({
                              ...prev,
                              [sub.id]: {
                                ...draft,
                                score: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                              },
                            }))
                          }
                          className="w-full text-xs font-mono font-bold rounded-xl border border-slate-300 px-3 py-2 text-slate-900 bg-white"
                        />
                      </div>
                      <div className="md:col-span-8">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Umpan Balik Mentor / Dosen
                        </label>
                        <input
                          type="text"
                          value={draft.feedback}
                          placeholder="Beri masukan untuk siswa..."
                          onChange={(e) =>
                            setGradingDrafts((prev) => ({
                              ...prev,
                              [sub.id]: { ...draft, feedback: e.target.value },
                            }))
                          }
                          className="w-full text-xs rounded-xl border border-slate-300 px-3 py-2 text-slate-900 bg-white"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleSaveGrade(sub.id)}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0B8391] hover:brightness-105 text-white font-bold text-xs py-2 px-3 disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {isBusy ? 'Menyimpan...' : 'Simpan'}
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

      {/* Modal: Buat Kelas Baru (Ringkas & Cepat) */}
      {showCreateCourseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">Buat Kelas Baru</h3>
                <p className="text-xs text-slate-500">
                  Setelah kelas dibuat, Anda langsung diarahkan ke Editor Materi Word &amp; Upload PPT.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateCourseModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleCreateCourseQuick(e)} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Judul Kelas</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Pemasaran Digital & Ekspor UMKM"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Kategori</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-medium"
                  >
                    <option value="Bisnis">Bisnis</option>
                    <option value="Teknologi">Teknologi</option>
                    <option value="Desain">Desain</option>
                    <option value="Sains">Sains</option>
                    <option value="Bahasa">Bahasa</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Level</label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as 'Dasar' | 'Menengah' | 'Mahir')}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-medium"
                  >
                    <option value="Dasar">Dasar</option>
                    <option value="Menengah">Menengah</option>
                    <option value="Mahir">Mahir</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Kuota</label>
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    value={maxQuota}
                    onChange={(e) => setMaxQuota(Number(e.target.value) || 40)}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Subjudul Singkat</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Satu kalimat manfaat kelas ini..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Deskripsi Kelas</label>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Jelaskan ruang lingkup materi dan target kompetensinya..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateCourseModal(false)}
                  className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingCourse}
                  className="rounded-full bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] px-5 py-2 text-xs font-extrabold text-white hover:brightness-105 disabled:opacity-50"
                >
                  {submittingCourse ? 'Membuat...' : 'Buat Kelas & Mulai Isi Materi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Detail Kelas */}
      {editingCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-extrabold text-base text-slate-900">Edit Detail Kelas</h3>
              <button
                type="button"
                onClick={() => setEditingCourse(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCourseEdit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Judul Kelas</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Subjudul</label>
                <input
                  type="text"
                  value={editSubtitle}
                  onChange={(e) => setEditSubtitle(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Deskripsi Lengkap</label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Kategori</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-300 px-2 py-2"
                  >
                    <option value="Teknologi">Teknologi</option>
                    <option value="Desain">Desain</option>
                    <option value="Bisnis">Bisnis</option>
                    <option value="Sains">Sains</option>
                    <option value="Bahasa">Bahasa</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tingkat</label>
                  <select
                    value={editLevel}
                    onChange={(e) => setEditLevel(e.target.value as 'Dasar' | 'Menengah' | 'Mahir')}
                    className="w-full text-xs rounded-xl border border-slate-300 px-2 py-2"
                  >
                    <option value="Dasar">Dasar</option>
                    <option value="Menengah">Menengah</option>
                    <option value="Mahir">Mahir</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Batas Kuota</label>
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    value={editQuota}
                    onChange={(e) => setEditQuota(Number(e.target.value) || 40)}
                    className="w-full text-xs font-mono rounded-xl border border-slate-300 px-2 py-2"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingCourse(null)}
                  className="px-4 py-2 text-xs font-bold rounded-full border border-slate-300 text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingCourseEdit}
                  className="px-5 py-2 text-xs font-extrabold rounded-full bg-[#0B8391] text-white hover:brightness-105 disabled:opacity-50"
                >
                  {savingCourseEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
