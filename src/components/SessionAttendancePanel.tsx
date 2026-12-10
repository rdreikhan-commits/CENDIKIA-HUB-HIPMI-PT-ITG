import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  RefreshCw,
  UserCheck,
  Users,
  UserX,
  Video,
} from 'lucide-react';
import {
  AttendanceSource,
  Course,
  Enrollment,
  EventAttendanceStatus,
  EventItem,
  EventRegistration,
} from '../types/lms';
import { formatShortIdDateTime, getEventTimingStatus } from '../utils/dateDeadlines';

interface SessionAttendancePanelProps {
  events: EventItem[];
  courses: Course[];
  registrations: EventRegistration[];
  enrollments?: Enrollment[];
  initialEventId?: string;
  onUpdateAttendanceStatus?: (params: {
    event: EventItem;
    userId: string;
    userName: string;
    status: EventAttendanceStatus;
  }) => Promise<boolean>;
  onSyncSessionAttendance?: (event: EventItem) => Promise<boolean>;
}

const SOURCE_LABELS: Record<AttendanceSource, string> = {
  auto_meet_join: 'Otomatis via Google Meet',
  auto_zoom_join: 'Otomatis via Zoom',
  auto_course_enroll: 'Otomatis via Kelas',
  instructor_sync: 'Sinkronisasi Pengajar',
  manual_instructor: 'Diperbarui Pengajar',
};

export const SessionAttendancePanel: React.FC<SessionAttendancePanelProps> = ({
  events,
  courses,
  registrations,
  enrollments = [],
  initialEventId,
  onUpdateAttendanceStatus,
  onSyncSessionAttendance,
}) => {
  const [selectedEventId, setSelectedEventId] = useState<string>(
    initialEventId || events[0]?.id || ''
  );
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [updatingKey, setUpdatingKey] = useState<string | null>(null);

  const selectedEvent = useMemo(
    () =>
      events.find((e) => e.id === (initialEventId && events.some((ev) => ev.id === initialEventId) ? selectedEventId || initialEventId : selectedEventId)) ||
      events[0] ||
      null,
    [events, selectedEventId, initialEventId]
  );

  // Build unified roster for the selected session from persisted attendance + course enrollments
  const rosterRows = useMemo(() => {
    if (!selectedEvent) return [];
    const byUserId = new Map<string, EventRegistration>();

    for (const r of registrations) {
      if (r.eventId === selectedEvent.id) {
        byUserId.set(r.userId, r);
      }
    }

    for (const enr of enrollments) {
      if (
        enr.courseId === selectedEvent.courseId &&
        (enr.status === 'in_progress' || enr.status === 'completed') &&
        !byUserId.has(enr.userId)
      ) {
        byUserId.set(enr.userId, {
          id: `${enr.userId}_${selectedEvent.id}`,
          userId: enr.userId,
          userName: enr.userName,
          eventId: selectedEvent.id,
          courseId: selectedEvent.courseId,
          hostId: selectedEvent.hostId,
          eventTitle: selectedEvent.title,
          status: 'registered',
          attendanceSource: 'auto_course_enroll',
          feedbackRating: 0,
          feedbackComment: '',
          registeredAtIso: enr.enrolledAtIso,
          updatedAtIso: enr.updatedAtIso,
        });
      }
    }

    return Array.from(byUserId.values()).sort((a, b) => {
      const rank = (s: EventAttendanceStatus) =>
        s === 'attending' ? 0 : s === 'registered' ? 1 : 2;
      if (rank(a.status) !== rank(b.status)) return rank(a.status) - rank(b.status);
      return a.userName.localeCompare(b.userName);
    });
  }, [selectedEvent, registrations, enrollments]);

  const attendingCount = rosterRows.filter((r) => r.status === 'attending').length;
  const registeredCount = rosterRows.filter((r) => r.status === 'registered').length;
  const absentCount = rosterRows.filter((r) => r.status === 'absent').length;
  const attendancePct =
    rosterRows.length > 0 ? Math.round((attendingCount / rosterRows.length) * 100) : 0;

  const handleSync = async () => {
    if (!selectedEvent || !onSyncSessionAttendance) return;
    setSyncingId(selectedEvent.id);
    try {
      await onSyncSessionAttendance(selectedEvent);
    } finally {
      setSyncingId(null);
    }
  };

  const handleChangeStatus = async (
    row: EventRegistration,
    nextStatus: EventAttendanceStatus
  ) => {
    if (!selectedEvent || !onUpdateAttendanceStatus) return;
    const key = `${row.userId}_${selectedEvent.id}`;
    setUpdatingKey(key);
    try {
      await onUpdateAttendanceStatus({
        event: selectedEvent,
        userId: row.userId,
        userName: row.userName,
        status: nextStatus,
      });
    } finally {
      setUpdatingKey(null);
    }
  };

  const handleExportCsv = () => {
    if (!selectedEvent || rosterRows.length === 0) return;
    const rows = [
      ['Nama Mahasiswa', 'Status', 'Sumber Catatan', 'Waktu Gabung', 'Terakhir Diperbarui'],
      ...rosterRows.map((r) => [
        `"${r.userName.replace(/"/g, '""')}"`,
        r.status === 'attending'
          ? 'Hadir'
          : r.status === 'absent'
            ? 'Tidak Hadir'
            : 'Wajib Hadir (Belum Gabung)',
        SOURCE_LABELS[r.attendanceSource || 'auto_course_enroll'],
        r.joinedAtIso ? formatShortIdDateTime(r.joinedAtIso) : '-',
        formatShortIdDateTime(r.updatedAtIso),
      ]),
    ];
    const csv = 'data:text/csv;charset=utf-8,' + rows.map((r) => r.join(',')).join('\n');
    const a = document.createElement('a');
    a.href = encodeURI(csv);
    a.download = `Absensi_${selectedEvent.title.replace(/[^a-z0-9]+/gi, '_').slice(0, 32)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  if (events.length === 0) {
    return (
      <section className="bg-white border border-teal-100 rounded-3xl p-10 text-center space-y-2 shadow-2xs">
        <Video className="w-8 h-8 text-[#0FA3B1] mx-auto" />
        <p className="text-sm font-bold text-slate-900">Belum ada sesi Zoom / Google Meet</p>
        <p className="text-xs text-slate-500">
          Buat jadwal pertemuan pada kelas Anda untuk mulai memantau absensi mahasiswa otomatis.
        </p>
      </section>
    );
  }

  const platform =
    selectedEvent?.platform ||
    (selectedEvent?.meetUrl.toLowerCase().includes('zoom.us') ? 'Zoom' : 'Google Meet');
  const timing = selectedEvent
    ? getEventTimingStatus(selectedEvent.scheduledAt, selectedEvent.durationMinutes)
    : 'upcoming';
  const courseTitle =
    courses.find((c) => c.id === selectedEvent?.courseId)?.title ||
    selectedEvent?.courseTitle ||
    'Kelas Terkait';

  return (
    <section className="bg-white border border-teal-100 rounded-3xl overflow-hidden shadow-2xs">
      {/* Top Toolbar */}
      <div className="p-5 sm:p-6 border-b border-slate-100 space-y-4 bg-[#F3FAFB]/40">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#FFE066] px-2.5 py-0.5 text-[10px] font-extrabold text-[#064E63]">
                Monitoring Pengajar · {platform}
              </span>
              <span className="rounded-full bg-cyan-100 px-2.5 py-0.5 text-[10px] font-bold text-[#084C61]">
                {timing === 'live' ? 'Sedang Live' : timing === 'upcoming' ? 'Terjadwal' : 'Selesai'}
              </span>
            </div>
            <label
              htmlFor="attendance-session-picker"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 pt-1"
            >
              Pilih Sesi Pertemuan Daring
            </label>
            <select
              id="attendance-session-picker"
              value={selectedEvent?.id || ''}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="w-full rounded-xl border border-teal-200 bg-white px-3.5 py-2 text-sm font-extrabold text-[#084C61] focus:border-[#0FA3B1] focus:outline-none"
            >
              {events.map((ev) => {
                const evPlatform =
                  ev.platform || (ev.meetUrl.toLowerCase().includes('zoom.us') ? 'Zoom' : 'Google Meet');
                return (
                  <option key={ev.id} value={ev.id}>
                    [{evPlatform}] {ev.title} — {formatShortIdDateTime(ev.scheduledAt)}
                  </option>
                );
              })}
            </select>
            <p className="text-xs text-slate-500">
              Mata Kuliah: <strong className="text-slate-700">{courseTitle}</strong> · Mahasiswa yang terdaftar di mata kuliah otomatis masuk daftar wajib hadir.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onSyncSessionAttendance && selectedEvent && (
              <button
                type="button"
                disabled={syncingId === selectedEvent.id}
                onClick={() => void handleSync()}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0B8391] to-[#0FA3B1] px-4 py-2 text-xs font-extrabold text-white hover:brightness-105 shadow-xs disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${syncingId === selectedEvent.id ? 'animate-spin' : ''}`}
                />
                Sinkronkan Absensi {platform}
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={rosterRows.length === 0}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Metrics Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-white border border-teal-100 p-3">
            <p className="text-[11px] font-semibold text-slate-500">Peserta Wajib Hadir</p>
            <p className="text-lg font-black text-slate-900 tabular-nums">{rosterRows.length}</p>
          </div>
          <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200 p-3">
            <p className="text-[11px] font-semibold text-emerald-700">Hadir Otomatis / Sah</p>
            <p className="text-lg font-black text-emerald-800 tabular-nums">
              {attendingCount} ({attendancePct}%)
            </p>
          </div>
          <div className="rounded-2xl bg-cyan-50/80 border border-cyan-200 p-3">
            <p className="text-[11px] font-semibold text-[#084C61]">Belum Gabung</p>
            <p className="text-lg font-black text-[#0B8391] tabular-nums">{registeredCount}</p>
          </div>
          <div className="rounded-2xl bg-red-50/80 border border-red-200 p-3">
            <p className="text-[11px] font-semibold text-red-700">Tidak Hadir / Alpha</p>
            <p className="text-lg font-black text-red-800 tabular-nums">{absentCount}</p>
          </div>
        </div>
      </div>

      {/* Student Roster List */}
      {rosterRows.length === 0 ? (
        <div className="p-10 text-center space-y-2">
          <Users className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-800">Belum ada mahasiswa terdaftar di kelas ini</p>
          <p className="text-xs text-slate-500">
            Saat mahasiswa mendaftar ke mata kuliah terkait atau mengklik Gabung {platform}, absensi otomatis muncul di sini.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {rosterRows.map((row) => {
            const key = `${row.userId}_${row.eventId}`;
            const isBusy = updatingKey === key;
            const sourceLabel = SOURCE_LABELS[row.attendanceSource || 'auto_course_enroll'];

            return (
              <div
                key={key}
                className="px-5 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-extrabold text-slate-900">{row.userName}</p>
                    <span className="rounded-full bg-slate-100 text-slate-600 px-2 py-0.5 text-[10px] font-bold">
                      {sourceLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {row.joinedAtIso
                      ? `Bergabung: ${formatShortIdDateTime(row.joinedAtIso)}`
                      : `Terjadwal otomatis: ${formatShortIdDateTime(row.registeredAtIso)}`}
                    {row.syncedAtIso ? ` · Sync ${formatShortIdDateTime(row.syncedAtIso)}` : ''}
                  </p>
                </div>

                {onUpdateAttendanceStatus ? (
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleChangeStatus(row, 'attending')}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-extrabold border transition-all ${
                        row.status === 'attending'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:text-emerald-700'
                      }`}
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      Hadir
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleChangeStatus(row, 'registered')}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-extrabold border transition-all ${
                        row.status === 'registered'
                          ? 'bg-[#0B8391] text-white border-[#0B8391] shadow-2xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-[#0FA3B1] hover:text-[#084C61]'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      Belum Gabung
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleChangeStatus(row, 'absent')}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-extrabold border transition-all ${
                        row.status === 'absent'
                          ? 'bg-red-600 text-white border-red-600 shadow-2xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-red-300 hover:text-red-700'
                      }`}
                    >
                      <UserX className="w-3.5 h-3.5" />
                      Alpha
                    </button>
                  </div>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold ${
                      row.status === 'attending'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : row.status === 'absent'
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : 'bg-cyan-50 text-[#0B7285] border-cyan-200'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {row.status === 'attending'
                      ? 'Hadir'
                      : row.status === 'absent'
                        ? 'Tidak Hadir'
                        : 'Wajib Hadir'}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
