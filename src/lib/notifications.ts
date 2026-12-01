import { AcademicCalendarItem, CalendarEventType } from '@/types';

export type NotificationCategory = 'announcement' | 'test_reminder';

export interface NotificationMetadata {
  category: NotificationCategory;
  message?: string;
  testTime?: string; // HH:mm (24h local time)
  courseCode?: string;
  courseName?: string;
  semester?: number | 'all';
  room?: string;
  postedByName?: string;
  postedByRole?: string;
  createdAt?: string;
}

export interface ParsedPortalNotification {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  calendarType: CalendarEventType;
  startDate: string;
  endDate: string;
  testTime?: string;
  expiresAtIso: string;
  courseCode?: string;
  courseName?: string;
  semester: number | 'all';
  room?: string;
  postedByName?: string;
  postedByRole?: string;
  createdAt?: string;
  isExpired: boolean;
}

const META_PREFIX = 'meta:';

/**
 * Formats a Date into local YYYY-MM-DD without UTC offset drift.
 */
export function toLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function encodeNotificationDescription(meta: NotificationMetadata): string {
  const cleanPayload: NotificationMetadata = {
    category: meta.category,
    ...(meta.message?.trim() ? { message: meta.message.trim() } : {}),
    ...(meta.testTime?.trim() ? { testTime: meta.testTime.trim() } : {}),
    ...(meta.courseCode?.trim() ? { courseCode: meta.courseCode.trim() } : {}),
    ...(meta.courseName?.trim() ? { courseName: meta.courseName.trim() } : {}),
    ...(meta.semester !== undefined ? { semester: meta.semester } : { semester: 'all' }),
    ...(meta.room?.trim() ? { room: meta.room.trim() } : {}),
    ...(meta.postedByName?.trim() ? { postedByName: meta.postedByName.trim() } : {}),
    ...(meta.postedByRole?.trim() ? { postedByRole: meta.postedByRole.trim() } : {}),
    createdAt: meta.createdAt || new Date().toISOString(),
  };

  return `${META_PREFIX}${JSON.stringify(cleanPayload)}`;
}

export function decodeNotificationDescription(
  rawDescription: string | undefined,
  calendarType: CalendarEventType
): { meta: NotificationMetadata | null; displayMessage: string } {
  if (!rawDescription) {
    return { meta: null, displayMessage: '' };
  }

  const trimmed = rawDescription.trim();
  if (trimmed.startsWith(META_PREFIX)) {
    const jsonPart = trimmed.slice(META_PREFIX.length);
    try {
      const parsed = JSON.parse(jsonPart) as Partial<NotificationMetadata>;
      const category: NotificationCategory =
        parsed.category === 'test_reminder' || calendarType === 'exam'
          ? 'test_reminder'
          : 'announcement';

      const normalizedMeta: NotificationMetadata = {
        category,
        message: typeof parsed.message === 'string' ? parsed.message : '',
        testTime: typeof parsed.testTime === 'string' ? parsed.testTime : undefined,
        courseCode: typeof parsed.courseCode === 'string' ? parsed.courseCode : undefined,
        courseName: typeof parsed.courseName === 'string' ? parsed.courseName : undefined,
        semester:
          parsed.semester === 'all' || typeof parsed.semester === 'number'
            ? parsed.semester
            : 'all',
        room: typeof parsed.room === 'string' ? parsed.room : undefined,
        postedByName: typeof parsed.postedByName === 'string' ? parsed.postedByName : undefined,
        postedByRole: typeof parsed.postedByRole === 'string' ? parsed.postedByRole : undefined,
        createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : undefined,
      };

      return {
        meta: normalizedMeta,
        displayMessage: normalizedMeta.message || '',
      };
    } catch {
      // Fallback to raw text if malformed
      return { meta: null, displayMessage: rawDescription };
    }
  }

  return { meta: null, displayMessage: rawDescription };
}

function buildLocalDateTime(dateStr: string, timeStr: string, fallbackSeconds = '00'): Date {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : toLocalDateString(new Date());
  const normalizedTime = /^\d{2}:\d{2}$/.test(timeStr) ? `${timeStr}:${fallbackSeconds}` : `23:59:59`;
  const parsed = new Date(`${safeDate}T${normalizedTime}`);
  if (Number.isNaN(parsed.getTime())) {
    return new Date(`${toLocalDateString(new Date())}T23:59:59`);
  }
  return parsed;
}

export function formatTestCountdown(
  startDate: string,
  testTime?: string,
  now: Date = new Date()
): string {
  const target = buildLocalDateTime(startDate, testTime || '23:59', '00');
  const diffMs = target.getTime() - now.getTime();

  if (diffMs <= 0) {
    return 'In progress / ended';
  }

  const diffMinutes = Math.ceil(diffMs / 60000);
  if (diffMinutes < 60) {
    return `Starts in ${diffMinutes}m`;
  }

  const todayStr = toLocalDateString(now);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = toLocalDateString(tomorrow);

  const timeLabel = testTime || 'Scheduled';

  if (startDate === todayStr) {
    const hours = Math.floor(diffMinutes / 60);
    const mins = diffMinutes % 60;
    if (hours < 6) {
      return mins > 0 ? `Starts in ${hours}h ${mins}m` : `Starts in ${hours}h`;
    }
    return `Today at ${timeLabel}`;
  }

  if (startDate === tomorrowStr) {
    return `Tomorrow at ${timeLabel}`;
  }

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfTarget = buildLocalDateTime(startDate, '00:00', '00').getTime();
  const dayDiff = Math.round((startOfTarget - startOfToday) / (1000 * 60 * 60 * 24));
  if (dayDiff > 1) {
    return `In ${dayDiff} days (${timeLabel})`;
  }

  return `${startDate} at ${timeLabel}`;
}

export function parseCalendarNotifications(
  items: AcademicCalendarItem[],
  studentSem?: number,
  now: Date = new Date()
): {
  announcements: ParsedPortalNotification[];
  testReminders: ParsedPortalNotification[];
  allActive: ParsedPortalNotification[];
} {
  const todayStr = toLocalDateString(now);
  const nowMs = now.getTime();

  const announcements: ParsedPortalNotification[] = [];
  const testReminders: ParsedPortalNotification[] = [];

  for (const item of items) {
    if (item.type !== 'event' && item.type !== 'exam') {
      continue;
    }

    const { meta, displayMessage } = decodeNotificationDescription(item.description, item.type);
    const category: NotificationCategory =
      item.type === 'exam' || meta?.category === 'test_reminder' ? 'test_reminder' : 'announcement';

    const semester: number | 'all' = meta?.semester ?? 'all';
    const matchesSemester =
      semester === 'all' ||
      !studentSem ||
      Number(semester) === Number(studentSem);

    if (!matchesSemester) {
      continue;
    }

    const startDate = item.start_date;
    const endDate = item.end_date || item.start_date;

    let expiresAt: Date;
    let isActive = false;

    if (category === 'test_reminder') {
      // Remains active until the test session date & start time passes
      const effectiveTime = meta?.testTime || '23:59';
      expiresAt = buildLocalDateTime(startDate, effectiveTime, '00');
      isActive = nowMs <= expiresAt.getTime();
    } else {
      // General notification remains visible for the entire day(s) until 23:59:59 local time
      expiresAt = buildLocalDateTime(endDate, '23:59', '59');
      isActive = todayStr >= startDate && nowMs <= expiresAt.getTime();
    }

    if (!isActive) {
      continue;
    }

    const parsed: ParsedPortalNotification = {
      id: item.id,
      title: item.title,
      message: displayMessage,
      category,
      calendarType: item.type,
      startDate,
      endDate,
      testTime: meta?.testTime,
      expiresAtIso: expiresAt.toISOString(),
      courseCode: meta?.courseCode,
      courseName: meta?.courseName,
      semester,
      room: meta?.room,
      postedByName: meta?.postedByName,
      postedByRole: meta?.postedByRole,
      createdAt: meta?.createdAt,
      isExpired: !isActive,
    };

    if (category === 'test_reminder') {
      testReminders.push(parsed);
    } else {
      announcements.push(parsed);
    }
  }

  testReminders.sort((a, b) => new Date(a.expiresAtIso).getTime() - new Date(b.expiresAtIso).getTime());
  announcements.sort((a, b) => {
    const aTime = a.createdAt ? new Date(a.createdAt).getTime() : new Date(a.startDate).getTime();
    const bTime = b.createdAt ? new Date(b.createdAt).getTime() : new Date(b.startDate).getTime();
    return bTime - aTime;
  });

  return {
    announcements,
    testReminders,
    allActive: [...testReminders, ...announcements],
  };
}
