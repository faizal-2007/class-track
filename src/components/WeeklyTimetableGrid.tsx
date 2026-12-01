'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AcademicCalendarItem,
  AttendanceRecord,
  AttendanceSession,
  ClassSession,
} from '@/types';
import { getAcademicYearLevelFromSemester, getYearLabelFromLevel } from '@/lib/semesterUtils';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Repeat,
  Radio,
  CheckCircle2,
  Plus,
  Edit3,
  Trash2,
  QrCode,
} from 'lucide-react';

export const DAYS_OF_WEEK = [
  { value: 1, label: 'Monday', short: 'Mon' },
  { value: 2, label: 'Tuesday', short: 'Tue' },
  { value: 3, label: 'Wednesday', short: 'Wed' },
  { value: 4, label: 'Thursday', short: 'Thu' },
  { value: 5, label: 'Friday', short: 'Fri' },
  { value: 6, label: 'Saturday', short: 'Sat' },
  { value: 0, label: 'Sunday', short: 'Sun' },
];

export function formatTimeShort(t: string) {
  return String(t || '').slice(0, 5);
}

export function getMondayOfWeek(baseDate: Date): Date {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

export function toIsoDate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatShortDate(dateStr?: string): string {
  if (!dateStr) return '-';
  const d = new Date(`${dateStr}T00:00:00`);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function getDateForWeekdayInWeek(weekMonday: Date, targetDay: number): Date {
  const offset = targetDay === 0 ? 6 : targetDay - 1;
  const d = new Date(weekMonday);
  d.setDate(weekMonday.getDate() + offset);
  return d;
}

interface WeeklyTimetableGridProps {
  classes: ClassSession[];
  sessions: AttendanceSession[];
  holidays: AcademicCalendarItem[];
  records?: AttendanceRecord[];
  roleView: 'manager' | 'faculty' | 'student';
  onAddSlot?: (dayValue: number, dateStr: string) => void;
  onEditSlot?: (cls: ClassSession) => void;
  onDeleteSlot?: (cls: ClassSession) => void;
  onDeclareHoliday?: (dateStr: string) => void;
  onDeleteHoliday?: (id: string, title: string) => void;
}

export default function WeeklyTimetableGrid({
  classes,
  sessions,
  holidays,
  records = [],
  roleView,
  onAddSlot,
  onEditSlot,
  onDeleteSlot,
  onDeclareHoliday,
  onDeleteHoliday,
}: WeeklyTimetableGridProps) {
  const [weekOffset, setWeekOffset] = useState<number>(0);

  const currentWeekMonday = getMondayOfWeek(new Date());
  currentWeekMonday.setDate(currentWeekMonday.getDate() + weekOffset * 7);
  const currentWeekEnd = new Date(currentWeekMonday);
  currentWeekEnd.setDate(currentWeekMonday.getDate() + 6);
  const todayIso = toIsoDate(new Date());

  const activeDays = DAYS_OF_WEEK.filter(
    (d) => d.value !== 0 || classes.some((c) => c.day_of_week === 0)
  );

  const getClassSessionSummary = (classId: string) => {
    const classSessions = sessions.filter((s) => s.class_id === classId);
    const now = Date.now();
    const liveSession = classSessions.find(
      (s) => s.is_active && new Date(s.expires_at).getTime() > now
    );
    const latestSession = classSessions[0] || null;
    const latestRecords = latestSession
      ? records.filter((r) => r.session_id === latestSession.id)
      : [];
    return {
      totalEngaged: classSessions.length,
      liveSession,
      latestSession,
      latestMarkedCount: latestRecords.length,
    };
  };

  return (
    <div className="space-y-4">
      {/* Week Navigator */}
      <div className="bg-white px-4 py-3 rounded-xl border border-[var(--border-grey)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2.5">
          <Calendar className="w-4 h-4 text-[#1e3a8a]" />
          <div>
            <span className="text-xs font-extrabold text-gray-900">
              Week of {formatShortDate(toIsoDate(currentWeekMonday))} –{' '}
              {formatShortDate(toIsoDate(currentWeekEnd))}
            </span>
            {weekOffset === 0 && (
              <span className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Current Week
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setWeekOffset((w) => w - 1)}
            className="px-3 py-1.5 rounded-lg bg-gray-50 hover:bg-gray-100 border border-gray-200 text-xs font-semibold text-gray-700"
          >
            ← Prev Week
          </button>
          <button
            type="button"
            onClick={() => setWeekOffset(0)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
              weekOffset === 0
                ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                : 'bg-white hover:bg-gray-50 text-[#1e3a8a] border-blue-200'
            }`}
          >
            Today / This Week
          </button>
          <button
            type="button"
            onClick={() => setWeekOffset((w) => w + 1)}
            className="px-3 py-1.5 rounded-lg bg-gray-50 hover:bg-gray-100 border border-gray-200 text-xs font-semibold text-gray-700"
          >
            Next Week →
          </button>
        </div>
      </div>

      {/* Mon - Sat Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {activeDays.map((day) => {
          const dayDate = getDateForWeekdayInWeek(currentWeekMonday, day.value);
          const dayDateStr = toIsoDate(dayDate);
          const isToday = dayDateStr === todayIso;
          const dayDateLabel = dayDate.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
          });
          const dayHoliday = holidays.find(
            (h) => h.start_date <= dayDateStr && dayDateStr <= (h.end_date || h.start_date)
          );

          const dayClasses = classes
            .filter((c) => {
              const clsDay = c.day_of_week ?? new Date(`${c.class_date}T00:00:00`).getDay();
              if (c.is_recurring) {
                return clsDay === day.value;
              }
              return c.class_date === dayDateStr;
            })
            .sort((a, b) =>
              formatTimeShort(a.start_time).localeCompare(formatTimeShort(b.start_time))
            );

          return (
            <div
              key={day.value}
              className={`bg-white rounded-2xl border overflow-hidden shadow-xs flex flex-col ${
                dayHoliday
                  ? 'border-amber-300 ring-1 ring-amber-200'
                  : isToday
                  ? 'border-[#1e3a8a] ring-1 ring-[#1e3a8a]/20'
                  : 'border-[var(--border-grey)]'
              }`}
            >
              <div
                className={`px-4 py-3 border-b flex items-center justify-between ${
                  dayHoliday
                    ? 'bg-amber-50/90 border-amber-200'
                    : isToday
                    ? 'bg-blue-50/70 border-blue-100'
                    : 'bg-gray-50/90 border-gray-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Calendar
                    className={`w-4 h-4 ${dayHoliday ? 'text-amber-700' : 'text-[#1e3a8a]'}`}
                  />
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-800">
                      {day.label}
                    </h3>
                    <span
                      className={`text-[11px] font-bold ${
                        dayHoliday ? 'text-amber-800' : 'text-[#1e3a8a]'
                      }`}
                    >
                      • {dayDateLabel}
                    </span>
                    {isToday && (
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-[#92d40e] text-black">
                        Today
                      </span>
                    )}
                    {dayHoliday && (
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-amber-500 text-white">
                        Holiday
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-blue-100 text-[#1e3a8a]">
                    {dayClasses.length} {dayClasses.length === 1 ? 'Slot' : 'Slots'}
                  </span>
                </div>

                {roleView === 'manager' && (
                  <div className="flex items-center gap-2">
                    {!dayHoliday && onDeclareHoliday && (
                      <button
                        onClick={() => onDeclareHoliday(dayDateStr)}
                        className="text-[10px] font-bold text-amber-700 hover:underline"
                        title={`Declare holiday on ${dayDateLabel}`}
                      >
                        Holiday
                      </button>
                    )}
                    {onAddSlot && (
                      <button
                        onClick={() => onAddSlot(day.value, dayDateStr)}
                        className="text-[11px] font-bold text-[#1e3a8a] hover:underline flex items-center gap-1"
                        title={`Add slot on ${day.label} (${dayDateLabel})`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="p-3.5 space-y-3 flex-1">
                {dayHoliday && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-wider text-amber-700">
                        Declared Institutional Holiday
                      </p>
                      <p className="text-xs font-bold mt-0.5">{dayHoliday.title}</p>
                      {dayHoliday.description && (
                        <p className="text-[11px] text-amber-800 mt-0.5">{dayHoliday.description}</p>
                      )}
                    </div>
                    {roleView === 'manager' && onDeleteHoliday && (
                      <button
                        onClick={() => onDeleteHoliday(dayHoliday.id, dayHoliday.title)}
                        className="p-1 text-amber-600 hover:text-red-600 rounded shrink-0"
                        title="Remove holiday"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}

                {dayClasses.length === 0 ? (
                  <div className="py-8 text-center text-gray-400">
                    <Clock className="w-6 h-6 text-gray-300 mx-auto mb-1.5" />
                    <p className="text-[11px] font-medium">No classes scheduled</p>
                  </div>
                ) : (
                  dayClasses.map((cls) => {
                    const summary = getClassSessionSummary(cls.id);
                    const isLive = Boolean(summary.liveSession);
                    return (
                      <div
                        key={cls.id}
                        className={`p-3.5 rounded-xl border transition-all space-y-2 ${
                          isLive
                            ? 'border-[#92d40e] bg-emerald-50/30 ring-2 ring-[#92d40e]/25'
                            : 'border-gray-200 bg-gray-50/40 hover:border-blue-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-[#1e3a8a]">
                              {cls.course_code || 'COURSE'}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white border border-gray-200 text-gray-700">
                              {cls.academic_year ? `AY ${cls.academic_year} • ` : ''}
                              {getYearLabelFromLevel(getAcademicYearLevelFromSemester(cls.semester))} • Sem {cls.semester || '-'} • {cls.section_name || 'Sec A'}
                            </span>
                          </div>

                          {roleView === 'manager' && (
                            <div className="flex items-center gap-1 shrink-0">
                              {onEditSlot && (
                                <button
                                  onClick={() => onEditSlot(cls)}
                                  className="p-1 text-gray-400 hover:text-[#1e3a8a] rounded"
                                  title="Edit Timetable Slot"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {onDeleteSlot && (
                                <button
                                  onClick={() => onDeleteSlot(cls)}
                                  className="p-1 text-gray-400 hover:text-red-600 rounded"
                                  title="Delete Timetable Slot"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        <div>
                          <h4 className="text-xs font-bold text-gray-900 leading-snug">
                            {cls.course_name || cls.topic || 'Scheduled Lecture'}
                          </h4>
                          <p className="text-[11px] text-gray-600 mt-0.5 flex items-center gap-1">
                            <Users className="w-3 h-3 text-gray-400 shrink-0" />
                            <span className="truncate font-medium">
                              {cls.faculty_name || 'Assigned Faculty'}
                            </span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-gray-500 pt-1 border-t border-gray-100">
                          <span className="font-mono font-bold text-gray-800 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#1e3a8a]" />
                            {formatTimeShort(cls.start_time)} - {formatTimeShort(cls.end_time)}
                          </span>
                          <span className="font-medium text-gray-600 flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-gray-400" />
                            {cls.is_recurring
                              ? `${dayDateLabel} (Weekly)`
                              : formatShortDate(cls.class_date)}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-gray-400" />
                            {cls.room}
                          </span>
                        </div>

                        {/* Live / Engaged Session Status & Role Actions */}
                        {isLive && summary.liveSession ? (
                          <div className="p-2 rounded-lg bg-emerald-600 text-white text-[11px] flex items-center justify-between gap-2">
                            <span className="font-extrabold flex items-center gap-1.5">
                              <Radio className="w-3.5 h-3.5 animate-pulse" />
                              {roleView === 'student'
                                ? 'LIVE SESSION NOW'
                                : `LIVE • PIN ${summary.liveSession.numeric_code}`}
                            </span>
                            {roleView === 'student' ? (
                              <Link
                                href="/student/scan"
                                className="px-2.5 py-0.5 rounded bg-[#92d40e] text-black font-extrabold text-[10px] hover:bg-[#85c20c]"
                              >
                                Scan QR
                              </Link>
                            ) : roleView === 'faculty' ? (
                              <Link
                                href={`/faculty/classes/${cls.id}/session`}
                                className="px-2.5 py-0.5 rounded bg-white text-[#1e3a8a] font-extrabold text-[10px] hover:bg-blue-50"
                              >
                                Open Live QR
                              </Link>
                            ) : (
                              <span className="font-mono font-bold bg-white/20 px-1.5 py-0.5 rounded text-[10px]">
                                {summary.latestMarkedCount} Marked
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            {summary.totalEngaged > 0 && summary.latestSession ? (
                              <span className="text-[10px] font-bold text-[#1e3a8a] flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                                {summary.totalEngaged} Session
                                {summary.totalEngaged > 1 ? 's' : ''} Engaged (Last:{' '}
                                {new Date(summary.latestSession.created_at).toLocaleDateString(
                                  'en-IN',
                                  { day: 'numeric', month: 'short' }
                                )}
                                )
                              </span>
                            ) : (
                              <span className="text-[10px] text-gray-400 flex items-center gap-1">
                                {cls.is_recurring && (
                                  <span className="inline-flex items-center gap-0.5 text-emerald-700 font-semibold">
                                    <Repeat className="w-2.5 h-2.5" /> Weekly
                                  </span>
                                )}
                                <span>• Scheduled</span>
                              </span>
                            )}

                            {roleView === 'faculty' && (
                              <Link
                                href={`/faculty/classes/${cls.id}/session`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#92d40e] text-black font-bold text-[10px] hover:bg-[#85c20c] transition-colors shrink-0"
                              >
                                <QrCode className="w-3 h-3" />
                                <span>Start QR</span>
                              </Link>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
