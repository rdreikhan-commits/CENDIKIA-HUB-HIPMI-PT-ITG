import React, { useEffect, useState } from 'react';
import { Bell, BellRing, CheckCircle2, Clock, Plus, Sparkles } from 'lucide-react';
import { Course, ExamSchedule, UserPrivateInfo } from '../types/lms';
import {
  PushSupportState,
  getPushPermissionState,
  requestBrowserPushPermission,
} from '../utils/pushNotifications';

interface ExamScheduleViewProps {
  exams: ExamSchedule[];
  courses: Course[];
  privateInfo: UserPrivateInfo | null;
  userLoggedIn: boolean;
  isInstructor: boolean;
  onRequireAuth: () => void;
  onTriggerReminder: (exam: ExamSchedule, leadMinutes: number) => Promise<void>;
  onUpdatePreferences: (pushEnabled: boolean, leadMinutes: number) => Promise<void>;
  onCreateExam: (input: {
    courseId: string;
    courseTitle: string;
    title: string;
    scheduledAt: string;
    durationMinutes: number;
  }) => Promise<void>;
}

export const ExamScheduleView: React.FC<ExamScheduleViewProps> = ({
  exams,
  courses,
  privateInfo,
  userLoggedIn,
  isInstructor,
  onRequireAuth,
  onTriggerReminder,
  onUpdatePreferences,
  onCreateExam,
}) => {
  const [permState, setPermState] = useState<PushSupportState>(() => getPushPermissionState());
  const [leadMinutes, setLeadMinutes] = useState<number>(
    privateInfo?.reminderLeadMinutes || 30
  );
  const [nowMs, setNowMs] = useState(Date.now());
  const [remindedIds, setRemindedIds] = useState<string[]>([]);

  // Instructor form state
  const [showCreate, setShowCreate] = useState(false);
  const [courseId, setCourseId] = useState(courses[0]?.id || '');
  const [examTitle, setExamTitle] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [duration, setDuration] = useState(60);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (privateInfo?.reminderLeadMinutes) {
      setLeadMinutes(privateInfo.reminderLeadMinutes);
    }
  }, [privateInfo]);

  const handleEnablePush = async () => {
    if (!userLoggedIn) {
      onRequireAuth();
      return;
    }
    const next = await requestBrowserPushPermission();
    setPermState(next);
    if (next === 'granted') {
      await onUpdatePreferences(true, leadMinutes);
    }
  };

  const handleRemindClick = async (exam: ExamSchedule) => {
    if (!userLoggedIn) {
      onRequireAuth();
      return;
    }
    if (permState === 'default') {
      const next = await requestBrowserPushPermission();
      setPermState(next);
    }
    await onTriggerReminder(exam, leadMinutes);
    setRemindedIds((prev) => Array.from(new Set([...prev, exam.id])));
  };

  const formatCountdown = (iso: string) => {
    const diff = new Date(iso).getTime() - nowMs;
    if (diff <= 0) return 'Sedang berlangsung / Selesai';
    const hrs = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    if (hrs >= 24) {
      const days = Math.floor(hrs / 24);
      return `${days} hari ${hrs % 24} jam lagi`;
    }
    return `${hrs} jam ${mins} menit lagi`;
  };

  const handleSubmitExam = async (e: React.FormEvent) => {
    e.preventDefault();
    const course = courses.find((c) => c.id === courseId) || courses[0];
    if (!course || !examTitle.trim() || !scheduledAt) return;
    await onCreateExam({
      courseId: course.id,
      courseTitle: course.title,
      title: examTitle,
      scheduledAt: new Date(scheduledAt).toISOString(),
      durationMinutes: Number(duration) || 60,
    });
    setExamTitle('');
    setShowCreate(false);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-8">
      <section className="rounded-3xl bg-gradient-to-r from-[#064E63] via-[#0B8391] to-[#14B8A6] p-5 sm:p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE066] px-3 py-0.5 text-[11px] font-extrabold text-[#064E63]">
            <Sparkles className="w-3 h-3" />
            <span>Agenda Evaluasi &amp; Ujian Terjadwal</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Jadwal Ujian &amp; Pengingat Push
          </h1>
          <p className="text-xs sm:text-sm text-cyan-50/90 max-w-xl">
            Aktifkan pengingat browser agar Anda siap sebelum jadwal evaluasi dan Ujian Komprehensif dimulai.
          </p>
        </div>

        {isInstructor && (
          <button
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] px-5 py-2.5 text-xs font-extrabold text-white hover:brightness-105 transition-all shadow-sm whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Jadwalkan Ujian Baru
          </button>
        )}
      </section>

      {/* Slim Push Notification Bar */}
      <div className="bg-white border border-teal-100 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-cyan-50 text-[#0B8391] flex items-center justify-center shrink-0">
            <BellRing className="w-4 h-4" />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-slate-900">Pengingat Ujian Otomatis</span>
            {permState === 'granted' ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="w-3 h-3" />
                Aktif
              </span>
            ) : (
              <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                Belum Aktif
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={leadMinutes}
            onChange={(e) => {
              const val = Number(e.target.value);
              setLeadMinutes(val);
              if (userLoggedIn) {
                void onUpdatePreferences(permState === 'granted', val);
              }
            }}
            aria-label="Waktu pengingat sebelum ujian"
            className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
          >
            <option value={15}>15 mnt sebelum</option>
            <option value={30}>30 mnt sebelum</option>
            <option value={60}>1 jam sebelum</option>
            <option value={1440}>1 hari sebelum</option>
          </select>

          {permState !== 'granted' && permState !== 'unsupported' && (
            <button
              onClick={() => void handleEnablePush()}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0B8391] to-[#0FA3B1] px-4 py-1.5 text-xs font-extrabold text-white hover:brightness-105 transition-all shadow-xs"
            >
              <Bell className="w-3.5 h-3.5" />
              Aktifkan
            </button>
          )}
        </div>
      </div>

      {/* Instructor Add Exam Form */}
      {showCreate && isInstructor && (
        <form
          onSubmit={(e) => void handleSubmitExam(e)}
          className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">Terbitkan Jadwal Ujian Baru</h3>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="text-xs text-slate-400 hover:text-slate-600"
            >
              ✕ Tutup
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mata Kuliah</label>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Judul Ujian / Kuis</label>
              <input
                type="text"
                required
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="Contoh: Ujian Tengah Modul: API & Caching"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Waktu Mulai
              </label>
              <input
                type="datetime-local"
                required
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Durasi (Menit)</label>
              <input
                type="number"
                min={5}
                max={360}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 shadow-xs"
            >
              Simpan Jadwal
            </button>
          </div>
        </form>
      )}

      {/* Exam List - Clean Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {exams.map((exam) => {
          const isReminded = remindedIds.includes(exam.id);
          const dateObj = new Date(exam.scheduledAt);
          const isValidDate = !Number.isNaN(dateObj.getTime());
          const dayStr = isValidDate ? dateObj.getDate() : '—';
          const monthStr = isValidDate
            ? dateObj.toLocaleString('id-ID', { month: 'short' }).toUpperCase()
            : 'UJIAN';
          const timeStr = isValidDate
            ? dateObj.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
            : '';

          return (
            <article
              key={exam.id}
              className="bg-white border border-teal-100 hover:border-[#0FA3B1] rounded-3xl p-5 flex flex-col justify-between gap-4 shadow-2xs hover:shadow-md transition-all"
            >
              <div className="flex items-start gap-4">
                {/* Date Badge */}
                <div className="flex flex-col items-center justify-center shrink-0 w-16 h-16 rounded-2xl bg-cyan-50 border border-cyan-100 p-2 text-center">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0B8391] leading-none">
                    {monthStr}
                  </span>
                  <span className="text-xl font-black text-[#084C61] leading-none my-1">
                    {dayStr}
                  </span>
                  <span className="text-[9px] font-semibold text-slate-600 tabular-nums leading-none">
                    {timeStr}
                  </span>
                </div>

                {/* Details */}
                <div className="min-w-0 space-y-1.5 flex-1">
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-cyan-50 text-[#084C61] truncate max-w-full">
                    {exam.courseTitle}
                  </span>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
                    {exam.title}
                  </h3>
                  <div className="flex items-center gap-3 text-xs text-slate-500 pt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#0FA3B1]" />
                      {exam.durationMinutes} menit
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Footer: Countdown & Action */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 bg-slate-50 px-3 py-1 rounded-full border border-slate-200/60 tabular-nums">
                  ⏳ {formatCountdown(exam.scheduledAt)}
                </span>

                <button
                  onClick={() => void handleRemindClick(exam)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-extrabold transition-all shadow-2xs whitespace-nowrap ${
                    isReminded
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-gradient-to-r from-[#0B8391] to-[#0FA3B1] text-white hover:brightness-105'
                  }`}
                >
                  {isReminded ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Pengingat Aktif</span>
                    </>
                  ) : (
                    <>
                      <Bell className="w-3.5 h-3.5 text-slate-500" />
                      <span>Ingatkan Saya</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
