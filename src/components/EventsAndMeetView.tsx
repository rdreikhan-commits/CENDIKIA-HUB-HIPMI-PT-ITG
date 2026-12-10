import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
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
  EventCategory,
  EventItem,
  EventRegistration,
} from '../types/lms';
import { formatShortIdDateTime, getEventTimingStatus } from '../utils/dateDeadlines';

export type EventSidebarFilter = 'all' | 'this_week' | 'this_month' | 'mine' | 'attendance';

export const EVENT_SIDEBAR_OPTIONS: { id: EventSidebarFilter; label: string }[] = [
  { id: 'all', label: 'Semua Sesi' },
  { id: 'this_week', label: 'Sesi Mingguan' },
  { id: 'this_month', label: 'Event Bulanan' },
  { id: 'mine', label: 'Jadwal Saya' },
  { id: 'attendance', label: 'Riwayat Presensi' },
];

interface EventsAndMeetViewProps {
  events: EventItem[];
  registrations: EventRegistration[];
  courses: Course[];
  userLoggedIn: boolean;
  canManageEvents: boolean;
  defaultFacilitatorName?: string;
  selectedScope?: EventSidebarFilter;
  onChangeScope?: (scope: EventSidebarFilter) => void;
  onRequireAuth: () => void;
  onRegisterEvent: (event: EventItem) => Promise<void>;
  onMarkAttending: (event: EventItem) => Promise<void>;
  onSubmitFeedback: (event: EventItem, rating: number, comment: string) => Promise<boolean>;
  onCreateEvent: (input: {
    title: string;
    description: string;
    category: EventCategory;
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
  courses,
  userLoggedIn,
  canManageEvents,
  defaultFacilitatorName = '',
  selectedScope,
  onChangeScope,
  onRequireAuth,
  onRegisterEvent,
  onMarkAttending,
  onSubmitFeedback,
  onCreateEvent,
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

  // Create form states
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<EventCategory>('Live Class (ILT)');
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

  const regByEventId = useMemo(() => {
    const map = new Map<string, EventRegistration>();
    for (const r of registrations) map.set(r.eventId, r);
    return map;
  }, [registrations]);

  const now = useMemo(() => new Date(), []);

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (categoryFilter !== 'Semua' && ev.category !== categoryFilter) return false;
      if (courseFilter !== 'all' && ev.courseId !== courseFilter) return false;

      if (activeScope === 'this_week' || activeScope === 'this_month') {
        const evDate = new Date(ev.scheduledAt);
        if (Number.isNaN(evDate.getTime())) return false;
        const diffDays = Math.abs((evDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        if (activeScope === 'this_week' && diffDays > 7) return false;
        if (activeScope === 'this_month' && diffDays > 31 && evDate.getMonth() !== now.getMonth()) {
          return false;
        }
      }

      if (activeScope === 'mine') {
        return regByEventId.has(ev.id);
      }

      return true;
    });
  }, [events, categoryFilter, courseFilter, activeScope, regByEventId, now]);

  const attendingCount = registrations.filter((r) => r.status === 'attending').length;
  const feedbackCount = registrations.filter((r) => r.feedbackRating > 0).length;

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
      setMeetUrl('https://meet.google.com/');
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
      <section className="rounded-3xl bg-gradient-to-r from-[#064E63] via-[#0B8391] to-[#14B8A6] p-5 sm:p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE066] px-3 py-0.5 text-[11px] font-extrabold text-[#064E63]">
            <Sparkles className="w-3 h-3" />
            <span>Event &amp; Sesi Google Meet · {activeScopeMeta.label}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {activeScopeMeta.label === 'Semua Sesi'
              ? 'Jadwal Live Class & Mentoring Meet'
              : activeScopeMeta.label}
          </h1>
          <p className="text-xs sm:text-sm text-cyan-50/90 max-w-xl">
            Gunakan menu <strong>Event &amp; Sesi Meet</strong> di sidebar kiri untuk berpindah periode mingguan, bulanan, atau riwayat presensi.
          </p>
        </div>

        {canManageEvents && (
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] px-5 py-2.5 text-xs font-extrabold text-white hover:brightness-105 transition-all shadow-sm whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            {showCreateForm ? 'Tutup Formulir' : 'Buat Event Meet'}
          </button>
        )}
      </section>

      {/* Create Event + Google Meet Form */}
      {canManageEvents && showCreateForm && (
        <form
          onSubmit={(e) => void handleCreateSubmit(e)}
          className="bg-white border border-teal-100 rounded-3xl p-6 space-y-5 shadow-xs"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Video className="w-5 h-5 text-[#0B8391]" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Terbitkan Event &amp; Tautan Google Meet Baru
              </h2>
              <p className="text-xs text-slate-500">
                Peserta dapat langsung bergabung ke ruang Google Meet dan status presensi tercatat otomatis.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Judul Event / Sesi
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: ILT-02 · Bedah Pitch Deck & Strategi Ekspor"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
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
                  Fasilitator / Pemateri
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={facilitatorName}
                  onChange={(e) => setFacilitatorName(e.target.value)}
                  placeholder="Nama pengajar / mentor"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tautan Google Meet (wajib https://)
              </label>
              <input
                type="url"
                required
                pattern="https://.*"
                value={meetUrl}
                onChange={(e) => setMeetUrl(e.target.value)}
                placeholder="https://meet.google.com/abc-defg-hij"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kursus / Program Terkait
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
                <option value="general">Program Umum LIK Academy</option>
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
                Kapasitas Peserta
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
              placeholder="Ringkasan topik bahasan dan hal yang perlu dipersiapkan peserta..."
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
              {creating ? 'Menyimpan...' : 'Publikasikan Event'}
            </button>
          </div>
        </form>
      )}

      {/* Slim Single-Row Filter Bar (Hanya 2 dropdown ringkas, tanpa bar tombol menumpuk) */}
      {activeScope !== 'attendance' && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-teal-100 rounded-2xl px-4 py-3 shadow-2xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              aria-label="Filter berdasarkan kelas"
              className="rounded-full border border-slate-200 bg-slate-50 hover:bg-white text-xs font-semibold text-slate-800 px-3.5 py-1.5 focus:outline-none focus:border-[#0FA3B1] max-w-[230px] truncate cursor-pointer"
            >
              <option value="all">Semua Mata Kuliah</option>
              <option value="general">Program Umum LIK Academy</option>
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

      {/* Attendance & Feedback Ledger View */}
      {activeScope === 'attendance' ? (
        <section className="bg-white border border-teal-100 rounded-3xl overflow-hidden shadow-2xs">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Riwayat Presensi Sesi Meet
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Status tercatat otomatis saat Anda mengklik Gabung Google Meet.
              </p>
            </div>
            <div className="text-xs text-slate-600 tabular-nums">
              Hadir: <strong className="text-emerald-700">{attendingCount}</strong> · Feedback:{' '}
              <strong className="text-slate-900">{feedbackCount}</strong>
            </div>
          </div>

          {registrations.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Users className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-800">
                Belum ada riwayat presensi event
              </p>
              <p className="text-xs text-slate-500">
                Gabung ke salah satu sesi Google Meet untuk mencatat kehadiran Anda secara otomatis.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {registrations.map((reg) => {
                const ev = events.find((e) => e.id === reg.eventId);
                return (
                  <div
                    key={reg.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-bold text-slate-900">{reg.eventTitle}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {ev
                          ? `${ev.category} · ${formatShortIdDateTime(ev.scheduledAt)} · Pemateri: ${ev.facilitatorName}`
                          : `Diperbarui ${formatShortIdDateTime(reg.updatedAtIso)}`}
                      </p>
                      {reg.feedbackRating > 0 && (
                        <p className="text-xs text-slate-600 mt-1">
                          Ulasan Anda: <strong className="text-amber-700">{reg.feedbackRating}/5</strong>
                          {reg.feedbackComment ? ` — "${reg.feedbackComment}"` : ''}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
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
                          ? 'Hadir'
                          : reg.status === 'absent'
                            ? 'Tidak Hadir'
                            : 'Terdaftar'}
                      </span>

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
      ) : (
        <>
          {/* Clean Uncluttered Event Cards List */}
          {filteredEvents.length === 0 ? (
            <div className="bg-white border border-dashed border-teal-200 rounded-3xl p-12 text-center space-y-3">
              <Video className="w-10 h-10 text-[#0FA3B1] mx-auto" />
              <p className="text-sm font-bold text-slate-800">
                {activeScope === 'mine'
                  ? 'Anda belum mengikuti sesi mana pun'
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
                const timing = getEventTimingStatus(ev.scheduledAt, ev.durationMinutes);
                const isFeedbackOpen = feedbackEventId === ev.id;
                const isCopied = copiedId === ev.id;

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
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-cyan-50 text-[#084C61]">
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

                          {reg?.status === 'attending' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                              ✓ Hadir
                            </span>
                          )}
                        </div>

                        <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                          {ev.title}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span>
                            Pemateri: <strong className="text-slate-800">{ev.facilitatorName}</strong>
                          </span>
                          <span className="tabular-nums">{ev.durationMinutes} Menit</span>
                          <button
                            type="button"
                            onClick={() => handleCopyLink(ev)}
                            className="inline-flex items-center gap-1 font-mono text-[11px] text-[#0B8391] hover:underline"
                            title="Klik untuk menyalin tautan Meet"
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span className="text-emerald-700 font-sans font-semibold">Link Disalin</span>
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

                      {/* Right Actions — Maksimal 2 tombol bersih & ringkas */}
                      <div className="flex items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                        {timing !== 'ended' && (
                          <a
                            href={ev.meetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              if (userLoggedIn) void onMarkAttending(ev);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0B8391] to-[#0FA3B1] hover:brightness-105 text-white px-4 py-2 text-xs font-extrabold shadow-xs transition-all whitespace-nowrap"
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>Gabung Meet</span>
                            <ExternalLink className="w-3 h-3 opacity-80" />
                          </a>
                        )}

                        {!reg && timing !== 'ended' ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (!userLoggedIn) {
                                onRequireAuth();
                                return;
                              }
                              void onRegisterEvent(ev);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-cyan-50 hover:bg-cyan-100 px-3.5 py-2 text-xs font-bold text-[#084C61] transition-colors whitespace-nowrap"
                          >
                            Daftar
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
