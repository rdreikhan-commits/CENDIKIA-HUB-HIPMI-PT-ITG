import React, { useEffect, useState } from 'react';
import { Bell, BellRing, Calendar, CheckCircle2, Clock, Plus } from 'lucide-react';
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Jadwal Ujian & Pengingat Push</h1>
          <p className="text-sm text-slate-600 mt-1">
            Aktifkan notifikasi push browser PWA agar Anda tidak melewatkan ujian daring terjadwal.
          </p>
        </div>

        {isInstructor && (
          <button
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Jadwalkan Ujian Baru
          </button>
        )}
      </div>

      {/* Push Notification Configuration Panel */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600 shrink-0">
            <BellRing className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Status Notifikasi Push Browser (PWA)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {permState === 'granted'
                ? 'Izin aktif — pengingat jadwal ujian akan muncul melalui notifikasi sistem browser & lonceng aplikasi.'
                : permState === 'denied'
                  ? 'Izin diblokir di pengaturan browser. Pengingat tetap masuk ke lonceng notifikasi dalam aplikasi.'
                  : permState === 'unsupported'
                    ? 'Browser ini belum mendukung Web Notifications. Pengingat dikirim ke lonceng aplikasi.'
                    : 'Klik tombol di samping untuk mengaktifkan notifikasi push pengingat ujian.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <label className="text-xs text-slate-600 flex items-center gap-2">
            <span>Waktu Pengingat:</span>
            <select
              value={leadMinutes}
              onChange={(e) => {
                const val = Number(e.target.value);
                setLeadMinutes(val);
                if (userLoggedIn) {
                  void onUpdatePreferences(permState === 'granted', val);
                }
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
            >
              <option value={15}>15 menit sebelum</option>
              <option value={30}>30 menit sebelum</option>
              <option value={60}>1 jam sebelum</option>
              <option value={1440}>1 hari sebelum</option>
            </select>
          </label>

          {permState !== 'granted' && permState !== 'unsupported' && (
            <button
              onClick={() => void handleEnablePush()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Bell className="w-3.5 h-3.5" />
              Aktifkan Push Browser
            </button>
          )}
        </div>
      </div>

      {/* Instructor Add Exam Form */}
      {showCreate && isInstructor && (
        <form
          onSubmit={(e) => void handleSubmitExam(e)}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h3 className="text-base font-semibold text-slate-900">Terbitkan Jadwal Ujian Baru</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Kursus</label>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Judul Ujian</label>
              <input
                type="text"
                required
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="Contoh: Ujian Akhir Semester Modul 1-3"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tanggal & Waktu Mulai
              </label>
              <input
                type="datetime-local"
                required
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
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
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              Simpan Jadwal
            </button>
          </div>
        </form>
      )}

      {/* Exam List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {exams.map((exam) => {
          const isReminded = remindedIds.includes(exam.id);
          return (
            <div
              key={exam.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <p className="text-xs text-slate-500">{exam.courseTitle}</p>
                <h3 className="text-base font-semibold text-slate-900 mt-1">{exam.title}</h3>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600 tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {new Date(exam.scheduledAt).toLocaleString('id-ID', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {exam.durationMinutes} menit
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="text-xs font-mono font-medium text-blue-700 tabular-nums">
                  {formatCountdown(exam.scheduledAt)}
                </span>
                <button
                  onClick={() => void handleRemindClick(exam)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    isReminded
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  {isReminded ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Pengingat Terkirim
                    </>
                  ) : (
                    <>
                      <Bell className="w-3.5 h-3.5" />
                      Ingatkan Saya (Push)
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
