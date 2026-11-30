import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  MessageSquarePlus,
  Plus,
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

interface EventsAndMeetViewProps {
  events: EventItem[];
  registrations: EventRegistration[];
  courses: Course[];
  userLoggedIn: boolean;
  canManageEvents: boolean;
  defaultFacilitatorName?: string;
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
  onRequireAuth,
  onRegisterEvent,
  onMarkAttending,
  onSubmitFeedback,
  onCreateEvent,
  onOpenCourse,
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'mine' | 'attendance'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | EventCategory>('Semua');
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

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (categoryFilter !== 'Semua' && ev.category !== categoryFilter) return false;
      if (activeTab === 'mine') {
        return regByEventId.has(ev.id);
      }
      return true;
    });
  }, [events, categoryFilter, activeTab, regByEventId]);

  const attendingCount = registrations.filter((r) => r.status === 'attending').length;
  const feedbackCount = registrations.filter((r) => r.feedbackRating > 0).length;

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
      courseTitle: chosenCourse ? chosenCourse.title : 'Program Umum CendekiaHub',
      facilitatorName: facilitatorName || defaultFacilitatorName || 'Fasilitator CendekiaHub',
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Event & Sesi Google Meet</h1>
          <p className="text-sm text-slate-600 mt-1">
            Jadwal live class (ILT), mentoring, webinar, dan konsultasi via Google Meet lengkap dengan catatan kehadiran serta umpan balik.
          </p>
        </div>

        {canManageEvents && (
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            {showCreateForm ? 'Tutup Formulir' : 'Buat Event & Link Meet'}
          </button>
        )}
      </div>

      {/* Create Event + Google Meet Form (Dosen / Instruktur / Staf / Admin Master) */}
      {canManageEvents && showCreateForm && (
        <form
          onSubmit={(e) => void handleCreateSubmit(e)}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
            <Video className="w-5 h-5 text-blue-600" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Terbitkan Event & Tautan Google Meet Baru
              </h2>
              <p className="text-xs text-slate-500">
                Peserta dapat langsung bergabung ke ruang Google Meet dan status presensi tercatat otomatis.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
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
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kategori Sesi
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as EventCategory)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  {EVENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Fasilitator / Pemateri
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={facilitatorName}
                  onChange={(e) => setFacilitatorName(e.target.value)}
                  placeholder="Nama pengajar / mentor"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tautan Google Meet (wajib https://)
              </label>
              <input
                type="url"
                required
                pattern="https://.*"
                value={meetUrl}
                onChange={(e) => setMeetUrl(e.target.value)}
                placeholder="https://meet.google.com/abc-defg-hij"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kursus / Program Terkait
              </label>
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
                <option value="general">Program Umum CendekiaHub</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Waktu Mulai Sesi
              </label>
              <input
                type="datetime-local"
                required
                value={scheduledLocal}
                onChange={(e) => setScheduledLocal(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Durasi (Menit)
              </label>
              <input
                type="number"
                required
                min={10}
                max={480}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value) || 60)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kapasitas Peserta
              </label>
              <input
                type="number"
                required
                min={1}
                max={5000}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value) || 100)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Agenda & Deskripsi Sesi
            </label>
            <textarea
              required
              minLength={5}
              maxLength={1000}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ringkasan topik bahasan dan hal yang perlu dipersiapkan peserta sebelum masuk Google Meet..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Video className="w-3.5 h-3.5" />
              {creating ? 'Menyimpan...' : 'Publikasikan Event & Meet'}
            </button>
          </div>
        </form>
      )}

      {/* Segmented Main Tabs (inspired by Asah / Dicoding My Schedule & Attendances) */}
      <div className="bg-white border border-slate-200 rounded-xl p-1.5 grid grid-cols-3 gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`rounded-lg py-2 px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
            activeTab === 'all'
              ? 'bg-blue-50 text-blue-700 border border-blue-200'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          Semua Event & Meet ({events.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('mine')}
          className={`rounded-lg py-2 px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
            activeTab === 'mine'
              ? 'bg-blue-50 text-blue-700 border border-blue-200'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          Jadwal Saya ({registrations.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('attendance')}
          className={`rounded-lg py-2 px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
            activeTab === 'attendance'
              ? 'bg-blue-50 text-blue-700 border border-blue-200'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          Presensi & Umpan Balik ({attendingCount})
        </button>
      </div>

      {/* Attendance & Feedback Ledger Tab */}
      {activeTab === 'attendance' ? (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Riwayat Presensi Sesi (Attendances)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Status tercatat otomatis saat Anda mendaftar atau mengklik Gabung Google Meet.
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
              <p className="text-sm font-medium text-slate-800">
                Belum ada riwayat presensi event
              </p>
              <p className="text-xs text-slate-500">
                Daftar sesi atau klik Gabung Google Meet di tab Semua Event untuk mencatat kehadiran Anda.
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
                      <p className="text-sm font-semibold text-slate-900">{reg.eventTitle}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {ev ? `${ev.category} · ${formatShortIdDateTime(ev.scheduledAt)} · Fasilitator: ${ev.facilitatorName}` : `Diperbarui ${formatShortIdDateTime(reg.updatedAtIso)}`}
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
                        className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                          reg.status === 'attending'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : reg.status === 'absent'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-blue-50 text-blue-700 border-blue-200'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {reg.status === 'attending'
                          ? 'Attending'
                          : reg.status === 'absent'
                            ? 'Absent'
                            : 'Terdaftar'}
                      </span>

                      {ev && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('mine');
                            openFeedbackDrawer(ev);
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          {reg.feedbackRating > 0 ? 'Edit Feedback' : 'Beri Feedback'}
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
          {/* Category Filter Bar */}
          <div className="flex flex-wrap items-center gap-2">
            {(['Semua', ...EVENT_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Event Cards */}
          {filteredEvents.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-200 rounded-xl p-10 text-center space-y-2">
              <Video className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-800">
                {activeTab === 'mine'
                  ? 'Anda belum mendaftar ke event atau sesi Google Meet apa pun'
                  : 'Belum ada event pada kategori ini'}
              </p>
              {activeTab === 'mine' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('all')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 mt-2"
                >
                  Jelajahi Semua Event
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredEvents.map((ev) => {
                const reg = regByEventId.get(ev.id);
                const timing = getEventTimingStatus(ev.scheduledAt, ev.durationMinutes);
                const isFeedbackOpen = feedbackEventId === ev.id;
                const isCopied = copiedId === ev.id;

                return (
                  <article
                    key={ev.id}
                    className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
                  >
                    {/* Card Header */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs text-slate-500">
                          {ev.category} ·{' '}
                          {onOpenCourse && courses.some((c) => c.id === ev.courseId) ? (
                            <button
                              type="button"
                              onClick={() => onOpenCourse(ev.courseId)}
                              className="text-blue-600 hover:underline font-medium"
                            >
                              {ev.courseTitle}
                            </button>
                          ) : (
                            <span>{ev.courseTitle}</span>
                          )}
                        </p>
                        <h2 className="text-lg font-bold text-slate-900">{ev.title}</h2>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                          timing === 'live'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : timing === 'upcoming'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {timing === 'live'
                          ? 'Sedang Berlangsung'
                          : timing === 'upcoming'
                            ? 'Sesi Akan Datang'
                            : 'Sesi Selesai'}
                      </span>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed">{ev.description}</p>

                    {/* Structured Info Grid (inspired by Asah My Schedule) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 py-4 border-y border-slate-100 text-xs">
                      <div>
                        <p className="text-slate-500 mb-1">Tanggal & Waktu</p>
                        <p className="font-semibold text-slate-900 tabular-nums flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          {formatShortIdDateTime(ev.scheduledAt)}
                        </p>
                        <p className="text-slate-500 mt-0.5 tabular-nums">
                          Durasi {ev.durationMinutes} menit
                        </p>
                      </div>

                      <div>
                        <p className="text-slate-500 mb-1">Fasilitator / Pemateri</p>
                        <p className="font-semibold text-slate-900">{ev.facilitatorName}</p>
                        <p className="text-slate-500 mt-0.5">Host: {ev.hostName}</p>
                      </div>

                      <div>
                        <p className="text-slate-500 mb-1">Ruang Google Meet</p>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-slate-800 truncate max-w-[180px]">
                            {ev.meetUrl.replace('https://', '')}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyLink(ev)}
                            className="p-1 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-900 shrink-0"
                            title="Salin link Google Meet"
                          >
                            {isCopied ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        <p className="text-slate-500 mt-0.5 tabular-nums">
                          Kuota {ev.capacity} peserta
                        </p>
                      </div>

                      <div>
                        <p className="text-slate-500 mb-1">Presensi & Feedback</p>
                        <p
                          className={`font-semibold ${
                            reg?.status === 'attending'
                              ? 'text-emerald-700'
                              : reg?.status === 'registered'
                                ? 'text-blue-700'
                                : 'text-slate-600'
                          }`}
                        >
                          {reg?.status === 'attending'
                            ? 'Hadir (Attending)'
                            : reg?.status === 'registered'
                              ? 'Sudah Terdaftar'
                              : 'Belum Terdaftar'}
                        </p>
                        <p className="text-slate-500 mt-0.5">
                          {reg && reg.feedbackRating > 0
                            ? `Feedback: ${reg.feedbackRating}/5`
                            : 'Feedback: Belum dikirim'}
                        </p>
                      </div>
                    </div>

                    {/* Action Footer */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      <a
                        href={ev.meetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          if (userLoggedIn) {
                            void onMarkAttending(ev);
                          }
                        }}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                      >
                        <Video className="w-3.5 h-3.5" />
                        Gabung Google Meet
                        <ExternalLink className="w-3 h-3" />
                      </a>

                      {!reg && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!userLoggedIn) {
                              onRequireAuth();
                              return;
                            }
                            void onRegisterEvent(ev);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                          Daftar Sesi
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          isFeedbackOpen ? setFeedbackEventId(null) : openFeedbackDrawer(ev)
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                      >
                        <MessageSquarePlus className="w-3.5 h-3.5 text-slate-600" />
                        {reg && reg.feedbackRating > 0 ? 'Perbarui Feedback' : 'Beri Feedback'}
                      </button>
                    </div>

                    {/* Inline Feedback Drawer */}
                    {isFeedbackOpen && (
                      <form
                        onSubmit={(e) => void handleFeedbackSubmit(e, ev)}
                        className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-800">
                            Penilaian Sesi & Umpan Balik Fasilitator
                          </span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setFeedbackRating(star)}
                                className={`p-1 rounded transition-colors ${
                                  star <= feedbackRating
                                    ? 'text-amber-500'
                                    : 'text-slate-300 hover:text-slate-400'
                                }`}
                                aria-label={`Beri ${star} bintang`}
                              >
                                <Star className="w-4 h-4 fill-current" />
                              </button>
                            ))}
                            <span className="text-xs font-mono text-slate-700 ml-1 tabular-nums">
                              {feedbackRating}/5
                            </span>
                          </div>
                        </div>

                        <textarea
                          rows={2}
                          maxLength={500}
                          value={feedbackComment}
                          onChange={(e) => setFeedbackComment(e.target.value)}
                          placeholder="Bagikan kesan, hal yang paling bermanfaat, atau masukan untuk sesi berikutnya..."
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
                        />

                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setFeedbackEventId(null)}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                          >
                            Tutup
                          </button>
                          <button
                            type="submit"
                            disabled={savingFeedback}
                            className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                          >
                            {savingFeedback ? 'Menyimpan...' : 'Kirim Feedback'}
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
