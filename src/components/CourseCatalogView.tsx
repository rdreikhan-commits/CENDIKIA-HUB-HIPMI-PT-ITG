import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Search,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react';
import { Course, CourseQuota, Enrollment } from '../types/lms';
import { CourseThumbnail } from './CourseThumbnail';

interface CourseCatalogViewProps {
  courses: Course[];
  enrollments: Enrollment[];
  courseQuotas: Record<string, CourseQuota>;
  onSelectCourse: (courseId: string) => void;
  onEnroll?: (course: Course) => Promise<void>;
}

export const CourseCatalogView: React.FC<CourseCatalogViewProps> = ({
  courses,
  enrollments,
  courseQuotas,
  onSelectCourse,
  onEnroll,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [selectedLevel, setSelectedLevel] = useState<string>('Semua');

  const categories = useMemo(() => {
    const set = new Set<string>(['Semua']);
    courses.forEach((c) => set.add(c.category));
    return Array.from(set);
  }, [courses]);

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const matchesCategory =
        selectedCategory === 'Semua' || course.category === selectedCategory;
      const matchesLevel = selectedLevel === 'Semua' || course.level === selectedLevel;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        course.title.toLowerCase().includes(q) ||
        course.subtitle.toLowerCase().includes(q) ||
        course.instructorName.toLowerCase().includes(q);
      return matchesCategory && matchesLevel && matchesQuery;
    });
  }, [courses, selectedCategory, selectedLevel, searchQuery]);

  const hasActiveFilter =
    searchQuery.trim() !== '' || selectedCategory !== 'Semua' || selectedLevel !== 'Semua';

  return (
    <div className="space-y-6">
      {/* Ruangguru-Style Teal Gradient Catalog Search Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#064E63] via-[#0B8391] to-[#14B8A6] p-6 sm:p-8 text-white shadow-lg">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-white/10 blur-xl"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE066] text-[#064E63] px-3 py-1 text-[11px] font-extrabold">
              <Sparkles className="w-3.5 h-3.5" />
              Katalog Kelas LIK Academy · By HIPMI PT ITG
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Mau Belajar Kompetensi Apa Hari Ini?
            </h1>
            <p className="text-xs sm:text-sm text-cyan-50/95">
              Pilih program modul berjenjang lengkap dengan tugas praktik, kuis evaluasi per bab, ujian akhir, dan sertifikat PDF ber-QR.
            </p>
          </div>

          <div className="relative w-full lg:w-96 shrink-0">
            <Search className="w-4 h-4 text-[#0B8391] absolute left-4 top-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kelas, materi, atau mentor..."
              aria-label="Cari kursus"
              className="w-full rounded-full border-2 border-white/30 bg-white pl-11 pr-10 py-3 text-sm font-medium text-slate-900 placeholder:text-slate-400 shadow-md focus:border-[#FFE066] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-3.5 top-3 p-0.5 text-slate-400 hover:text-slate-700 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Filter Pills Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-teal-100 rounded-2xl p-3 sm:p-4 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-full transition-all whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-[#0B8391] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-cyan-50 hover:text-[#084C61]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-full">
            {['Semua', 'Dasar', 'Menengah', 'Mahir'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setSelectedLevel(lvl)}
                className={`px-3 py-1 text-xs font-bold rounded-full transition-colors whitespace-nowrap shrink-0 ${
                  selectedLevel === lvl
                    ? 'bg-white text-[#084C61] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <span className="text-xs font-semibold text-slate-500 tabular-nums whitespace-nowrap">
            {filteredCourses.length} dari {courses.length} kelas
          </span>
        </div>
      </div>

      {filteredCourses.length === 0 ? (
        <div className="bg-white border border-teal-100 rounded-3xl p-12 text-center shadow-2xs">
          <BookOpen className="w-9 h-9 text-[#0FA3B1] mx-auto mb-3" />
          <h3 className="text-base font-extrabold text-slate-900">Kelas tidak ditemukan</h3>
          <p className="text-sm text-slate-500 mt-1">
            Ubah kata kunci pencarian atau reset filter kategori untuk melihat semua program.
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('Semua');
                setSelectedLevel('Semua');
              }}
              className="mt-4 rounded-full bg-[#0B8391] px-5 py-2 text-xs font-bold text-white hover:brightness-105 transition-all"
            >
              Reset Filter
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map((course, idx) => {
            const enrollment = enrollments.find((e) => e.courseId === course.id);
            const isEnrolled =
              enrollment?.status === 'in_progress' || enrollment?.status === 'completed';
            const quota = courseQuotas[course.id];
            const maxQuota = quota?.maxQuota ?? course.maxQuota ?? 50;
            const enrolledCount = quota?.enrolledCount ?? 0;
            const remainingSeats = Math.max(0, maxQuota - enrolledCount);
            const isFull = enrolledCount >= maxQuota;

            return (
              <article
                key={course.id}
                onClick={() => onSelectCourse(course.id)}
                className="group bg-white border border-teal-100 rounded-3xl overflow-hidden flex flex-col shadow-xs hover:shadow-xl hover:-translate-y-1 hover:border-[#0FA3B1] transition-all cursor-pointer"
              >
                <div className="aspect-[16/10] bg-slate-100 relative overflow-hidden">
                  <CourseThumbnail
                    src={course.thumbnailUrl}
                    alt={course.title}
                    category={course.category}
                    className="group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute top-3 left-3 rounded-full bg-white/95 backdrop-blur-xs px-3 py-1 text-[11px] font-extrabold text-[#084C61] shadow-xs">
                    {course.category}
                  </span>
                  <span
                    className={`absolute top-3 right-3 rounded-full px-3 py-1 text-[11px] font-extrabold shadow-xs ${
                      isEnrolled
                        ? 'bg-emerald-500 text-white'
                        : idx === 0
                          ? 'bg-[#FFE066] text-[#064E63]'
                          : 'bg-[#084C61]/85 text-white'
                    }`}
                  >
                    {isEnrolled
                      ? enrollment?.status === 'completed'
                        ? '✓ Tuntas'
                        : '✓ Terdaftar'
                      : idx === 0
                        ? '★ Populer'
                        : `${course.materialCount} Bagian`}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs mb-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-cyan-50 text-[#0B7285] px-2.5 py-0.5 font-bold">
                        {course.level} · {course.materialCount} bagian
                      </span>
                      <span className="inline-flex items-center gap-1 text-amber-500 font-bold tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        4.9
                      </span>
                    </div>

                    <h2 className="text-base font-extrabold text-slate-900 group-hover:text-[#0B8391] transition-colors leading-snug">
                      {course.title}
                    </h2>
                    <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                      {course.subtitle}
                    </p>
                  </div>

                  <div className="space-y-3">
                    {isEnrolled ? (
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              enrollment?.status === 'completed'
                                ? 'bg-emerald-500'
                                : 'bg-gradient-to-r from-[#0FA3B1] to-[#14B8A6]'
                            }`}
                            style={{ width: `${enrollment?.progressPercent || 0}%` }}
                          />
                        </div>
                        <span className="text-xs font-mono font-bold text-[#084C61] tabular-nums">
                          {enrollment?.progressPercent || 0}%
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                        <span className="inline-flex items-center gap-1.5 text-slate-600">
                          <Users className="w-3.5 h-3.5 text-[#0FA3B1] shrink-0" />
                          <span>
                            Kuota:{' '}
                            <strong className="font-mono text-slate-900">
                              {enrolledCount}/{maxQuota}
                            </strong>
                          </span>
                        </span>
                        <span
                          className={`font-bold ${
                            isFull
                              ? 'text-red-600'
                              : remainingSeats <= 5
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          {isFull ? 'Kuota Penuh' : `Sisa ${remainingSeats} kursi`}
                        </span>
                      </div>
                    )}

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-600 truncate">
                          {course.instructorName}
                        </p>
                        {isEnrolled && enrollment ? (
                          <p className="text-[11px] font-bold inline-flex items-center gap-1 mt-0.5 tabular-nums text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {enrollment.status === 'completed'
                                ? '100% Selesai'
                                : `Progres ${enrollment.progressPercent}%`}
                            </span>
                          </p>
                        ) : (
                          <p className="text-[11px] text-slate-500 mt-0.5 inline-flex items-center gap-1">
                            <Award className="w-3 h-3 text-amber-500" />
                            <span>Sertifikat PDF + QR</span>
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={async (e) => {
                          e.stopPropagation();
                          if (!isEnrolled && !isFull && onEnroll) {
                            try {
                              await onEnroll(course);
                            } catch {
                              // error handled inside onEnroll
                            }
                          }
                          onSelectCourse(course.id);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition-all whitespace-nowrap shrink-0 ${
                          !isEnrolled && isFull
                            ? 'bg-slate-100 text-slate-500'
                            : isEnrolled
                              ? 'bg-gradient-to-r from-[#0FA3B1] to-[#0B7285] text-white hover:brightness-105 shadow-xs'
                              : 'bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] text-white hover:brightness-105 shadow-xs'
                        }`}
                      >
                        <span>
                          {isEnrolled
                            ? 'Lanjut Belajar'
                            : isFull
                              ? 'Penuh'
                              : 'Daftar Gratis'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
