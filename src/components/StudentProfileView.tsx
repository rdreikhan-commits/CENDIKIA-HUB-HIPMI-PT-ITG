import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FileCheck2,
  GraduationCap,
  Lock,
  Mail,
  Save,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import {
  Assignment,
  AssignmentSubmission,
  CertificateRecord,
  Course,
  Enrollment,
  ModuleQuiz,
  NormalizedRole,
  QuizAttempt,
  ROLE_LABELS,
  UserPrivateInfo,
  UserProfile,
} from '../types/lms';
import { deriveCertificatePredicate } from '../utils/certificateUtils';
import { CertificatePreviewCard } from './CertificatePreviewCard';

interface StudentProfileViewProps {
  userLoggedIn: boolean;
  profile: UserProfile | null;
  privateInfo: UserPrivateInfo | null;
  effectiveRole: NormalizedRole;
  courses: Course[];
  enrollments: Enrollment[];
  attempts: QuizAttempt[];
  certificates: CertificateRecord[];
  assignmentsByCourse?: Record<string, Assignment[]>;
  submissions?: AssignmentSubmission[];
  moduleQuizzesByCourse?: Record<string, ModuleQuiz[]>;
  initialSelectedCourseId?: string | null;
  onOpenAuth: () => void;
  onSelectCourse: (courseId: string) => void;
  onNavigateCatalog: () => void;
  onUpdateProfile: (displayName: string, department: string) => Promise<void>;
  onVerifyCode: (code: string) => void;
}

export const StudentProfileView: React.FC<StudentProfileViewProps> = ({
  userLoggedIn,
  profile,
  privateInfo,
  effectiveRole,
  courses,
  enrollments,
  attempts,
  certificates,
  assignmentsByCourse = {},
  submissions = [],
  moduleQuizzesByCourse = {},
  initialSelectedCourseId,
  onOpenAuth,
  onSelectCourse,
  onNavigateCatalog,
  onUpdateProfile,
  onVerifyCode,
}) => {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [department, setDepartment] = useState(profile?.department || '');
  const [pushEnabled, setPushEnabled] = useState<boolean>(privateInfo?.pushEnabled ?? true);
  const [reminderLeadMinutes, setReminderLeadMinutes] = useState<number>(
    privateInfo?.reminderLeadMinutes ?? 60
  );
  const [selectedCertId, setSelectedCertId] = useState<string>('');

  useEffect(() => {
    setDisplayName(profile?.displayName || '');
    setDepartment(profile?.department || '');
  }, [profile?.displayName, profile?.department]);

  useEffect(() => {
    setPushEnabled(privateInfo?.pushEnabled ?? true);
    setReminderLeadMinutes(privateInfo?.reminderLeadMinutes ?? 60);
  }, [privateInfo?.pushEnabled, privateInfo?.reminderLeadMinutes]);

  useEffect(() => {
    if (certificates.length === 0) {
      setSelectedCertId('');
      return;
    }
    if (initialSelectedCourseId) {
      const matched = certificates.find((cert) => cert.courseId === initialSelectedCourseId);
      if (matched) {
        setSelectedCertId(matched.id);
        return;
      }
    }
    if (!certificates.some((cert) => cert.id === selectedCertId)) {
      setSelectedCertId(certificates[0].id);
    }
  }, [certificates, initialSelectedCourseId, selectedCertId]);

  const selectedCertificate = useMemo(
    () => certificates.find((cert) => cert.id === selectedCertId) || certificates[0] || null,
    [certificates, selectedCertId]
  );

  const courseMap = useMemo(() => {
    const map = new Map<string, Course>();
    courses.forEach((course) => map.set(course.id, course));
    return map;
  }, [courses]);

  const submissionIdsSet = useMemo(() => {
    const uid = profile?.uid;
    const set = new Set<string>();
    submissions.forEach((sub) => {
      if (!uid || sub.userId === uid) {
        set.add(sub.assignmentId);
      }
    });
    return set;
  }, [submissions, profile?.uid]);

  const totalCompletedMaterials = useMemo(
    () => enrollments.reduce((sum, item) => sum + item.completedMaterialIds.length, 0),
    [enrollments]
  );

  const passedModuleQuizzesCount = useMemo(
    () =>
      enrollments.reduce((sum, enr) => {
        const results = Object.values(enr.moduleQuizResults || {});
        return sum + results.filter((res) => res.passed).length;
      }, 0),
    [enrollments]
  );

  const totalAssignmentsSubmitted = useMemo(() => {
    if (submissionIdsSet.size > 0) return submissionIdsSet.size;
    return certificates.reduce((sum, cert) => sum + (cert.completedAssignments || 0), 0);
  }, [submissionIdsSet.size, certificates]);

  const avgQuizScore = useMemo(() => {
    if (attempts.length === 0) return null;
    const total = attempts.reduce((sum, item) => sum + item.score, 0);
    return Math.round(total / attempts.length);
  }, [attempts]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSaving(true);
    try {
      await onUpdateProfile(displayName.trim(), department.trim());
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  if (!userLoggedIn) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-8 sm:p-10 text-center shadow-2xs">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-emerald-400">
          <Award className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Profil &amp; Portofolio Sertifikat</h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Masuk ke akun LIK Academy (By HIPMI PT ITG) Anda untuk memantau progres modul, hasil
          kuis per modul, tugas praktik, serta mengunduh sertifikat kelulusan resmi berformat PDF.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <UserCheck className="h-4 w-4 text-emerald-400" />
          Masuk / Daftar Akun
        </button>
      </div>
    );
  }

  const initials = (profile?.displayName || 'P')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <div className="space-y-6">
      {/* Hero Identitas Pembelajar LIK Academy */}
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xs">
        <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 px-6 py-7 text-white sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4 sm:gap-5">
              <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-gradient-to-br from-emerald-500 to-teal-600 text-xl font-bold text-white shadow-md">
                {initials || 'LK'}
                <span
                  title="Akun Terverifikasi LIK Academy"
                  className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-slate-900 bg-emerald-400 text-slate-950"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                </span>
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-xl sm:text-2xl font-bold tracking-tight text-white">
                    {profile?.displayName || 'Pembelajar LIK Academy'}
                  </h1>
                  <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                    {ROLE_LABELS[effectiveRole]}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <GraduationCap className="h-3.5 w-3.5 text-emerald-400" />
                    {profile?.department || 'Program Studi / Unit LIK ITG belum diisi'}
                  </span>
                  {privateInfo?.email && (
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      {privateInfo.email}
                    </span>
                  )}
                </div>

                <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-200">
                  <Sparkles className="h-3 w-3 text-emerald-300" />
                  LIK Academy · By HIPMI PT ITG
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setEditing((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
              >
                {editing ? (
                  <>
                    <X className="h-3.5 w-3.5" />
                    Tutup Editor
                  </>
                ) : (
                  <>
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit Profil Akademik
                  </>
                )}
              </button>

              {selectedCertificate && (
                <button
                  type="button"
                  onClick={() => onVerifyCode(selectedCertificate.verificationCode)}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Cek Verifikasi QR
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Bilah Ringkasan Metrik 4 Kolom */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 bg-slate-50/70">
          <div className="p-4 sm:px-6 sm:py-4">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <Award className="h-3.5 w-3.5 text-emerald-600" />
              Sertifikat PDF
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{certificates.length}</span>
              <span className="text-xs font-medium text-emerald-700">Siap Unduh</span>
            </div>
          </div>

          <div className="p-4 sm:px-6 sm:py-4">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <BookOpen className="h-3.5 w-3.5 text-slate-700" />
              Materi Diselesaikan
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{totalCompletedMaterials}</span>
              <span className="text-xs text-slate-500">di {enrollments.length} kelas</span>
            </div>
          </div>

          <div className="p-4 sm:px-6 sm:py-4">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <ClipboardCheck className="h-3.5 w-3.5 text-slate-700" />
              Kuis &amp; Tugas Modul
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{passedModuleQuizzesCount}</span>
              <span className="text-xs text-slate-500">
                Kuis Lulus · {totalAssignmentsSubmitted} Tugas
              </span>
            </div>
          </div>

          <div className="p-4 sm:px-6 sm:py-4">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Rata-rata Ujian Akhir
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">
                {avgQuizScore !== null ? `${avgQuizScore}%` : '—'}
              </span>
              <span className="text-xs text-slate-500">
                {attempts.length > 0 ? `${attempts.length} percobaan` : 'Belum ujian'}
              </span>
            </div>
          </div>
        </div>

        {/* Form Editor Profil Collapsible */}
        {editing && (
          <form
            onSubmit={handleSaveProfile}
            className="border-t border-slate-200 bg-white p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Perbarui Identitas &amp; Nama di Sertifikat
              </h3>
              <span className="text-[11px] text-slate-500">
                Perubahan nama akan tampil pada sertifikat berikutnya
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Lengkap Sesuai Sertifikat
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Program Studi / Unit Inkubasi / Institusi
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Misal: Teknik Informatika ITG / Tenant HIPMI"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pushEnabled}
                  onChange={(e) => setPushEnabled(e.target.checked)}
                  className="rounded border-slate-300 text-slate-900 focus:ring-0"
                />
                Aktifkan pengingat tenggat tugas &amp; jadwal ujian komprehensif
              </label>

              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span>Pengingat sebelum mulai:</span>
                <select
                  value={reminderLeadMinutes}
                  onChange={(e) => setReminderLeadMinutes(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-900 focus:outline-none"
                >
                  <option value={15}>15 menit</option>
                  <option value={30}>30 menit</option>
                  <option value={60}>1 jam</option>
                  <option value={180}>3 jam</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5 text-emerald-400" />
                {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Galeri & Pratinjau Sertifikat Digital PDF */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              <Award className="h-3.5 w-3.5" />
              Portofolio Sertifikat Resmi
            </div>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900">
              Sertifikat Digital &amp; Unduhan PDF
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Setiap sertifikat mencatat ketuntasan materi, tugas modul, kelulusan kuis per modul,
              serta nilai Ujian Komprehensif Akhir lengkap dengan QR verifikasi.
            </p>
          </div>
          {certificates.length > 0 && (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              {certificates.length} Sertifikat Terbit
            </span>
          )}
        </div>

        {certificates.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-6 sm:p-8">
            <div className="max-w-2xl mx-auto text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-emerald-400">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Belum Ada Sertifikat yang Diterbitkan
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Sertifikat PDF resmi LIK Academy diterbitkan otomatis setelah Anda menyelesaikan
                4 tahapan kelulusan pada sebuah kelas:
              </p>

              <div className="mt-5 grid sm:grid-cols-4 gap-2.5 text-left">
                {[
                  { step: '1. Sub-Modul', desc: 'Tandai selesai seluruh bagian materi.' },
                  { step: '2. Tugas Modul', desc: 'Kirim tugas praktik di setiap modul.' },
                  { step: '3. Kuis Modul', desc: 'Lulus evaluasi singkat tiap akhir modul.' },
                  { step: '4. Ujian Akhir', desc: 'Lulus Ujian Komprehensif semua modul.' },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="rounded-xl border border-slate-200 bg-white p-3"
                  >
                    <div className="text-xs font-bold text-slate-900">{item.step}</div>
                    <div className="mt-1 text-[11px] text-slate-500 leading-snug">{item.desc}</div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={onNavigateCatalog}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <BookOpen className="h-4 w-4 text-emerald-400" />
                Jelajahi Katalog Kelas
              </button>
            </div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Daftar Pemilih Sertifikat */}
            <div className="lg:col-span-4 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1">
                Pilih Sertifikat ({certificates.length})
              </div>
              {certificates.map((cert) => {
                const isSelected = selectedCertificate?.id === cert.id;
                const predicate = deriveCertificatePredicate(cert);
                return (
                  <div
                    key={cert.id}
                    className={`rounded-2xl border p-4 transition-all ${
                      isSelected
                        ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                        : 'border-slate-200 bg-slate-50/70 text-slate-900 hover:bg-white hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedCertId(cert.id)}
                      className="w-full text-left cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                            isSelected
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          <Sparkles className="h-2.5 w-2.5" />
                          {predicate}
                        </span>
                        {cert.bestQuizScore > 0 && (
                          <span
                            className={`font-mono text-xs font-bold ${
                              isSelected ? 'text-emerald-300' : 'text-slate-700'
                            }`}
                          >
                            {cert.bestQuizScore}%
                          </span>
                        )}
                      </div>

                      <div className="mt-2 font-bold text-sm leading-snug line-clamp-2">
                        {cert.courseTitle}
                      </div>

                      <div
                        className={`mt-1.5 font-mono text-[11px] ${
                          isSelected ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {cert.certificateNumber}
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                        <span
                          className={`rounded-md px-2 py-0.5 ${
                            isSelected
                              ? 'bg-white/10 text-slate-200'
                              : 'bg-white border border-slate-200 text-slate-600'
                          }`}
                        >
                          Materi {cert.completedMaterials}/{cert.totalMaterials}
                        </span>
                        {(cert.totalModuleQuizzes ?? 0) > 0 && (
                          <span
                            className={`rounded-md px-2 py-0.5 ${
                              isSelected
                                ? 'bg-white/10 text-slate-200'
                                : 'bg-white border border-slate-200 text-slate-600'
                            }`}
                          >
                            Kuis Modul {cert.passedModuleQuizzes}/{cert.totalModuleQuizzes}
                          </span>
                        )}
                        {(cert.totalAssignments ?? 0) > 0 && (
                          <span
                            className={`rounded-md px-2 py-0.5 ${
                              isSelected
                                ? 'bg-white/10 text-slate-200'
                                : 'bg-white border border-slate-200 text-slate-600'
                            }`}
                          >
                            Tugas {cert.completedAssignments}/{cert.totalAssignments}
                          </span>
                        )}
                      </div>
                    </button>

                    <div
                      className={`mt-3 pt-2.5 border-t flex items-center justify-between text-[11px] ${
                        isSelected ? 'border-white/10' : 'border-slate-200/80'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onVerifyCode(cert.verificationCode)}
                        className={`font-semibold cursor-pointer hover:underline ${
                          isSelected ? 'text-emerald-300' : 'text-emerald-700'
                        }`}
                      >
                        Verifikasi QR
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectCourse(cert.courseId)}
                        className={`font-medium cursor-pointer hover:underline ${
                          isSelected ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        Buka Kelas →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pratinjau Lembar Sertifikat + Tombol Unduh PDF */}
            <div className="lg:col-span-8">
              {selectedCertificate && <CertificatePreviewCard certificate={selectedCertificate} />}
            </div>
          </div>
        )}
      </section>

      {/* Ringkasan Progres Belajar, Tugas & Kuis per Kelas */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Progres Kelas, Tugas &amp; Kuis Modul
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pantau capaian setiap kelas Anda menuju penerbitan sertifikat PDF.
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateCatalog}
            className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Tambah Kelas Baru
          </button>
        </div>

        {enrollments.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-500">
            Anda belum mengikuti kelas apa pun. Buka katalog kursus LIK Academy untuk mulai belajar.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {enrollments.map((enrollment) => {
              const course = courseMap.get(enrollment.courseId);
              const hasCert = certificates.some((cert) => cert.courseId === enrollment.courseId);
              const courseAssignments = assignmentsByCourse[enrollment.courseId] || [];
              const doneAssignments = courseAssignments.filter((asg) =>
                submissionIdsSet.has(asg.id)
              ).length;
              const courseModuleQuizzes = moduleQuizzesByCourse[enrollment.courseId] || [];
              const passedModQuizzes = courseModuleQuizzes.filter(
                (mq) => enrollment.moduleQuizResults?.[mq.id]?.passed
              ).length;

              return (
                <div
                  key={enrollment.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 hover:bg-white hover:border-slate-300 transition-all space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-900 truncate">
                        {course?.title || enrollment.courseId}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {course?.category || 'Program LIK Academy'} · {course?.level || 'Dasar'}
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        hasCert
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : enrollment.status === 'pending_approval'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {hasCert
                        ? 'Sertifikat Terbit'
                        : enrollment.status === 'pending_approval'
                          ? 'Menunggu ACC'
                          : 'Sedang Berjalan'}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-600 font-medium">Ketuntasan Materi</span>
                      <span className="font-bold text-slate-900">{enrollment.progressPercent}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all ${
                          hasCert ? 'bg-emerald-600' : 'bg-slate-900'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, enrollment.progressPercent))}%` }}
                      />
                    </div>
                  </div>

                  {/* Detail Status Evaluasi */}
                  <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-600">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2 py-0.5">
                      <BookOpen className="h-3 w-3 text-slate-500" />
                      {enrollment.completedMaterialIds.length} bagian
                    </span>

                    {courseAssignments.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2 py-0.5">
                        <FileCheck2 className="h-3 w-3 text-slate-500" />
                        Tugas {doneAssignments}/{courseAssignments.length}
                      </span>
                    )}

                    {courseModuleQuizzes.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2 py-0.5">
                        <ClipboardCheck className="h-3 w-3 text-slate-500" />
                        Kuis Modul {passedModQuizzes}/{courseModuleQuizzes.length}
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2 py-0.5 font-semibold text-slate-700">
                      Ujian Akhir: {enrollment.bestQuizScore > 0 ? `${enrollment.bestQuizScore}%` : '—'}
                    </span>
                  </div>

                  <div className="flex items-center justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => onSelectCourse(enrollment.courseId)}
                      className="text-xs font-semibold text-slate-900 hover:text-emerald-700 transition-colors cursor-pointer"
                    >
                      {hasCert ? 'Lihat Kelas & Materi →' : 'Lanjutkan Belajar →'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
