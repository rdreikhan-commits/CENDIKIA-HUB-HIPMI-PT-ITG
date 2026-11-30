export interface DeadlineStatusInfo {
  label: string;
  formattedDate: string;
  tone: 'neutral' | 'soon' | 'overdue' | 'completed';
}

export function formatShortIdDateTime(isoString: string): string {
  const ms = Date.parse(isoString);
  if (Number.isNaN(ms)) return isoString;
  return new Date(ms).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getModuleDeadlineStatus(
  deadlineAt?: string,
  isCompleted?: boolean
): DeadlineStatusInfo | null {
  if (!deadlineAt) return null;
  const ms = Date.parse(deadlineAt);
  if (Number.isNaN(ms)) return null;

  const formattedDate = formatShortIdDateTime(deadlineAt);
  if (isCompleted) {
    return {
      label: 'Tepat Waktu · Selesai',
      formattedDate,
      tone: 'completed',
    };
  }

  const diffHours = (ms - Date.now()) / (1000 * 60 * 60);
  if (diffHours < 0) {
    return {
      label: 'Melewati Tenggat',
      formattedDate,
      tone: 'overdue',
    };
  }
  if (diffHours <= 48) {
    return {
      label: 'Tenggat Segera',
      formattedDate,
      tone: 'soon',
    };
  }
  return {
    label: 'Tenggat Modul',
    formattedDate,
    tone: 'neutral',
  };
}

export function getEventTimingStatus(
  scheduledAt: string,
  durationMinutes: number
): 'live' | 'upcoming' | 'ended' {
  const startMs = Date.parse(scheduledAt);
  if (Number.isNaN(startMs)) return 'upcoming';
  const endMs = startMs + durationMinutes * 60 * 1000;
  const now = Date.now();
  if (now >= startMs && now <= endMs) return 'live';
  if (now < startMs) return 'upcoming';
  return 'ended';
}
