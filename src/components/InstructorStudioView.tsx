import React, { useState } from 'react';
import {
  BookPlus,
  CheckCircle2,
  FilePlus2,
  Lock,
  Plus,
  Save,
  Users,
} from 'lucide-react';
import {
  Course,
  CourseQuota,
  Enrollment,
  MaterialFileType,
  NormalizedRole,
  UserSubscription,
} from '../types/lms';
import { STARTER_INSTRUCTOR_IDS } from '../data/starterData';

interface InstructorStudioViewProps {
  courses: Course[];
  courseQuotas: Record<string, CourseQuota>;
  instructorEnrollments: Enrollment[];
  currentUserId?: string;
  effectiveRole: NormalizedRole;
  isInstructor: boolean;
  subscription: UserSubscription | null;
  onGoSubscription: () => void;
  onOpenCourse: (courseId: string) => void;
  onUpdateCourseQuota: (course: Course, nextMaxQuota: number) => Promise<boolean>;
  onAddCourseMaterial: (
    course: Course,
    input: {
      title: string;
      summary: string;
      contentMarkdown: string;
      fileType: MaterialFileType;
      durationMinutes: number;
      deadlineAt?: string;
    }
  ) => Promise<boolean>;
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
    materialFileType: 'PDF' | 'Markdown' | 'Worksheet' | 'Slide';
    materialDeadlineAt?: string;
    quizTitle: string;
    questionPrompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }) => Promise<string | undefined>;
}

export const InstructorStudioView: React.FC<InstructorStudioViewProps> = ({
  courses,
  courseQuotas,
  instructorEnrollments,
  currentUserId,
  effectiveRole,
  isInstructor,
  subscription,
  onGoSubscription,
  onOpenCourse,
  onUpdateCourseQuota,
  onAddCourseMaterial,
  onCreateCourse,
}) => {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Teknologi');
  const [level, setLevel] = useState<'Dasar' | 'Menengah' | 'Mahir'>('Dasar');
  const [maxQuota, setMaxQuota] = useState(40);

  const [materialTitle, setMaterialTitle] = useState('01. Pengenalan & Konsep Inti');
  const [materialSummary, setMaterialSummary] = useState('');
  const [materialContent, setMaterialContent] = useState('');
  const [materialFileType, setMaterialFileType] = useState<
    'PDF' | 'Markdown' | 'Worksheet' | 'Slide'
  >('PDF');
  const [materialDeadlineLocal, setMaterialDeadlineLocal] = useState('');

  const [quizTitle, setQuizTitle] = useState('Evaluasi Pemahaman Awal');
  const [questionPrompt, setQuestionPrompt] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIndex, setCorrectIndex] = useState(0);
  const [explanation, setExplanation] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Add sequential module state
  const ownCourses = courses.filter((c) => c.instructorId === currentUserId);
  const [targetCourseId, setTargetCourseId] = useState('');
  const [extraMatTitle, setExtraMatTitle] = useState('');
  const [extraMatSummary, setExtraMatSummary] = useState('');
  const [extraMatContent, setExtraMatContent] = useState('');
  const [extraMatType, setExtraMatType] = useState<MaterialFileType>('Markdown');
  const [extraMatDuration, setExtraMatDuration] = useState(25);
  const [extraMatDeadlineLocal, setExtraMatDeadlineLocal] = useState('');
  const [addingModule, setAddingModule] = useState(false);

  // Quota management state
  const [quotaDrafts, setQuotaDrafts] = useState<Record<string, string>>({});
  const [savingQuotaId, setSavingQuotaId] = useState<string | null>(null);

  const isInstitutional = effectiveRole === 'dosen' || effectiveRole === 'admin_master';

  if (!isInstructor && !isInstitutional) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
        <Lock className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <h1 className="text-xl font-bold text-slate-900">
          Studio Instruktur Memerlukan Langganan Aktif
        </h1>
        <p className="text-sm text-slate-600 mt-2 mb-5">
          Aktifkan paket bulanan Pemula (Gratis) atau Kreator Pro untuk mulai menerbitkan kursus, mengatur kuota peserta, mengunggah materi unduhan, dan membuat kuis daring.
        </p>
        <button
          onClick={onGoSubscription}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          Lihat Paket Langganan Instruktur
        </button>
      </div>
    );
  }

  const maxCourses = isInstitutional ? 999 : subscription?.maxCourses || 2;
  const reachedQuota = ownCourses.length >= maxCourses;

  const manageableCourses = courses.filter((c) => {
    if (effectiveRole === 'admin_master') return true;
    if (c.instructorId === currentUserId) return true;
    if (
      effectiveRole === 'dosen' &&
      (STARTER_INSTRUCTOR_IDS as readonly string[]).includes(c.instructorId)
    ) {
      return true;
    }
    return false;
  });

  const activeParticipants = instructorEnrollments
    .filter((e) => e.status === 'in_progress' || e.status === 'completed')
    .slice(0, 8);

  const selectedExtraCourse =
    ownCourses.find((c) => c.id === targetCourseId) || ownCourses[0] || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reachedQuota) return;
    setSubmitting(true);
    const createdId = await onCreateCourse({
      title,
      subtitle,
      description,
      category,
      level,
      maxQuota,
      materialTitle,
      materialSummary,
      materialContent,
      materialFileType,
      materialDeadlineAt: materialDeadlineLocal
        ? new Date(materialDeadlineLocal).toISOString()
        : undefined,
      quizTitle,
      questionPrompt,
      options: [optA, optB, optC, optD],
      correctIndex,
      explanation,
    });
    setSubmitting(false);
    if (createdId) {
      setTitle('');
      setSubtitle('');
      setDescription('');
      setMaxQuota(40);
      setMaterialSummary('');
      setMaterialContent('');
      setMaterialDeadlineLocal('');
      setQuestionPrompt('');
      setOptA('');
      setOptB('');
      setOptC('');
      setOptD('');
      setExplanation('');
    }
  };

  const handleAddExtraModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExtraCourse) return;
    setAddingModule(true);
    const ok = await onAddCourseMaterial(selectedExtraCourse, {
      title: extraMatTitle,
      summary: extraMatSummary,
      contentMarkdown: extraMatContent,
      fileType: extraMatType,
      durationMinutes: extraMatDuration,
      deadlineAt: extraMatDeadlineLocal
        ? new Date(extraMatDeadlineLocal).toISOString()
        : undefined,
    });
    setAddingModule(false);
    if (ok) {
      setExtraMatTitle('');
      setExtraMatSummary('');
      setExtraMatContent('');
      setExtraMatDeadlineLocal('');
    }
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

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {effectiveRole === 'dosen' ? 'Studio Mata Kuliah & Kuota' : 'Studio Instruktur & Kuota'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {effectiveRole === 'dosen'
              ? 'Kelola kapasitas kuota mata kuliah, susun silabus berurutan, unggah modul ajar, dan publikasikan evaluasi kuis daring.'
              : 'Atur kuota peserta kelas, susun modul materi berurutan yang dapat diunduh, dan buat kuis evaluasi daring.'}
          </p>
        </div>
        <div className="text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-3.5 py-2 tabular-nums">
          Kuota {effectiveRole === 'dosen' ? 'Mata Kuliah' : 'Kursus'}:{' '}
          <strong className="text-slate-900">{ownCourses.length}</strong> /{' '}
          {maxCourses >= 999 ? '∞' : maxCourses} (
          {isInstitutional ? 'Akses Institusional' : subscription?.planName || 'Aktif'})
        </div>
      </div>

      {/* Course Seat Quota Management */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-blue-600 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Manajemen Kuota Kelas &amp; Kapasitas Peserta
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pendaftaran kelas berjalan otomatis berbasis kuota tanpa antrean ACC. Ubah batas kursi kapan saja sesuai kapasitas kelas.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono font-semibold text-blue-800 bg-blue-50 border border-blue-200 rounded-lg px-3 py-1.5 tabular-nums whitespace-nowrap">
            {manageableCourses.length} Kelas Dikelola
          </span>
        </div>

        {manageableCourses.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-lg">
            Terbitkan kursus pertama Anda di bawah untuk mulai mengatur kuota peserta.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {manageableCourses.map((course) => {
              const q = courseQuotas[course.id];
              const currentMax = q?.maxQuota ?? course.maxQuota ?? 50;
              const enrolledCount = q?.enrolledCount ?? 0;
              const remainingSeats = Math.max(0, currentMax - enrolledCount);
              const isFull = enrolledCount >= currentMax;
              const fillPct = Math.min(100, Math.round((enrolledCount / Math.max(1, currentMax)) * 100));
              const draftVal = quotaDrafts[course.id] ?? String(currentMax);
              const isOwnCourse = course.instructorId === currentUserId;
              const isBusy = savingQuotaId === course.id;

              return (
                <div
                  key={course.id}
                  className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>{course.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {isOwnCourse
                          ? 'Kelas Anda'
                          : `Katalog Institusi (${course.instructorName})`}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-medium ${
                          isFull ? 'text-red-600' : 'text-emerald-700'
                        }`}
                      >
                        {isFull ? 'Kuota Penuh' : `Sisa ${remainingSeats} kursi`}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{course.title}</p>
                    <div className="flex items-center gap-3 max-w-md">
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isFull ? 'bg-red-500' : 'bg-blue-600'
                          }`}
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono text-slate-700 tabular-nums shrink-0">
                        {enrolledCount} / {currentMax} peserta ({fillPct}%)
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <label className="text-xs text-slate-600" htmlFor={`quota-${course.id}`}>
                      Batas Kuota:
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
                      className="w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 font-mono tabular-nums"
                    />
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleSaveQuota(course)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors disabled:opacity-50 whitespace-nowrap"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {isBusy ? 'Menyimpan...' : 'Simpan Kuota'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeParticipants.length > 0 && (
          <div className="space-y-2 pt-2">
            <p className="text-xs font-semibold text-slate-500">
              Peserta Terdaftar Terbaru
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {activeParticipants.map((enr) => {
                const courseTitle =
                  courses.find((c) => c.id === enr.courseId)?.title || enr.courseId;
                return (
                  <div
                    key={enr.id}
                    className="rounded-lg border border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{enr.userName}</p>
                      <p className="text-slate-500 truncate">{courseTitle}</p>
                    </div>
                    <span className="font-mono font-medium shrink-0 text-emerald-700 tabular-nums">
                      {enr.status === 'completed' ? 'Lulus (100%)' : `Aktif (${enr.progressPercent}%)`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6"
        >
          <div className="flex items-center gap-2 pb-4 border-b border-slate-200">
            <BookPlus className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-semibold text-slate-900">Terbitkan Kursus Baru</h2>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Judul Kursus
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Dasar Ekonomi Mikro & Pasar Digital"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kategori</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="Teknologi">Teknologi</option>
                    <option value="Desain">Desain</option>
                    <option value="Bisnis">Bisnis</option>
                    <option value="Sains">Sains</option>
                    <option value="Bahasa">Bahasa</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tingkat</label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as 'Dasar' | 'Menengah' | 'Mahir')}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="Dasar">Dasar</option>
                    <option value="Menengah">Menengah</option>
                    <option value="Mahir">Mahir</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kuota Kursi</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={5000}
                    value={maxQuota}
                    onChange={(e) => setMaxQuota(Number(e.target.value) || 40)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Subjudul Singkat</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={220}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Ringkasan satu kalimat manfaat kursus bagi siswa"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Deskripsi Lengkap</label>
              <textarea
                required
                minLength={10}
                maxLength={2000}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan cakupan silabus dan kompetensi yang akan dikuasai..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Modul Materi Pertama (Dapat Diunduh Siswa)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Judul Modul</label>
                <input
                  type="text"
                  required
                  value={materialTitle}
                  onChange={(e) => setMaterialTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Format Unduhan</label>
                <select
                  value={materialFileType}
                  onChange={(e) =>
                    setMaterialFileType(
                      e.target.value as 'PDF' | 'Markdown' | 'Worksheet' | 'Slide'
                    )
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="PDF">Dokumen Studi (PDF/HTML)</option>
                  <option value="Markdown">Catatan Markdown</option>
                  <option value="Worksheet">Lembar Kerja CSV</option>
                  <option value="Slide">Ringkasan Slide</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Ringkasan Modul</label>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={materialSummary}
                  onChange={(e) => setMaterialSummary(e.target.value)}
                  placeholder="Inti bahasan modul ini..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Deadline / Tenggat Modul (Opsional)
                </label>
                <input
                  type="datetime-local"
                  value={materialDeadlineLocal}
                  onChange={(e) => setMaterialDeadlineLocal(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Isi Materi Pembelajaran
              </label>
              <textarea
                required
                minLength={10}
                rows={4}
                value={materialContent}
                onChange={(e) => setMaterialContent(e.target.value)}
                placeholder="Tulis penjelasan materi pembelajaran secara lengkap..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">Kuis Evaluasi Kursus</h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Judul Kuis</label>
              <input
                type="text"
                required
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Pertanyaan #1</label>
              <input
                type="text"
                required
                value={questionPrompt}
                onChange={(e) => setQuestionPrompt(e.target.value)}
                placeholder="Tulis pertanyaan pilihan ganda..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={optA}
                onChange={(e) => setOptA(e.target.value)}
                placeholder="Pilihan A"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={optB}
                onChange={(e) => setOptB(e.target.value)}
                placeholder="Pilihan B"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={optC}
                onChange={(e) => setOptC(e.target.value)}
                placeholder="Pilihan C"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={optD}
                onChange={(e) => setOptD(e.target.value)}
                placeholder="Pilihan D"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kunci Jawaban
                </label>
                <select
                  value={correctIndex}
                  onChange={(e) => setCorrectIndex(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value={0}>Pilihan A</option>
                  <option value={1}>Pilihan B</option>
                  <option value={2}>Pilihan C</option>
                  <option value={3}>Pilihan D</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Pembahasan Jawaban
                </label>
                <input
                  type="text"
                  required
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Alasan mengapa pilihan tersebut benar..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || reachedQuota}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {reachedQuota
              ? 'Kuota Kursus Tercapai — Tingkatkan Paket'
              : submitting
                ? 'Menerbitkan...'
                : 'Terbitkan Kursus & Materi'}
          </button>
        </form>

        <div className="lg:col-span-4 space-y-6">
          <aside className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Kursus yang Anda Kelola</h2>
            {ownCourses.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-lg">
                Anda belum menerbitkan kursus sendiri. Gunakan formulir di samping untuk membuat kursus pertama.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {ownCourses.map((c) => (
                  <div key={c.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{c.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5 inline-flex items-center gap-1 tabular-nums">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        {c.category} · {c.materialCount} modul
                      </p>
                    </div>
                    <button
                      onClick={() => onOpenCourse(c.id)}
                      className="text-xs font-medium text-blue-600 hover:underline shrink-0"
                    >
                      Buka
                    </button>
                  </div>
                ))}
              </div>
            )}
          </aside>

          {ownCourses.length > 0 && selectedExtraCourse && (
            <form
              onSubmit={(e) => void handleAddExtraModule(e)}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
                <FilePlus2 className="w-4 h-4 text-blue-600 shrink-0" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Tambah Modul Lanjutan (Berurutan)
                </h2>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Pilih Kursus Target
                </label>
                <select
                  value={selectedExtraCourse.id}
                  onChange={(e) => setTargetCourseId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  {ownCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.materialCount} modul)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Judul Modul #{selectedExtraCourse.materialCount + 1}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={140}
                  value={extraMatTitle}
                  onChange={(e) => setExtraMatTitle(e.target.value)}
                  placeholder={`0${selectedExtraCourse.materialCount + 1}. Materi Lanjutan`}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Format</label>
                  <select
                    value={extraMatType}
                    onChange={(e) => setExtraMatType(e.target.value as MaterialFileType)}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs"
                  >
                    <option value="PDF">PDF</option>
                    <option value="Markdown">Markdown</option>
                    <option value="Worksheet">Worksheet</option>
                    <option value="Slide">Slide</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Durasi (mnt)</label>
                  <input
                    type="number"
                    min={1}
                    max={600}
                    value={extraMatDuration}
                    onChange={(e) => setExtraMatDuration(Number(e.target.value) || 20)}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Ringkasan</label>
                <input
                  type="text"
                  required
                  minLength={5}
                  maxLength={400}
                  value={extraMatSummary}
                  onChange={(e) => setExtraMatSummary(e.target.value)}
                  placeholder="Tujuan belajar modul ini..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Deadline Modul (Opsional)
                </label>
                <input
                  type="datetime-local"
                  value={extraMatDeadlineLocal}
                  onChange={(e) => setExtraMatDeadlineLocal(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Isi Materi</label>
                <textarea
                  required
                  minLength={10}
                  maxLength={15000}
                  rows={3}
                  value={extraMatContent}
                  onChange={(e) => setExtraMatContent(e.target.value)}
                  placeholder="Tulis materi lanjutan..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={addingModule}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                {addingModule
                  ? 'Menambahkan...'
                  : `Tambah Modul #${selectedExtraCourse.materialCount + 1}`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
