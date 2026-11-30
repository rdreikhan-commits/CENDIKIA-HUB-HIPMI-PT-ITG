import React, { useMemo, useState } from 'react';
import { BarChart3, Download, GraduationCap, Target, Users } from 'lucide-react';
import { Course, Enrollment, NormalizedRole, Quiz, QuizAttempt } from '../types/lms';
import { exportAnalyticsCsv } from '../utils/downloadMaterial';

interface AnalyticsViewProps {
  courses: Course[];
  enrollments: Enrollment[];
  attempts: QuizAttempt[];
  quizzesByCourse: Record<string, Quiz>;
  effectiveRole?: NormalizedRole;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  courses,
  enrollments,
  attempts,
  quizzesByCourse,
  effectiveRole = 'instruktur',
}) => {
  const [selectedCourseId, setSelectedCourseId] = useState<string>('all');

  const filteredEnrollments = useMemo(
    () =>
      selectedCourseId === 'all'
        ? enrollments
        : enrollments.filter((e) => e.courseId === selectedCourseId),
    [enrollments, selectedCourseId]
  );

  const filteredAttempts = useMemo(
    () =>
      selectedCourseId === 'all'
        ? attempts
        : attempts.filter((a) => a.courseId === selectedCourseId),
    [attempts, selectedCourseId]
  );

  const totalEnrolled = filteredEnrollments.length;
  const downloadedAny = filteredEnrollments.filter(
    (e) => e.downloadedMaterialIds.length > 0
  ).length;
  const attemptedQuizCount = new Set(filteredAttempts.map((a) => `${a.userId}_${a.courseId}`)).size;
  const passedCount = filteredEnrollments.filter((e) => e.status === 'completed').length;

  const avgScore =
    filteredAttempts.length > 0
      ? Math.round(
          filteredAttempts.reduce((sum, a) => sum + a.score, 0) / filteredAttempts.length
        )
      : 0;
  const passRate =
    filteredAttempts.length > 0
      ? Math.round(
          (filteredAttempts.filter((a) => a.passed).length / filteredAttempts.length) * 100
        )
      : 0;

  // Score distribution buckets
  const scoreBuckets = useMemo(() => {
    const buckets = [
      { label: '0–49', count: 0 },
      { label: '50–69', count: 0 },
      { label: '70–84', count: 0 },
      { label: '85–100', count: 0 },
    ];
    filteredAttempts.forEach((a) => {
      if (a.score < 50) buckets[0].count += 1;
      else if (a.score < 70) buckets[1].count += 1;
      else if (a.score < 85) buckets[2].count += 1;
      else buckets[3].count += 1;
    });
    return buckets;
  }, [filteredAttempts]);

  const maxBucket = Math.max(1, ...scoreBuckets.map((b) => b.count));

  // Per-question error analysis
  const questionDifficultyRows = useMemo(() => {
    const rows: Array<{
      courseTitle: string;
      questionPrompt: string;
      totalAttempts: number;
      wrongCount: number;
      errorRate: number;
    }> = [];

    const targetCourses =
      selectedCourseId === 'all'
        ? courses
        : courses.filter((c) => c.id === selectedCourseId);

    targetCourses.forEach((course) => {
      const quiz = quizzesByCourse[course.id];
      if (!quiz) return;
      const courseAtts = filteredAttempts.filter((a) => a.courseId === course.id);
      quiz.questions.forEach((q, idx) => {
        const wrongCount = courseAtts.filter((a) =>
          a.wrongQuestionIndices.includes(idx)
        ).length;
        const total = courseAtts.length;
        rows.push({
          courseTitle: course.title,
          questionPrompt: q.prompt,
          totalAttempts: total,
          wrongCount,
          errorRate: total > 0 ? Math.round((wrongCount / total) * 100) : 0,
        });
      });
    });

    return rows.sort((a, b) => b.errorRate - a.errorRate);
  }, [courses, selectedCourseId, quizzesByCourse, filteredAttempts]);

  const handleExport = () => {
    const csvRows = filteredEnrollments.map((e) => {
      const course = courses.find((c) => c.id === e.courseId);
      return {
        courseTitle: course?.title || e.courseId,
        studentName: e.userName,
        progressPercent: e.progressPercent,
        bestQuizScore: e.bestQuizScore,
        status: e.status,
      };
    });
    exportAnalyticsCsv(csvRows);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {effectiveRole === 'dosen'
              ? 'Analitik Kelas & Evaluasi Mahasiswa'
              : 'Analitik Performa & Evaluasi Materi'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {effectiveRole === 'dosen'
              ? 'Pantau progres mahasiswa per mata kuliah, sebaran nilai evaluasi, dan tingkat kesulitan soal ujian.'
              : 'Analisis corong belajar, distribusi nilai kuis, dan tingkat kesulitan tiap butir pertanyaan untuk menyempurnakan materi ajar.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
          >
            <option value="all">Semua Kursus</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>

          <button
            onClick={handleExport}
            disabled={filteredEnrollments.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            Ekspor Laporan CSV
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Total Peserta Terpantau</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{totalEnrolled}</p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">{passedCount} menyelesaikan kursus</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Unduh Materi</span>
            <Download className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {totalEnrolled > 0 ? Math.round((downloadedAny / totalEnrolled) * 100) : 0}%
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">{downloadedAny} peserta aktif mengunduh</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Rata-Rata Skor Kuis</span>
            <BarChart3 className="w-4 h-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{avgScore}</p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">Dari {filteredAttempts.length} percobaan</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Tingkat Kelulusan Kuis</span>
            <Target className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{passRate}%</p>
          <p className="mt-1 text-xs text-slate-500">Memenuhi ambang batas lulus</p>
        </div>
      </div>

      {/* Funnel + Histogram */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Corong Pembelajaran Siswa</h2>
          <div className="space-y-3 pt-2">
            {[
              { label: '1. Terdaftar di Kursus', val: totalEnrolled },
              { label: '2. Mengunduh Materi Ajar', val: downloadedAny },
              { label: '3. Mengerjakan Kuis Daring', val: attemptedQuizCount },
              { label: '4. Lulus & Selesai Penuh', val: passedCount },
            ].map((step) => {
              const pct = totalEnrolled > 0 ? Math.round((step.val / totalEnrolled) * 100) : 0;
              return (
                <div key={step.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-700 font-medium">{step.label}</span>
                    <span className="font-mono text-slate-900 tabular-nums">
                      {step.val} siswa ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Distribusi Skor Kuis</h2>
          <div className="flex items-end gap-4 h-40 pt-4 px-2 border-b border-slate-200">
            {scoreBuckets.map((b) => (
              <div key={b.label} className="flex-1 flex flex-col items-center justify-end h-full gap-1.5">
                <span className="text-xs font-mono text-slate-700 tabular-nums">{b.count}</span>
                <div
                  className="w-full max-w-[56px] bg-blue-600 rounded-t-md transition-all"
                  style={{ height: `${Math.max(8, (b.count / maxBucket) * 80)}%` }}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-between px-2 text-xs font-mono text-slate-500">
            {scoreBuckets.map((b) => (
              <span key={b.label} className="flex-1 text-center">
                {b.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Per-Question Difficulty Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900">
            Evaluasi Kesulitan Butir Soal Kuis
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pertanyaan dengan tingkat kesalahan tertinggi membantu mengidentifikasi bagian materi yang perlu diperjelas.
          </p>
        </div>

        {questionDifficultyRows.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">Belum ada data soal untuk kursus ini.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">Kursus</th>
                  <th className="py-2.5 pr-4 font-medium">Pertanyaan</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Percobaan</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Salah</th>
                  <th className="py-2.5 font-medium text-right">Rasio Salah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {questionDifficultyRows.slice(0, 8).map((row, i) => (
                  <tr key={i} className="hover:bg-slate-50/60">
                    <td className="py-3 pr-4 text-slate-500 max-w-[180px] truncate">
                      {row.courseTitle}
                    </td>
                    <td className="py-3 pr-4 text-slate-900 font-medium max-w-md">
                      {row.questionPrompt}
                    </td>
                    <td className="py-3 pr-4 font-mono text-right text-slate-700 tabular-nums">
                      {row.totalAttempts}
                    </td>
                    <td className="py-3 pr-4 font-mono text-right text-slate-700 tabular-nums">
                      {row.wrongCount}
                    </td>
                    <td
                      className={`py-3 font-mono text-right font-semibold tabular-nums ${
                        row.errorRate >= 50
                          ? 'text-red-600'
                          : row.errorRate >= 25
                            ? 'text-amber-600'
                            : 'text-emerald-700'
                      }`}
                    >
                      {row.errorRate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Cohort Student Progress Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <GraduationCap className="w-4 h-4 text-slate-500" />
          <h2 className="text-base font-semibold text-slate-900">Daftar Progres Siswa</h2>
        </div>

        {filteredEnrollments.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            Belum ada siswa yang tercatat pada filter ini. Bergabunglah pada kursus atau kerjakan kuis untuk melihat data kohort langsung.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">Nama Siswa</th>
                  <th className="py-2.5 pr-4 font-medium">Kursus</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Progres</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Skor Kuis</th>
                  <th className="py-2.5 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEnrollments.map((enr) => {
                  const course = courses.find((c) => c.id === enr.courseId);
                  return (
                    <tr key={enr.id} className="hover:bg-slate-50/60">
                      <td className="py-3 pr-4 font-medium text-slate-900">{enr.userName}</td>
                      <td className="py-3 pr-4 text-slate-600">{course?.title || enr.courseId}</td>
                      <td className="py-3 pr-4 font-mono text-right text-slate-900 tabular-nums">
                        {enr.progressPercent}%
                      </td>
                      <td className="py-3 pr-4 font-mono text-right text-slate-900 tabular-nums">
                        {enr.bestQuizScore}
                      </td>
                      <td
                        className={`py-3 text-right font-medium ${
                          enr.status === 'completed' ? 'text-emerald-700' : 'text-blue-700'
                        }`}
                      >
                        {enr.status === 'completed' ? 'Selesai' : 'Aktif Belajar'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
