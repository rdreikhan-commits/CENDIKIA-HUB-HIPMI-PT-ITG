import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Search, Users, X } from 'lucide-react';
import { Course, CourseQuota, Enrollment } from '../types/lms';
import { CourseThumbnail } from './CourseThumbnail';

interface CourseCatalogViewProps {
  courses: Course[];
  enrollments: Enrollment[];
  courseQuotas: Record<string, CourseQuota>;
  onSelectCourse: (courseId: string) => void;
}

export const CourseCatalogView: React.FC<CourseCatalogViewProps> = ({
  courses,
  enrollments,
  courseQuotas,
  onSelectCourse,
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
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Katalog Kursus Universal</h1>
          <p className="text-sm text-slate-600 mt-1">
            Pelajari beragam topik lintas disiplin lengkap dengan modul unduhan dan kuis interaktif.
          </p>
        </div>
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul, topik, atau pengajar..."
            aria-label="Cari kursus"
            className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-2 p-0.5 text-slate-400 hover:text-slate-700 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {['Semua', 'Dasar', 'Menengah', 'Mahir'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setSelectedLevel(lvl)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedLevel === lvl
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
            Menampilkan {filteredCourses.length} dari {courses.length} kursus
          </span>
        </div>
      </div>

      {filteredCourses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <BookOpen className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900">Kursus tidak ditemukan</h3>
          <p className="text-sm text-slate-500 mt-1">
            Ubah kata kunci pencarian atau reset filter kategori untuk melihat kursus tersedia.
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('Semua');
                setSelectedLevel('Semua');
              }}
              className="mt-4 rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Reset Filter
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map((course) => {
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
                className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-blue-300 hover:shadow-xs transition-all cursor-pointer"
              >
                <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                  <CourseThumbnail
                    src={course.thumbnailUrl}
                    alt={course.title}
                    category={course.category}
                    className="group-hover:scale-[1.02] transition-transform duration-200"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                      <span>{course.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.level}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{course.materialCount} modul</span>
                    </div>
                    <h2 className="text-base font-semibold text-slate-900 group-hover:text-blue-700 transition-colors leading-snug">
                      {course.title}
                    </h2>
                    <p className="text-sm text-slate-600 mt-2 line-clamp-2">
                      {course.subtitle}
                    </p>
                  </div>

                  <div className="space-y-3">
                    {isEnrolled ? (
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              enrollment?.status === 'completed'
                                ? 'bg-emerald-600'
                                : 'bg-blue-600'
                            }`}
                            style={{ width: `${enrollment?.progressPercent || 0}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-mono text-slate-600 tabular-nums">
                          {enrollment?.progressPercent || 0}%
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                        <span className="inline-flex items-center gap-1.5 text-slate-600">
                          <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>
                            Kuota:{' '}
                            <strong className="font-mono text-slate-900">
                              {enrolledCount}/{maxQuota}
                            </strong>
                          </span>
                        </span>
                        <span
                          className={`font-medium ${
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
                        <p className="text-xs text-slate-500 truncate">{course.instructorName}</p>
                        {isEnrolled && enrollment ? (
                          <p className="text-xs font-medium inline-flex items-center gap-1 mt-0.5 tabular-nums text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {enrollment.status === 'completed'
                                ? '100% Selesai'
                                : `Progres ${enrollment.progressPercent}%`}
                            </span>
                          </p>
                        ) : (
                          <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                            {isFull ? 'Pendaftaran ditutup' : 'Daftar langsung tanpa ACC'}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectCourse(course.id);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          !isEnrolled && isFull
                            ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            : 'bg-blue-600 text-white group-hover:bg-blue-700'
                        }`}
                      >
                        <span>
                          {isEnrolled
                            ? 'Lanjutkan'
                            : isFull
                              ? 'Kuota Penuh'
                              : 'Daftar Kelas'}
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
