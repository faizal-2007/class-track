'use client';

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { db } from '@/lib/db';
import { Course, Profile } from '@/types';
import {
  Bell,
  CalendarClock,
  Clock,
  Megaphone,
  Plus,
  Trash2,
  X,
  BookOpen,
  MapPin,
  Users,
  CheckCircle2,
} from 'lucide-react';
import {
  encodeNotificationDescription,
  formatTestCountdown,
  NotificationCategory,
  parseCalendarNotifications,
  ParsedPortalNotification,
  toLocalDateString,
} from '@/lib/notifications';

interface PortalNotificationsPanelProps {
  mode: 'manage' | 'student';
  user: Profile;
  defaultTab?: NotificationCategory;
  onUpdated?: () => void;
}

const ROLE_LABELS: Record<string, string> = {
  program_manager: 'Program Manager',
  faculty: 'Faculty',
  hod: 'HOD',
  dean: 'Dean',
  sub_admin: 'Admin',
  admin: 'Admin',
};

export function PortalNotificationsPanel({
  mode,
  user,
  defaultTab = 'announcement',
  onUpdated,
}: PortalNotificationsPanelProps) {
  const [announcements, setAnnouncements] = useState<ParsedPortalNotification[]>([]);
  const [testReminders, setTestReminders] = useState<ParsedPortalNotification[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [now, setNow] = useState<Date>(() => new Date());

  // Composer state (for manage mode)
  const [composerOpen, setComposerOpen] = useState(false);
  const [category, setCategory] = useState<NotificationCategory>(defaultTab);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetDate, setTargetDate] = useState(() => toLocalDateString());
  const [testTime, setTestTime] = useState('10:00');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [targetSemester, setTargetSemester] = useState<string>('all');
  const [room, setRoom] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadNotifications = useCallback(() => {
    const calendarItems = db.getCalendar();
    const studentSem = mode === 'student' ? user.semester : undefined;
    const parsed = parseCalendarNotifications(calendarItems, studentSem, new Date());
    setAnnouncements(parsed.announcements);
    setTestReminders(parsed.testReminders);

    if (mode === 'manage') {
      const allCourses = db.getCourses();
      if (user.role === 'faculty') {
        const mine = allCourses.filter(c => c.assigned_faculty_id === user.id);
        setCourses(mine.length > 0 ? mine : allCourses);
      } else {
        setCourses(allCourses);
      }
    }
  }, [mode, user.id, user.role, user.semester]);

  useEffect(() => {
    loadNotifications();

    const refreshInterval = setInterval(() => {
      setNow(new Date());
      loadNotifications();
    }, 30000);

    const handleSync = () => loadNotifications();
    window.addEventListener('classtrack:notifications-updated', handleSync);
    window.addEventListener('focus', handleSync);

    return () => {
      clearInterval(refreshInterval);
      window.removeEventListener('classtrack:notifications-updated', handleSync);
      window.removeEventListener('focus', handleSync);
    };
  }, [loadNotifications]);

  const selectedCourse = useMemo(
    () => courses.find(c => c.id === selectedCourseId),
    [courses, selectedCourseId]
  );

  const openComposer = (type: NotificationCategory) => {
    setCategory(type);
    setTargetDate(toLocalDateString());
    setTestTime('10:00');
    setTitle('');
    setMessage('');
    setRoom('');
    setSelectedCourseId('');
    setTargetSemester('all');
    setFeedback(null);
    setComposerOpen(true);
  };

  const handleCourseSelect = (courseId: string) => {
    setSelectedCourseId(courseId);
    const found = courses.find(c => c.id === courseId);
    if (found?.semester) {
      setTargetSemester(String(found.semester));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const parsedSemester: number | 'all' =
      targetSemester === 'all' ? 'all' : Number(targetSemester) || 'all';

    const descriptionPayload = encodeNotificationDescription({
      category,
      message: message.trim(),
      testTime: category === 'test_reminder' ? testTime : undefined,
      courseCode: selectedCourse?.code,
      courseName: selectedCourse?.name,
      semester: parsedSemester,
      room: category === 'test_reminder' ? room.trim() : undefined,
      postedByName: user.full_name,
      postedByRole: ROLE_LABELS[user.role] || user.role,
    });

    db.addCalendarEvent({
      title: title.trim(),
      type: category === 'test_reminder' ? 'exam' : 'event',
      start_date: targetDate,
      end_date: targetDate,
      description: descriptionPayload,
    });

    setComposerOpen(false);
    setTitle('');
    setMessage('');
    setRoom('');
    setFeedback(
      category === 'test_reminder'
        ? `Test reminder scheduled until ${targetDate} at ${testTime}.`
        : `Notification posted for all of ${targetDate}.`
    );

    loadNotifications();
    window.dispatchEvent(new Event('classtrack:notifications-updated'));
    onUpdated?.();
  };

  const handleDelete = (id: string) => {
    db.deleteCalendarEvent(id);
    loadNotifications();
    window.dispatchEvent(new Event('classtrack:notifications-updated'));
    onUpdated?.();
  };

  const totalCount = announcements.length + testReminders.length;

  // Student compact empty state
  if (mode === 'student' && totalCount === 0) {
    return (
      <div className="bg-white rounded-xl border border-[var(--border-grey)] px-4 py-3 flex items-center justify-between text-xs text-gray-500">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-slate-100 text-slate-500">
            <Bell className="w-4 h-4" />
          </div>
          <span>No active daily notifications or upcoming test reminders right now.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-[var(--border-grey)] shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-[var(--border-grey)] bg-gradient-to-r from-slate-50 via-white to-blue-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[var(--primary-blue)]/10 text-[var(--primary-blue)]">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[var(--text-dark)]">
                {mode === 'student'
                  ? 'Student Notifications & Test Reminders'
                  : 'Notifications & Test Reminders'}
              </h2>
              {totalCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800">
                  {totalCount} Active
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              {mode === 'student'
                ? 'Daily notices stay visible all day; test reminders stay active until the scheduled test session.'
                : 'Post full-day student notices or schedule test reminders that remain visible until the test session starts.'}
            </p>
          </div>
        </div>

        {mode === 'manage' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openComposer('announcement')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-[var(--primary-blue)] text-white hover:bg-[#1e3a8a] transition-colors shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              Post Notification
            </button>
            <button
              type="button"
              onClick={() => openComposer('test_reminder')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-amber-600 text-white hover:bg-amber-700 transition-colors shadow-sm"
            >
              <CalendarClock className="w-3.5 h-3.5" />
              Schedule Test Reminder
            </button>
          </div>
        )}
      </div>

      {/* Confirmation Toast */}
      {feedback && (
        <div className="mx-5 mt-4 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-emerald-600 hover:text-emerald-800"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Composer Form (Manager & Faculty) */}
      {mode === 'manage' && composerOpen && (
        <form
          onSubmit={handleSubmit}
          className="m-5 p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {category === 'test_reminder' ? (
                <CalendarClock className="w-4 h-4 text-amber-600" />
              ) : (
                <Megaphone className="w-4 h-4 text-[var(--primary-blue)]" />
              )}
              <h3 className="text-sm font-bold text-[var(--text-dark)]">
                {category === 'test_reminder'
                  ? 'Schedule Test / Assessment Reminder'
                  : 'Post Full-Day Student Notification'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="p-1 rounded-md text-gray-400 hover:text-gray-700 hover:bg-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                {category === 'test_reminder' ? 'Test / Quiz Title' : 'Notification Title'} *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder={
                  category === 'test_reminder'
                    ? 'e.g. Internal Assessment 1 — Data Structures'
                    : 'e.g. Lab Submission Deadline Extended'
                }
                className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                {category === 'test_reminder' ? 'Test Date' : 'Active Date (All Day)'} *
              </label>
              <input
                type="date"
                required
                value={targetDate}
                onChange={e => setTargetDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {category === 'test_reminder' ? (
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                  Test Session Time *
                </label>
                <input
                  type="time"
                  required
                  value={testTime}
                  onChange={e => setTestTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            ) : (
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                  Target Semester
                </label>
                <select
                  value={targetSemester}
                  onChange={e => setTargetSemester(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Semesters</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                    <option key={s} value={s}>
                      Semester {s}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {category === 'test_reminder' && (
              <>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                    Subject / Course
                  </label>
                  <select
                    value={selectedCourseId}
                    onChange={e => handleCourseSelect(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">General / Select Subject (Optional)</option>
                    {courses.map(course => (
                      <option key={course.id} value={course.id}>
                        {course.code} — {course.name}
                        {course.semester ? ` (Sem ${course.semester})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                    Target Semester
                  </label>
                  <select
                    value={targetSemester}
                    onChange={e => setTargetSemester(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">All Semesters</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                      <option key={s} value={s}>
                        Semester {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                    Room / Hall
                  </label>
                  <input
                    type="text"
                    value={room}
                    onChange={e => setRoom(e.target.value)}
                    placeholder="e.g. LH-204 / Lab 2"
                    className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </>
            )}

            <div className="md:col-span-2 lg:col-span-4">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                {category === 'test_reminder' ? 'Syllabus / Instructions' : 'Message Details'}
              </label>
              <textarea
                rows={2}
                value={message}
                onChange={e => setMessage(e.target.value)}
                placeholder={
                  category === 'test_reminder'
                    ? 'Topics covered, seating instructions, materials allowed...'
                    : 'Write the announcement details for students...'
                }
                className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <p className="text-[11px] text-gray-500">
              {category === 'test_reminder'
                ? `Reminder will stay active for students until ${targetDate} at ${testTime}.`
                : `Notification will remain visible to students all day on ${targetDate} until 11:59 PM.`}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold text-gray-600 hover:bg-white border border-gray-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`px-4 py-2 rounded-lg text-xs font-bold text-white shadow-sm ${
                  category === 'test_reminder'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-[var(--primary-blue)] hover:bg-[#1e3a8a]'
                }`}
              >
                {category === 'test_reminder' ? 'Publish Test Reminder' : 'Publish Notification'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Active Feeds */}
      <div className="p-5 space-y-5">
        {totalCount === 0 ? (
          <div className="text-center py-6 px-4 rounded-xl border border-dashed border-gray-200 bg-gray-50/60">
            <Bell className="w-7 h-7 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-gray-600">
              No active notifications or upcoming test reminders.
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Use &ldquo;Post Notification&rdquo; for full-day notices or &ldquo;Schedule Test Reminder&rdquo; for upcoming assessments.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Test Reminders Column */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5 text-amber-600" />
                  Upcoming Test Reminders ({testReminders.length})
                </h3>
              </div>

              {testReminders.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-amber-200/80 bg-amber-50/30 text-xs text-amber-700/80">
                  No upcoming tests scheduled right now.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {testReminders.map(item => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/50 hover:bg-amber-50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200/80 text-amber-900">
                              <Clock className="w-3 h-3" />
                              {formatTestCountdown(item.startDate, item.testTime, now)}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white border border-amber-200 text-amber-800 flex items-center gap-1">
                              <Users className="w-2.5 h-2.5" />
                              {item.semester === 'all' ? 'All Semesters' : `Sem ${item.semester}`}
                            </span>
                          </div>
                          <h4 className="text-sm font-bold text-gray-900 leading-snug">
                            {item.title}
                          </h4>
                          {item.courseName && (
                            <p className="text-xs font-semibold text-amber-900 mt-0.5 flex items-center gap-1">
                              <BookOpen className="w-3 h-3 shrink-0" />
                              {item.courseCode ? `${item.courseCode} — ` : ''}
                              {item.courseName}
                            </p>
                          )}
                        </div>

                        {mode === 'manage' && (
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            title="Delete reminder"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {item.message && (
                        <p className="text-xs text-gray-700 mt-2 leading-relaxed">
                          {item.message}
                        </p>
                      )}

                      <div className="mt-2.5 pt-2 border-t border-amber-200/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-900/80">
                        <span className="font-mono">
                          {item.startDate}
                          {item.testTime ? ` • ${item.testTime}` : ''}
                        </span>
                        <div className="flex items-center gap-3">
                          {item.room && (
                            <span className="inline-flex items-center gap-1 font-medium">
                              <MapPin className="w-3 h-3" />
                              {item.room}
                            </span>
                          )}
                          {item.postedByName && (
                            <span>
                              By {item.postedByName}
                              {item.postedByRole ? ` (${item.postedByRole})` : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Full-Day Notifications Column */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                  <Megaphone className="w-3.5 h-3.5 text-[var(--primary-blue)]" />
                  Today&apos;s Notifications ({announcements.length})
                </h3>
              </div>

              {announcements.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-blue-200/80 bg-blue-50/20 text-xs text-blue-800/70">
                  No daily notifications posted for today.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {announcements.map(item => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl border border-blue-200 bg-blue-50/40 hover:bg-blue-50/70 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-900">
                              Active All Day
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white border border-blue-200 text-blue-800 flex items-center gap-1">
                              <Users className="w-2.5 h-2.5" />
                              {item.semester === 'all' ? 'All Semesters' : `Sem ${item.semester}`}
                            </span>
                          </div>
                          <h4 className="text-sm font-bold text-gray-900 leading-snug">
                            {item.title}
                          </h4>
                        </div>

                        {mode === 'manage' && (
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            title="Delete notification"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {item.message && (
                        <p className="text-xs text-gray-700 mt-1.5 leading-relaxed">
                          {item.message}
                        </p>
                      )}

                      <div className="mt-2.5 pt-2 border-t border-blue-200/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-blue-900/80">
                        <span className="font-mono">{item.startDate} (until 11:59 PM)</span>
                        {item.postedByName && (
                          <span>
                            By {item.postedByName}
                            {item.postedByRole ? ` (${item.postedByRole})` : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
