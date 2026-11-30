import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  LogIn,
  Save,
  User,
} from 'lucide-react';
import {
  CertificateRecord,
  Course,
  Enrollment,
  NormalizedRole,
  QuizAttempt,
  ROLE_LABELS,
  UserPrivateInfo,
  UserProfile,
} from '../types/lms';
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
  initialSelectedCourseId?: string | null;
  onOpenAuth: () => void;
  onSelectCourse: (courseId: string) => void;
  onNavigateCatalog: () => void;
  onUpdateProfile: (displayName: string, department: string) => Promise<void>;
  onVerifyCode?: (code: string) => void;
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
  initialSelectedCourseId,
  onOpenAuth,
  onSelectCourse,
  onNavigateCatalog,
  onUpdateProfile,
  onVerifyCode,
}) => {
  const [selectedCertId, setSelectedCertId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [department, setDepartment] = useState(profile?.department || '');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName || '');
    setDepartment(profile?.department || '');
  }, [profile?.displayName, profile?.department]);

  useEffect(() => {
    if (initialSelectedCourseId) {
      const match = certificates.find((c) => c.courseId === initialSelectedCourseId);
      if (match) {
        setSelectedCertId(match.id);
        return;
      }
    }
    if (!selectedCertId && certificates.length > 0) {
      setSelectedCertId(certificates[0].id);
    }
  }, [certificates, initialSelectedCourseId, selectedCertId]);

  if (!userLoggedIn) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
        <User className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <h1 className="text-xl font-bold text-slate-900">
          Masuk untuk Melihat Profil & Sertifikat Digital
        </h1>
        <p className="text-sm text-slate-600 mt-2 mb-5">
          Setiap siswa yang menyelesaikan 100% materi kursus akan memperoleh sertifikat digital resmi yang tersimpan dan dapat dipratinjau di halaman profil.
        </p>
        <button
          onClick={onOpenAuth}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          <LogIn className="w-4 h-4" />
          Masuk ke Akun
        </button>
      </div>
    );
  }

  const activeCertificate =
    certificates.find((c) => c.id === selectedCertId) || certificates[0] || null;

  const avgQuizScore =
    attempts.length > 0
      ? Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length)
      : 0;
  const totalCompletedMaterials = enrollments.reduce(
    (sum, e) => sum + e.completedMaterialIds.length,
    0
  );

  // Approved courses still in progress toward 100% material certificate
  const inProgressEnrollments = enrollments.filter(
    (e) =>
      (e.status === 'in_progress' || e.status === 'completed') &&
      !certificates.some((c) => c.courseId === e.courseId)
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSavingProfile(true);
    await onUpdateProfile(displayName, department);
    setSavingProfile(false);
  };

  const initials = (profile?.displayName || 'P')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join('');

  return (
    <div className="space-y-8">
      {/* Top Profile Identity & Edit Section */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start print:hidden">
        <div className="lg:col-span-5 flex items-start gap-4">
          <div className="w-14 h-14 rounded-xl bg-blue-600 text-white font-bold text-lg flex items-center justify-center shrink-0">
            {initials || 'CH'}
          </div>
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium text-blue-600">
              {ROLE_LABELS[effectiveRole]}
              {profile?.department ? ` · ${profile.department}` : ''}
            </p>
            <h1 className="text-xl font-bold text-slate-900 truncate">
              {profile?.displayName || 'Pembelajar CendekiaHub'}
            </h1>
            <p className="text-xs text-slate-500 truncate">
              {privateInfo?.email || 'Akun terhubung'}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-slate-600 tabular-nums">
              <span>
                <strong className="text-slate-900">{certificates.length}</strong> sertifikat
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="text-slate-900">{totalCompletedMaterials}</strong> modul selesai
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Rata-rata kuis{' '}
                <strong className="text-slate-900">
                  {attempts.length > 0 ? avgQuizScore : '—'}
                </strong>
              </span>
            </div>
          </div>
        </div>

        <form
          onSubmit={(e) => void handleSaveProfile(e)}
          className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-slate-200 lg:pl-6"
        >
          <div className="sm:col-span-5">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama pada Sertifikat
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Nama lengkap"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Sekolah / Prodi / Unit
            </label>
            <input
              type="text"
              maxLength={100}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="Opsional"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={savingProfile}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              {savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
            </button>
          </div>
        </form>
      </section>

      {/* Certificates Workspace: Left List + Right Live Certificate Preview */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Pratinjau Sertifikat Digital
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Sertifikat diterbitkan otomatis begitu Anda menyelesaikan 100% modul materi pada suatu kursus.
            </p>
          </div>
          <button
            onClick={onNavigateCatalog}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:underline whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Jelajahi Kursus Lainnya
          </button>
        </div>

        {certificates.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
            <Award className="w-10 h-10 text-slate-400 mx-auto" />
            <div className="max-w-md mx-auto">
              <h3 className="text-base font-semibold text-slate-900">
                Belum Ada Sertifikat Digital yang Terbit
              </h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Selesaikan seluruh modul materi (100%) di kursus mana pun untuk memicu penerbitan sertifikat digital resmi secara otomatis di profil Anda.
              </p>
            </div>
            <button
              onClick={onNavigateCatalog}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              <GraduationCap className="w-4 h-4" />
              Mulai Belajar di Katalog
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Certificate Selector List */}
            <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden print:hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
                <p className="text-xs font-semibold text-slate-700 tabular-nums">
                  Sertifikat Terbit ({certificates.length})
                </p>
              </div>
              {certificates.map((cert) => {
                const isSelected = activeCertificate?.id === cert.id;
                return (
                  <button
                    key={cert.id}
                    onClick={() => setSelectedCertId(cert.id)}
                    className={`w-full text-left p-4 transition-colors space-y-1.5 ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="font-mono text-slate-600 truncate">
                        {cert.certificateNumber}
                      </span>
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-medium shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        100% Materi
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 leading-snug">
                      {cert.courseTitle}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {cert.instructorName} ·{' '}
                      {new Date(cert.issuedAtIso).toLocaleDateString('id-ID', {
                        dateStyle: 'medium',
                      })}
                    </p>
                  </button>
                );
              })}
            </aside>

            {/* Right Live Certificate Preview */}
            <div className="lg:col-span-8">
              {activeCertificate && (
                <CertificatePreviewCard
                  certificate={activeCertificate}
                  onVerifyCode={onVerifyCode}
                />
              )}
            </div>
          </div>
        )}
      </section>

      {/* Progress Tracker for Courses Approaching 100% Material Completion */}
      {inProgressEnrollments.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 print:hidden">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Kursus Menuju Penerbitan Sertifikat
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Selesaikan sisa modul materi di bawah ini hingga 100% untuk menerbitkan sertifikat secara otomatis.
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {inProgressEnrollments.map((enr) => {
              const course = courses.find((c) => c.id === enr.courseId);
              if (!course) return null;
              const total = Math.max(1, course.materialCount || 1);
              const done = enr.completedMaterialIds.length;
              const pct = Math.min(100, Math.round((done / total) * 100));
              return (
                <div
                  key={enr.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {course.title}
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono text-slate-700 tabular-nums shrink-0">
                        {done}/{total} modul ({pct}%)
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => onSelectCourse(course.id)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    Lanjutkan Materi
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
