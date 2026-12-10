import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  ExternalLink,
  Plus,
  Sparkles,
  Star,
  Users,
  Video,
} from 'lucide-react';
import {
  Course,
  Enrollment,
  EventAttendanceStatus,
  EventCategory,
  EventItem,
  EventRegistration,
  MeetingPlatform,
} from '../types/lms';
import { formatShortIdDateTime, getEventTimingStatus } from '../utils/dateDeadlines';
import { SessionAttendancePanel } from './SessionAttendancePanel';

export type EventSidebarFilter = 'all' | 'mine' | 'attendance';

export const EVENT_SIDEBAR_OPTIONS: { id: EventSidebarFilter; label: string }[] = [
  { id: 'all', label: 'Semua Sesi' },
  { id: 'mine', label: 'Jadwal Kelas Saya' },
  { id: 'attendance', label: 'Absensi & Presensi' },
];

interface EventsAndMeetViewProps {
  events: EventItem[];
  registrations: EventRegistration[];
  hostRegistrations?: EventRegistration[];
  courses: Course[];
  enrollments?: Enrollment[];
  instructorEnrollments?: Enrollment[];
  userLoggedIn: boolean;
  canManageEvents: boolean;
  defaultFacilitatorName?: string;
  selectedScope?: EventSidebarFilter;
  onChangeScope?: (scope: EventSidebarFilter) => void;
  onRequireAuth: () => void;
  onMarkAttending: (event: EventItem) => Promise<void>;
  onUpdateAttendanceStatus?: (params: {
    event: EventItem;
    userId: string;
    userName: string;
    status: EventAttendanceStatus;
  }) => Promise<boolean>;
  onSyncSessionAttendance?: (event: EventItem) => Promise<boolean>;
  onSubmitFeedback: (event: EventItem, rating: number, comment: string) => Promise<boolean>;
  onCreateEvent: (input: {
    title: string;
    description: string;
    category: EventCategory;
    platform?: MeetingPlatform;
    courseId: string;
    courseTitle: string;
    facilitatorName: string;
    meetUrl: string;
    scheduledAt: string;
    durationMinutes: number;
    capacity: number;
  }) => Promise<boolean>;
  onOpenCourse?: (courseId: string) => void;
}

const EVENT_CATEGORIES: EventCategory[] = [
  'Live Class (ILT)',
  'Mentoring',
  'Webinar',
  'Konsultasi',
  'Workshop',
];

export const EventsAndMeetView: React.FC<EventsAndMeetViewProps> = ({
  events,
  registrations,
  hostRegistrations = [],
  courses,
  enrollments = [],
  instructorEnrollments = [],
  userLoggedIn,
  canManageEvents,
  defaultFacilitatorName = '',
  selectedScope,
  onChangeScope,
  onRequireAuth,
  onMarkAttending,
  onUpdateAttendanceStatus,
  onSyncSessionAttendance,
  onSubmitFeedback,
  onCreateEvent,
  onOpenCourse,
}) => {
  const [internalScope, setInternalScope] = useState<EventSidebarFilter>('all');
  const activeScope = selectedScope ?? internalScope;
  const updateScope = (next: EventSidebarFilter) => {
    if (onChangeScope) onChangeScope(next);
    else setInternalScope(next);
  };

  const [categoryFilter, setCategoryFilter] = useState<'Semua' | EventCategory>('Semua');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [attendanceFocusEventId, setAttendanceFocusEventId] = useState<string | undefined>(
    undefined
  );

  // Create form states
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<EventCategory>('Live Class (ILT)');
  const [platform, setPlatform] = useState<MeetingPlatform>('Google Meet');
  const [courseId, setCourseId] = useState<string>(courses[0]?.id || 'general');
  const [facilitatorName, setFacilitatorName] = useState(defaultFacilitatorName);
  const [meetUrl, setMeetUrl] = useState('https://meet.google.com/');
  const [scheduledLocal, setScheduledLocal] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [capacity, setCapacity] = useState(100);
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  // Inline feedback drawer states
  const [feedbackEventId, setFeedbackEventId] = useState<string | null>(null);
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [savingFeedback, setSavingFeedback] = useState(false);

  const enrolledCourseIds = useMemo(() => {
    const set = new Set<string>();
    for (const e of enrollments) {
      if (e.status === 'in_progress' || e.status === 'completed') {
        set.add(e.courseId);
      }
    }
    return set;
  }, [enrollments]);

  const regByEventId = useMemo(() => {
    const map = new Map<string, EventRegistration>();
    for (const r of registrations) map.set(r.eventId, r);
    return map;
  }, [registrations]);

  const hostAttendingCountByEvent = useMemo(() => {
    const counts = new Map<string, { total: number; present: number }>();
    for (const ev of events) {
      const rows = hostRegistrations.filter((r) => r.eventId === ev.id);
      const present = rows.filter((r) => r.status === 'attending').length;
      counts.set(ev.id, { total: rows.length, present });
    }
    return counts;
  }, [events, hostRegistrations]);

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (categoryFilter !== 'Semua' && ev.category !== categoryFilter) return false;
      if (courseFilter !== 'all' && ev.courseId !== courseFilter) return false;

      if (activeScope === 'mine') {
        return enrolledCourseIds.has(ev.courseId) || regByEventId.has(ev.id);
      }

      return true;
    });
  }, [events, categoryFilter, courseFilter, activeScope, enrolledCourseIds, regByEventId]);

  const attendingCount = registrations.filter((r) => r.status === 'attending').length;
  const feedbackCount = registrations.filter((r) => r.feedbackRating > 0).length;
  const mandatorySessionsCount = useMemo(
    () => events.filter((ev) => enrolledCourseIds.has(ev.courseId)).length,
    [events, enrolledCourseIds]
  );
  const attendancePct =
    registrations.length > 0
      ? Math.min(100, Math.round((attendingCount / registrations.length) * 100))
      : 0;
  const totalHostPresent = hostRegistrations.filter((r) => r.status === 'attending').length;

  const activeScopeMeta =
    EVENT_SIDEBAR_OPTIONS.find((opt) => opt.id === activeScope) || EVENT_SIDEBAR_OPTIONS[0];

  const handleCopyLink = (ev: EventItem) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(ev.meetUrl);
      setCopiedId(ev.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === ev.id ? null : prev));
      }, 2200);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduledLocal) return;
    setCreating(true);
    const chosenCourse = courses.find((c) => c.id === courseId);
    const ok = await onCreateEvent({
      title,
      description,
      category,
      platform,
      courseId: chosenCourse ? chosenCourse.id : 'general',
      courseTitle: chosenCourse ? chosenCourse.title : 'Program Umum LIK Academy',
      facilitatorName: facilitatorName || defaultFacilitatorName || 'Fasilitator LIK Academy',
      meetUrl,
      scheduledAt: new Date(scheduledLocal).toISOString(),
      durationMinutes,
      capacity,
    });
    setCreating(false);
    if (ok) {
      setTitle('');
      setDescription('');
      setMeetUrl(platform === 'Zoom' ? 'https://zoom.us/j/' : 'https://meet.google.com/');
      setScheduledLocal('');
      setShowCreateForm(false);
    }
  };

  const openFeedbackDrawer = (ev: EventItem) => {
    const existing = regByEventId.get(ev.id);
    setFeedbackEventId(ev.id);
    setFeedbackRating(existing?.feedbackRating || 5);
    setFeedbackComment(existing?.feedbackComment || '');
  };

  const handleFeedbackSubmit = async (e: React.FormEvent, ev: EventItem) => {
    e.preventDefault();
    if (!userLoggedIn) {
      onRequireAuth();
      return;
    }
    setSavingFeedback(true);
    const ok = await onSubmitFeedback(ev, feedbackRating, feedbackComment);
    setSavingFeedback(false);
    if (ok) {
      setFeedbackEventId(null);
    }
  };

  return (
    <div className="space-y-5 max-w-6xl mx-auto pb-8">
      {/* Compact Ruangguru-Style Header Banner */}
      <section className="rounded-3xl bg-gradient-to-r from-[#064E63] via-[#0B8391] to-[#14B8A6] p-5 sm:p-6 text-white shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE066] px-3 py-0.5 text-[11px] font-extrabold text-[#064E63]">
            <Sparkles className="w-3 h-3" />
            <span>Sesi Kelas Daring (Zoom / Google Meet) · {activeScopeMeta.label}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {activeScopeMeta.label === 'Semua Sesi'
              ? 'Jadwal Sesi Zoom & Google Meet Kelas'
              : activeScopeMeta.label}
          </h1>
          <p className="text-xs sm:text-sm text-cyan-50/90 max-w-2xl">
            {canManageEvents
              ? 'Mahasiswa yang terdaftar pada mata kuliah otomatis terjadwal wajib mengikuti sesi daring. Pantau & sinkronkan absensi langsung dari portal ini.'
              : 'Tidak perlu mendaftar terpisah — setiap mata kuliah yang Anda ambil otomatis menyertakan seluruh sesi Zoom / Google Meet dan mencatat absensi saat Anda bergabung.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {canManageEvents && (
            <>
              <button
                type="button"
                onClick={() => updateScope('attendance')}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/30 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-white/25 transition-all whitespace-nowrap"
              >
                <ClipboardCheck className="w-4 h-4 text-[#FFE066]" />
                Kelola Absensi ({totalHostPresent})
              </button>
              <button
                type="button"
                onClick={() => setShowCreateForm((v) => !v)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] px-5 py-2.5 text-xs font-extrabold text-white hover:brightness-105 transition-all shadow-sm whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                {showCreateForm ? 'Tutup Formulir' : 'Buat Sesi Meet / Zoom'}
              </button>
            </>
          )}
        </div>
      </section>

      {/* Clean Summary Pills Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-teal-100 rounded-2xl p-3.5 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500">Total Sesi Aktif</p>
          <p className="text-lg font-black text-slate-900 tabular-nums">{events.length} Sesi</p>
        </div>
        <div className="bg-white border border-teal-100 rounded-2xl p-3.5 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500">
            {canManageEvents ? 'Peserta Tercatat Hadir' : 'Sesi Wajib Mata Kuliah'}
          </p>
          <p className="text-lg font-black text-[#0B8391] tabular-nums">
            {canManageEvents ? `${totalHostPresent} Kehadiran` : `${mandatorySessionsCount} Sesi`}
          </p>
        </div>
        <div className="bg-white border border-teal-100 rounded-2xl p-3.5 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500">
            {canManageEvents ? 'Platform Didukung' : 'Hadir Otomatis'}
          </p>
          <p className="text-lg font-black text-emerald-700 tabular-nums">
            {canManageEvents ? 'Meet & Zoom' : `${attendingCount} Sesi`}
          </p>
        </div>
        <div className="bg-white border border-teal-100 rounded-2xl p-3.5 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500">
            {canManageEvents ? 'Pendaftaran Terpisah' : 'Rasio Kehadiran'}
          </p>
          <p className="text-lg font-black text-slate-900 tabular-nums">
            {canManageEvents ? 'Otomatis via Kelas' : `${attendancePct}%`}
          </p>
        </div>
      </div>

      {/* Create Event + Zoom/Google Meet Form */}
      {canManageEvents && showCreateForm && (
        <form
          onSubmit={(e) => void handleCreateSubmit(e)}
          className="bg-white border border-teal-100 rounded-3xl p-6 space-y-5 shadow-xs"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Video className="w-5 h-5 text-[#0B8391]" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Terbitkan Jadwal Zoom / Google Meet Kelas
              </h2>
              <p className="text-xs text-slate-500">
                Seluruh mahasiswa pada mata kuliah terpilih otomatis terdaftar wajib mengikuti sesi ini dan presensi tercatat otomatis saat bergabung.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Judul Pertemuan / Sesi
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Pertemuan 3 · Bedah Pitch Deck & Validasi Bisnis"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Platform
                </label>
                <select
                  value={platform}
                  onChange={(e) => {
                    const nextPlat = e.target.value as MeetingPlatform;
                    setPlatform(nextPlat);
                    if (
                      meetUrl === 'https://meet.google.com/' ||
                      meetUrl === 'https://zoom.us/j/'
                    ) {
                      setMeetUrl(
                        nextPlat === 'Zoom' ? 'https://zoom.us/j/' : 'https://meet.google.com/'
                      );
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
                >
                  <option value="Google Meet">Google Meet</option>
                  <option value="Zoom">Zoom</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kategori Sesi
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as EventCategory)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {EVENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pengampu / Pemateri
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={facilitatorName}
                  onChange={(e) => setFacilitatorName(e.target.value)}
                  placeholder="Nama dosen / mentor"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tautan {platform} (wajib https://)
              </label>
              <input
                type="url"
                required
                pattern="https://.*"
                value={meetUrl}
                onChange={(e) => {
                  const val = e.target.value;
                  setMeetUrl(val);
                  if (val.toLowerCase().includes('zoom.us')) setPlatform('Zoom');
                  else if (val.toLowerCase().includes('meet.google.com')) setPlatform('Google Meet');
                }}
                placeholder={
                  platform === 'Zoom'
                    ? 'https://zoom.us/j/1234567890'
                    : 'https://meet.google.com/abc-defg-hij'
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mata Kuliah / Kelas Terkait (Peserta Otomatis Terdaftar)
              </label>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
                <option value="general">Sesi Terbuka Umum LIK Academy</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Waktu Mulai Sesi
              </label>
              <input
                type="datetime-local"
                required
                value={scheduledLocal}
                onChange={(e) => setScheduledLocal(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Durasi (Menit)
              </label>
              <input
                type="number"
                required
                min={10}
                max={480}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value) || 60)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kapasitas Ruang
              </label>
              <input
                type="number"
                required
                min={1}
                max={5000}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value) || 100)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Agenda &amp; Deskripsi Sesi
            </label>
            <textarea
              required
              minLength={5}
              maxLength={1000}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ringkasan topik bahasan dan hal yang perlu dipersiapkan mahasiswa..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-2 rounded-full bg-[#0B8391] px-5 py-2 text-xs font-bold text-white hover:brightness-105 disabled:opacity-50"
            >
              <Video className="w-3.5 h-3.5" />
              {creating ? 'Menyimpan...' : 'Publikasikan Jadwal'}
            </button>
          </div>
        </form>
      )}

      {/* Slim Single-Row Filter Bar */}
      {activeScope !== 'attendance' && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-teal-100 rounded-2xl px-4 py-3 shadow-2xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              aria-label="Filter berdasarkan mata kuliah"
              className="rounded-full border border-slate-200 bg-slate-50 hover:bg-white text-xs font-semibold text-slate-800 px-3.5 py-1.5 focus:outline-none focus:border-[#0FA3B1] max-w-[250px] truncate cursor-pointer"
            >
              <option value="all">Semua Mata Kuliah</option>
              <option value="general">Sesi Umum LIK Academy</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'Semua' | EventCategory)}
              aria-label="Filter berdasarkan kategori sesi"
              className="rounded-full border border-slate-200 bg-slate-50 hover:bg-white text-xs font-semibold text-slate-800 px-3.5 py-1.5 focus:outline-none focus:border-[#0FA3B1] cursor-pointer"
            >
              <option value="Semua">Semua Kategori</option>
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <span className="text-xs font-semibold text-slate-500 tabular-nums">
            Menampilkan <strong className="text-[#084C61]">{filteredEvents.length}</strong> sesi
          </span>
        </div>
      )}

      {/* Attendance & Instructor Monitoring View */}
      {activeScope === 'attendance' ? (
        canManageEvents ? (
          <SessionAttendancePanel
            events={events}
            courses={courses}
            registrations={hostRegistrations}
            enrollments={instructorEnrollments}
            initialEventId={attendanceFocusEventId}
            onUpdateAttendanceStatus={onUpdateAttendanceStatus}
            onSyncSessionAttendance={onSyncSessionAttendance}
          />
        ) : (
          <section className="bg-white border border-teal-100 rounded-3xl overflow-hidden shadow-2xs">
            <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Absensi &amp; Riwayat Presensi Otomatis Mahasiswa
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Seluruh sesi kelas yang Anda ambil otomatis muncul di sini. Kehadiran tercatat otomatis saat Anda klik Gabung Zoom / Google Meet.
                </p>
              </div>
              <div className="text-xs text-slate-600 tabular-nums">
                Hadir: <strong className="text-emerald-700">{attendingCount}</strong> · Ulasan:{' '}
                <strong className="text-slate-900">{feedbackCount}</strong>
              </div>
            </div>

            {registrations.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <Users className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-slate-800">
                  Belum ada jadwal sesi kelas terdaftar
                </p>
                <p className="text-xs text-slate-500">
                  Daftar mata kuliah terlebih dahulu agar sesi Zoom &amp; Google Meet otomatis terjadwal, lalu klik Gabung untuk mencatat absensi otomatis.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {registrations.map((reg) => {
                  const ev = events.find((e) => e.id === reg.eventId);
                  const evPlatform =
                    ev?.platform ||
                    (ev?.meetUrl.toLowerCase().includes('zoom.us') ? 'Zoom' : 'Google Meet');
                  const timing = ev
                    ? getEventTimingStatus(ev.scheduledAt, ev.durationMinutes)
                    : 'ended';

                  return (
                    <div
                      key={reg.id}
                      className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-cyan-50 text-[#084C61] px-2 py-0.5 text-[10px] font-extrabold">
                            {evPlatform}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500">
                            {ev?.courseTitle || 'Mata Kuliah'}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-slate-900">{reg.eventTitle}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {ev
                            ? `${formatShortIdDateTime(ev.scheduledAt)} · Pengampu: ${ev.facilitatorName}`
                            : `Diperbarui ${formatShortIdDateTime(reg.updatedAtIso)}`}
                          {reg.joinedAtIso
                            ? ` · Tercatat masuk ${formatShortIdDateTime(reg.joinedAtIso)}`
                            : ''}
                        </p>
                        {reg.feedbackRating > 0 && (
                          <p className="text-xs text-slate-600 mt-1">
                            Ulasan Anda: <strong className="text-amber-700">{reg.feedbackRating}/5</strong>
                            {reg.feedbackComment ? ` — "${reg.feedbackComment}"` : ''}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold whitespace-nowrap ${
                            reg.status === 'attending'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : reg.status === 'absent'
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : 'bg-cyan-50 text-[#0B7285] border-cyan-200'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {reg.status === 'attending'
                            ? `Hadir Otomatis (${evPlatform})`
                            : reg.status === 'absent'
                              ? 'Tidak Hadir'
                              : 'Wajib Hadir · Terdaftar'}
                        </span>

                        {ev && timing !== 'ended' && reg.status !== 'attending' && (
                          <a
                            href={ev.meetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              if (userLoggedIn) void onMarkAttending(ev);
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-[#0B8391] px-3.5 py-1 text-xs font-bold text-white hover:brightness-105 whitespace-nowrap"
                          >
                            Gabung &amp; Absen
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}

                        {ev && (
                          <button
                            type="button"
                            onClick={() => {
                              updateScope('mine');
                              openFeedbackDrawer(ev);
                            }}
                            className="rounded-full border border-slate-200 bg-white px-3.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                          >
                            {reg.feedbackRating > 0 ? 'Ubah Ulasan' : 'Beri Ulasan'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )
      ) : (
        <>
          {/* Clean Uncluttered Session Cards List */}
          {filteredEvents.length === 0 ? (
            <div className="bg-white border border-dashed border-teal-200 rounded-3xl p-12 text-center space-y-3">
              <Video className="w-10 h-10 text-[#0FA3B1] mx-auto" />
              <p className="text-sm font-bold text-slate-800">
                {activeScope === 'mine'
                  ? 'Belum ada sesi Zoom / Google Meet pada mata kuliah yang Anda ambil'
                  : 'Belum ada jadwal sesi untuk pilihan ini'}
              </p>
              {activeScope !== 'all' && (
                <button
                  type="button"
                  onClick={() => updateScope('all')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0B8391] px-5 py-2 text-xs font-bold text-white hover:brightness-105 transition-all"
                >
                  Lihat Semua Sesi
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredEvents.map((ev) => {
                const reg = regByEventId.get(ev.id);
                const isCourseEnrolled = enrolledCourseIds.has(ev.courseId);
                const evPlatform =
                  ev.platform ||
                  (ev.meetUrl.toLowerCase().includes('zoom.us') ? 'Zoom' : 'Google Meet');
                const timing = getEventTimingStatus(ev.scheduledAt, ev.durationMinutes);
                const isFeedbackOpen = feedbackEventId === ev.id;
                const isCopied = copiedId === ev.id;
                const hostStat = hostAttendingCountByEvent.get(ev.id) || { total: 0, present: 0 };

                const dateObj = new Date(ev.scheduledAt);
                const isValidDate = !Number.isNaN(dateObj.getTime());
                const dayStr = isValidDate ? dateObj.getDate() : '—';
                const monthStr = isValidDate
                  ? dateObj.toLocaleString('id-ID', { month: 'short' }).toUpperCase()
                  : 'SESI';
                const timeStr = isValidDate
                  ? dateObj.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
                  : '';

                return (
                  <article
                    key={ev.id}
                    className="bg-white border border-teal-100 hover:border-[#0FA3B1] rounded-3xl p-5 transition-all shadow-2xs hover:shadow-md space-y-3"
                  >
                    <div className="flex flex-col md:flex-row md:items-center gap-4">
                      {/* Compact Calendar Pill */}
                      <div className="flex md:flex-col items-center justify-center shrink-0 w-full md:w-20 rounded-2xl bg-cyan-50 border border-cyan-100 p-2.5 text-center gap-2 md:gap-0.5">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0B8391]">
                          {monthStr}
                        </span>
                        <span className="text-2xl font-black text-[#084C61] leading-none">
                          {dayStr}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-600 tabular-nums">
                          {timeStr} WIB
                        </span>
                      </div>

                      {/* Middle Info */}
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                              evPlatform === 'Zoom'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-teal-100 text-[#064E63]'
                            }`}
                          >
                            {evPlatform}
                          </span>

                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                            {ev.category}
                          </span>

                          {timing === 'live' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-ping" />
                              Sedang Live
                            </span>
                          ) : timing === 'upcoming' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800">
                              <Clock className="w-3 h-3" />
                              Akan Datang
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600">
                              <Check className="w-3 h-3" />
                              Selesai
                            </span>
                          )}

                          {reg?.status === 'attending' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              ✓ Hadir Otomatis
                            </span>
                          ) : reg?.status === 'absent' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                              Tidak Hadir
                            </span>
                          ) : isCourseEnrolled ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-50 text-[#084C61] border border-cyan-200">
                              Wajib · Terdaftar Otomatis via Kelas
                            </span>
                          ) : null}
                        </div>

                        <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                          {ev.title}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          {onOpenCourse && ev.courseId !== 'general' ? (
                            <button
                              type="button"
                              onClick={() => onOpenCourse(ev.courseId)}
                              className="font-semibold text-[#0B8391] hover:underline text-left"
                            >
                              Kelas: {ev.courseTitle}
                            </button>
                          ) : (
                            <span>Kelas: {ev.courseTitle}</span>
                          )}
                          <span>
                            Pengampu: <strong className="text-slate-800">{ev.facilitatorName}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyLink(ev)}
                            className="inline-flex items-center gap-1 font-mono text-[11px] text-[#0B8391] hover:underline"
                            title={`Salin tautan ${evPlatform}`}
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span className="text-emerald-700 font-sans font-semibold">
                                  Link Disalin
                                </span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>{ev.meetUrl.replace('https://', '')}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Right Actions — No manual "Daftar" button; direct Join + Auto-Attendance or Instructor Roster */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                        {timing !== 'ended' && (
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
                              void onMarkAttending(ev);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0B8391] to-[#0FA3B1] hover:brightness-105 text-white px-4 py-2 text-xs font-extrabold shadow-xs transition-all whitespace-nowrap"
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>
                              {reg?.status === 'attending'
                                ? `Masuk Lagi (${evPlatform})`
                                : `Gabung ${evPlatform}`}
                            </span>
                            <ExternalLink className="w-3 h-3 opacity-80" />
                          </a>
                        )}

                        {canManageEvents ? (
                          <button
                            type="button"
                            onClick={() => {
                              setAttendanceFocusEventId(ev.id);
                              updateScope('attendance');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-cyan-50 hover:bg-cyan-100 px-3.5 py-2 text-xs font-extrabold text-[#084C61] transition-colors whitespace-nowrap"
                          >
                            <ClipboardCheck className="w-3.5 h-3.5" />
                            Absensi ({hostStat.present}/{hostStat.total})
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              isFeedbackOpen ? setFeedbackEventId(null) : openFeedbackDrawer(ev)
                            }
                            className={`inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                              reg && reg.feedbackRating > 0
                                ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                reg && reg.feedbackRating > 0
                                  ? 'fill-current text-amber-500'
                                  : 'text-slate-400'
                              }`}
                            />
                            <span>
                              {reg && reg.feedbackRating > 0 ? `${reg.feedbackRating}★` : 'Ulasan'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Inline Feedback Drawer */}
                    {isFeedbackOpen && (
                      <form
                        onSubmit={(e) => void handleFeedbackSubmit(e, ev)}
                        className="bg-[#F3FAFB] border border-teal-100 rounded-2xl p-4 space-y-3 mt-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-800">
                            Ulasan untuk {ev.facilitatorName}
                          </span>
                          <div className="flex items-center gap-1 bg-white px-2.5 py-1 rounded-full border border-slate-200">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setFeedbackRating(star)}
                                className={`p-0.5 rounded transition-colors ${
                                  star <= feedbackRating
                                    ? 'text-amber-500'
                                    : 'text-slate-200 hover:text-slate-400'
                                }`}
                                aria-label={`Beri ${star} bintang`}
                              >
                                <Star className="w-4 h-4 fill-current" />
                              </button>
                            ))}
                            <span className="text-xs font-mono font-bold text-slate-800 ml-1.5 tabular-nums">
                              {feedbackRating}/5
                            </span>
                          </div>
                        </div>

                        <textarea
                          rows={2}
                          maxLength={500}
                          value={feedbackComment}
                          onChange={(e) => setFeedbackComment(e.target.value)}
                          placeholder="Tuliskan ulasan Anda mengenai sesi mentoring/kelas ini..."
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#0FA3B1]"
                        />

                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setFeedbackEventId(null)}
                            className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            disabled={savingFeedback}
                            className="rounded-full bg-[#0B8391] px-4 py-1.5 text-xs font-bold text-white hover:brightness-105 disabled:opacity-50"
                          >
                            {savingFeedback ? 'Menyimpan...' : 'Simpan Ulasan'}
                          </button>
                        </div>
                      </form>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};
