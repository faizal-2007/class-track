'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { useAuth } from '@/context/AuthContext';
import {
  AcademicCalendarItem,
  AttendanceRecord,
  AttendanceSession,
  ClassSession,
  Course,
  Profile,
  Section,
} from '@/types';
import { parseSemesterNumber } from '@/lib/semesterUtils';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Plus,
  MapPin,
  Users,
  Edit3,
  Trash2,
  Repeat,
  Radio,
  CheckCircle2,
  BookOpen,
  X,
  RefreshCw,
  Layers,
  CalendarRange,
  Sparkles,
} from 'lucide-react';

const DAYS_OF_WEEK = [
  { value: 1, label: 'Monday', short: 'Mon' },
  { value: 2, label: 'Tuesday', short: 'Tue' },
  { value: 3, label: 'Wednesday', short: 'Wed' },
  { value: 4, label: 'Thursday', short: 'Thu' },
  { value: 5, label: 'Friday', short: 'Fri' },
  { value: 6, label: 'Saturday', short: 'Sat' },
  { value: 0, label: 'Sunday', short: 'Sun' },
];

const TIME_PRESETS = [
  { label: '09:00 - 10:00', start: '09:00', end: '10:00' },
  { label: '10:00 - 11:00', start: '10:00', end: '11:00' },
  { label: '11:15 - 12:15', start: '11:15', end: '12:15' },
  { label: '12:15 - 13:15', start: '12:15', end: '13:15' },
  { label: '14:00 - 15:00', start: '14:00', end: '15:00' },
  { label: '15:00 - 16:00', start: '15:00', end: '16:00' },
];

function formatTimeShort(t: string) {
  return String(t || '').slice(0, 5);
}

function getMondayOfWeek(baseDate: Date): Date {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function toIsoDate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatShortDate(dateStr?: string): string {
  if (!dateStr) return '-';
  const d = new Date(`${dateStr}T00:00:00`);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function getDateForWeekdayInWeek(weekMonday: Date, targetDay: number): Date {
  const offset = targetDay === 0 ? 6 : targetDay - 1;
  const d = new Date(weekMonday);
  d.setDate(weekMonday.getDate() + offset);
  return d;
}

export default function ManagerTimetablePage() {
  const { user } = useAuth();
  const [classes, setClasses] = useState<ClassSession[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [facultyList, setFacultyList] = useState<Profile[]>([]);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [semesterBoundary, setSemesterBoundary] = useState<AcademicCalendarItem | null>(null);

  // Filters & Week navigation
  const [selectedSemFilter, setSelectedSemFilter] = useState<string>('all');
  const [selectedSectionFilter, setSelectedSectionFilter] = useState<string>('all');
  const [selectedFacultyFilter, setSelectedFacultyFilter] = useState<string>('all');
  const [weekOffset, setWeekOffset] = useState<number>(0);

  // Create / Edit Slot Modal
  const [showSlotModal, setShowSlotModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassSession | null>(null);
  const [slotSemester, setSlotSemester] = useState<number>(3);
  const [slotCourseId, setSlotCourseId] = useState('');
  const [slotSectionName, setSlotSectionName] = useState('Section A');
  const [slotFacultyId, setSlotFacultyId] = useState('');
  const [slotDay, setSlotDay] = useState<number>(1);
  const [slotDate, setSlotDate] = useState<string>(() => toIsoDate(new Date()));
  const [slotStartTime, setSlotStartTime] = useState('09:00');
  const [slotEndTime, setSlotEndTime] = useState('10:00');
  const [slotRoom, setSlotRoom] = useState('LH-101');
  const [slotTopic, setSlotTopic] = useState('');
  const [slotRecurring, setSlotRecurring] = useState(true);
  const [isSavingSlot, setIsSavingSlot] = useState(false);
  const [slotError, setSlotError] = useState('');

  // Semester Period Modal
  const [showPeriodModal, setShowPeriodModal] = useState(false);
  const [periodTitle, setPeriodTitle] = useState('Odd / Even Semester Period (2025-26)');
  const [periodStart, setPeriodStart] = useState('2025-08-01');
  const [periodEnd, setPeriodEnd] = useState('2025-12-31');

  // Holidays state & Modal
  const [holidays, setHolidays] = useState<AcademicCalendarItem[]>([]);
  const [showHolidayModal, setShowHolidayModal] = useState(false);
  const [holidayTitle, setHolidayTitle] = useState('');
  const [holidayStartDate, setHolidayStartDate] = useState(() => toIsoDate(new Date()));
  const [holidayEndDate, setHolidayEndDate] = useState(() => toIsoDate(new Date()));
  const [holidayDesc, setHolidayDesc] = useState('');

  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadLocalState = useCallback(() => {
    const cls = db.getClasses();
    const crs = db.getCourses();
    const secs = db.getSections();
    const fac = db.getProfiles().filter(
      (p) =>
        p.role === 'faculty' ||
        p.role === 'hod' ||
        p.role === 'sub_admin' ||
        p.role === 'program_manager'
    );
    const allSessions = db.getSessions();
    const allRecs = db.getAllRecords();
    const boundary = db.getSemesterBoundary();
    const calHolidays = db.getCalendar().filter((item) => item.type === 'holiday');

    setClasses(cls);
    setCourses(crs);
    setSections(secs);
    setFacultyList(fac);
    setSessions(allSessions);
    setRecords(allRecs);
    setSemesterBoundary(boundary);
    setHolidays(calHolidays);

    if (boundary) {
      setPeriodTitle(boundary.title);
      setPeriodStart(boundary.start_date);
      setPeriodEnd(boundary.end_date);
    }
  }, []);

  const syncAll = useCallback(async () => {
    setIsRefreshing(true);
    await db.syncWithDatabase().catch(() => {});
    loadLocalState();
    setIsRefreshing(false);
  }, [loadLocalState]);

  useEffect(() => {
    loadLocalState();
    void syncAll();
    const handleSync = () => loadLocalState();
    window.addEventListener('classtrack_data_synced', handleSync);
    const interval = setInterval(() => {
      void db.syncWithDatabase().then(loadLocalState).catch(() => {});
    }, 6000);
    return () => {
      window.removeEventListener('classtrack_data_synced', handleSync);
      clearInterval(interval);
    };
  }, [loadLocalState, syncAll]);

  const handleOpenAddSlot = (defaultDay: number = 1) => {
    setEditingClass(null);
    setSlotError('');
    const initSem = selectedSemFilter !== 'all' ? parseInt(selectedSemFilter, 10) : 3;
    setSlotSemester(initSem);

    const semCourses = courses.filter(
      (c) => parseSemesterNumber(c.semester, c.code) === initSem
    );
    const initialCourse = semCourses[0] || courses[0];
    setSlotCourseId(initialCourse?.id || '');
    setSlotFacultyId(initialCourse?.assigned_faculty_id || facultyList[0]?.id || '');
    setSlotSectionName(selectedSectionFilter !== 'all' ? selectedSectionFilter : 'Section A');
    setSlotDay(defaultDay);
    const activeWeekMon = getMondayOfWeek(new Date());
    activeWeekMon.setDate(activeWeekMon.getDate() + weekOffset * 7);
    setSlotDate(toIsoDate(getDateForWeekdayInWeek(activeWeekMon, defaultDay)));
    setSlotStartTime('09:00');
    setSlotEndTime('10:00');
    setSlotRoom('LH-101');
    setSlotTopic(initialCourse?.name || '');
    setSlotRecurring(true);
    setShowSlotModal(true);
  };

  const handleOpenEditSlot = (cls: ClassSession) => {
    setEditingClass(cls);
    setSlotError('');
    const sec = sections.find((s) => s.id === cls.section_id);
    const course = courses.find((c) => c.id === sec?.course_id);
    setSlotSemester(cls.semester || sec?.semester || 3);
    setSlotCourseId(course?.id || '');
    setSlotSectionName(cls.section_name || sec?.name || 'Section A');
    setSlotFacultyId(cls.faculty_id);
    const derivedDay = cls.day_of_week ?? new Date(`${cls.class_date}T00:00:00`).getDay();
    setSlotDay(derivedDay);
    setSlotDate(cls.class_date || toIsoDate(new Date()));
    setSlotStartTime(formatTimeShort(cls.start_time) || '09:00');
    setSlotEndTime(formatTimeShort(cls.end_time) || '10:00');
    setSlotRoom(cls.room || 'LH-101');
    setSlotTopic(cls.topic || '');
    setSlotRecurring(Boolean(cls.is_recurring));
    setShowSlotModal(true);
  };

  const handleCourseSelectChange = (newCourseId: string) => {
    setSlotCourseId(newCourseId);
    const crs = courses.find((c) => c.id === newCourseId);
    if (crs) {
      if (crs.assigned_faculty_id) {
        setSlotFacultyId(crs.assigned_faculty_id);
      }
      if (!editingClass || !slotTopic) {
        setSlotTopic(crs.name);
      }
      const sem = parseSemesterNumber(crs.semester, crs.code);
      if (sem) setSlotSemester(sem);
    }
  };

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setSlotError('');
    if (!slotCourseId || !slotFacultyId || !slotSectionName.trim()) {
      setSlotError('Please select a Subject, Faculty, and Section.');
      return;
    }

    setIsSavingSlot(true);
    try {
      const targetCourse = courses.find((c) => c.id === slotCourseId);
      const effectiveSem = Number(slotSemester) || parseSemesterNumber(targetCourse?.semester, targetCourse?.code) || 1;
      const cleanSecName = slotSectionName.trim();
      const academicYear = db.getCurriculumSettings().academic_year || '2025-26';

      // Ensure matching section exists in both local db & Supabase
      let targetSection = sections.find(
        (s) =>
          s.course_id === slotCourseId &&
          s.name.trim().toLowerCase() === cleanSecName.toLowerCase()
      );

      if (!targetSection) {
        targetSection = db.addSection(slotCourseId, cleanSecName, effectiveSem, academicYear);
        await fetch('/api/db/mutate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'insert',
            table: 'sections',
            data: {
              id: targetSection.id,
              course_id: targetSection.course_id,
              name: targetSection.name,
              semester: targetSection.semester,
              academic_year: targetSection.academic_year,
            },
          }),
        }).catch(() => {});
      }

      // Use selected slot date (or fall back to day_of_week inside active week)
      const classDateStr = slotDate || toIsoDate(new Date());

      if (editingClass) {
        db.updateClass(editingClass.id, {
          section_id: targetSection.id,
          faculty_id: slotFacultyId,
          room: slotRoom.trim() || 'LH-101',
          class_date: classDateStr,
          start_time: slotStartTime,
          end_time: slotEndTime,
          is_recurring: slotRecurring,
          day_of_week: Number(slotDay),
          topic: slotTopic.trim() || targetCourse?.name || 'Lecture Session',
        });

        await fetch('/api/db/mutate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'update',
            table: 'classes',
            data: {
              section_id: targetSection.id,
              faculty_id: slotFacultyId,
              room: slotRoom.trim() || 'LH-101',
              class_date: classDateStr,
              start_time: slotStartTime,
              end_time: slotEndTime,
              is_recurring: slotRecurring,
              day_of_week: Number(slotDay),
              topic: slotTopic.trim() || targetCourse?.name || 'Lecture Session',
            },
            id: editingClass.id,
          }),
        }).catch(() => {});
      } else {
        const newCls = db.addClass({
          section_id: targetSection.id,
          faculty_id: slotFacultyId,
          room: slotRoom.trim() || 'LH-101',
          class_date: classDateStr,
          start_time: slotStartTime,
          end_time: slotEndTime,
          is_recurring: slotRecurring,
          day_of_week: Number(slotDay),
          topic: slotTopic.trim() || targetCourse?.name || 'Lecture Session',
        });

        await fetch('/api/db/mutate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'insert',
            table: 'classes',
            data: {
              id: newCls.id,
              section_id: newCls.section_id,
              faculty_id: newCls.faculty_id,
              room: newCls.room,
              class_date: newCls.class_date,
              start_time: newCls.start_time,
              end_time: newCls.end_time,
              is_recurring: newCls.is_recurring,
              day_of_week: newCls.day_of_week,
              topic: newCls.topic || null,
            },
          }),
        }).catch(() => {});
      }

      setShowSlotModal(false);
      await syncAll();
    } catch (err: any) {
      setSlotError(err?.message || 'Failed to save timetable slot.');
    } finally {
      setIsSavingSlot(false);
    }
  };

  const handleDeleteSlot = async (cls: ClassSession) => {
    if (!confirm(`Remove "${cls.course_code} - ${cls.course_name}" from the timetable?`)) return;
    db.deleteClass(cls.id);
    await fetch('/api/db/mutate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete', table: 'classes', id: cls.id }),
    }).catch(() => {});
    await syncAll();
  };

  const handleSaveSemesterPeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    const saved = db.saveSemesterBoundary({
      title: periodTitle.trim() || 'Active Semester Period',
      start_date: periodStart,
      end_date: periodEnd,
      description: 'Timetable and faculty attendance sessions remain active for this semester period.',
    });
    setSemesterBoundary(saved);
    setShowPeriodModal(false);
  };

  const handleOpenDeclareHoliday = (defaultDate?: string) => {
    const d = defaultDate || toIsoDate(new Date());
    setHolidayTitle('');
    setHolidayStartDate(d);
    setHolidayEndDate(d);
    setHolidayDesc('');
    setShowHolidayModal(true);
  };

  const handleDeclareHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayTitle.trim() || !holidayStartDate) return;
    db.addCalendarEvent({
      title: holidayTitle.trim(),
      type: 'holiday',
      start_date: holidayStartDate,
      end_date: holidayEndDate || holidayStartDate,
      description: holidayDesc.trim() || undefined,
    });
    setShowHolidayModal(false);
    setHolidayTitle('');
    setHolidayDesc('');
    loadLocalState();
  };

  const handleDeleteHoliday = (id: string, title: string) => {
    if (!confirm(`Remove declared holiday "${title}"?`)) return;
    db.deleteCalendarEvent(id);
    loadLocalState();
  };

  // Available section filter values
  const distinctSections = Array.from(
    new Set(classes.map((c) => c.section_name).filter(Boolean) as string[])
  ).sort();

  const filteredClasses = classes.filter((c) => {
    const matchSem = selectedSemFilter === 'all' || c.semester === parseInt(selectedSemFilter, 10);
    const matchSec = selectedSectionFilter === 'all' || c.section_name === selectedSectionFilter;
    const matchFac = selectedFacultyFilter === 'all' || c.faculty_id === selectedFacultyFilter;
    return matchSem && matchSec && matchFac;
  });

  // Helper: inspect engaged sessions for a class slot across the semester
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

  // Filter engaged sessions for the bottom Semester Ledger
  const filteredSessions = sessions.filter((s) => {
    const cls = classes.find((c) => c.id === s.class_id);
    if (!cls) return false;
    const matchSem = selectedSemFilter === 'all' || cls.semester === parseInt(selectedSemFilter, 10);
    const matchSec = selectedSectionFilter === 'all' || cls.section_name === selectedSectionFilter;
    const matchFac = selectedFacultyFilter === 'all' || cls.faculty_id === selectedFacultyFilter;
    return matchSem && matchSec && matchFac;
  });

  const liveSessionsCount = sessions.filter(
    (s) => s.is_active && new Date(s.expires_at).getTime() > Date.now()
  ).length;

  const modalCourses = courses.filter((c) => {
    const sem = parseSemesterNumber(c.semester, c.code);
    return sem === slotSemester;
  });
  const effectiveModalCourses = modalCourses.length > 0 ? modalCourses : courses;

  const currentWeekMonday = getMondayOfWeek(new Date());
  currentWeekMonday.setDate(currentWeekMonday.getDate() + weekOffset * 7);
  const currentWeekEnd = new Date(currentWeekMonday);
  currentWeekEnd.setDate(currentWeekMonday.getDate() + 6);
  const todayIso = toIsoDate(new Date());

  const activeDays = DAYS_OF_WEEK.filter((d) => d.value !== 0 || classes.some((c) => c.day_of_week === 0));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/manager"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#1e3a8a] transition-colors mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Manager Hub</span>
          </Link>
          <h1 className="text-2xl font-black text-[#1e3a8a] tracking-tight">
            Academic Timetable &amp; Engaged Sessions
          </h1>
          <p className="text-xs text-gray-500">
            Schedule weekly semester timetables for sections &amp; faculty, and monitor live and historical sessions engaged across the entire semester.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => void syncAll()}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-gray-200 text-gray-700 font-bold text-xs hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#1e3a8a]' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={() => handleOpenDeclareHoliday()}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 font-bold text-xs hover:bg-amber-100 transition-colors shadow-2xs"
          >
            <Calendar className="w-4 h-4 text-amber-700" />
            <span>Declare Holiday</span>
          </button>

          <button
            onClick={() => setShowPeriodModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-blue-200 text-[#1e3a8a] font-bold text-xs hover:bg-blue-50 transition-colors shadow-2xs"
          >
            <CalendarRange className="w-4 h-4" />
            <span>Semester Period</span>
          </button>

          <button
            onClick={() => handleOpenAddSlot(1)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#92d40e] text-black font-extrabold text-xs hover:bg-[#85c20c] transition-all shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>Add Timetable Slot</span>
          </button>
        </div>
      </div>

      {/* Semester Period & Live Overview Strip */}
      <div className="bg-gradient-to-r from-[#1e3a8a] via-[#1e40af] to-[#0d9488] text-white rounded-2xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-[#92d40e] text-black">
              Semester Persistence Active
            </span>
            {liveSessionsCount > 0 && (
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase px-2 py-0.5 rounded bg-emerald-400/20 text-emerald-100 border border-emerald-300/40 animate-pulse">
                <Radio className="w-3 h-3" /> {liveSessionsCount} Live Session{liveSessionsCount > 1 ? 's' : ''} Now
              </span>
            )}
          </div>
          <h2 className="text-base font-bold">
            {semesterBoundary ? semesterBoundary.title : 'Academic Semester Timetable Period (2025-26)'}
          </h2>
          <p className="text-xs text-blue-100">
            {semesterBoundary
              ? `Active Window: ${semesterBoundary.start_date} to ${semesterBoundary.end_date} • Timetable slots & faculty engaged sessions are retained across the full semester.`
              : 'Configure semester start and end dates using "Semester Period" — all scheduled slots and engaged faculty sessions persist in Supabase across the semester.'}
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0 bg-white/10 px-4 py-2.5 rounded-xl border border-white/15">
          <div className="text-center">
            <p className="text-[10px] text-blue-100 uppercase font-bold">Timetable Slots</p>
            <p className="text-xl font-black">{classes.length}</p>
          </div>
          <div className="h-8 w-px bg-white/20"></div>
          <div className="text-center">
            <p className="text-[10px] text-blue-100 uppercase font-bold">Engaged Sessions</p>
            <p className="text-xl font-black text-[#92d40e]">{sessions.length}</p>
          </div>
        </div>
      </div>

      {/* Filters Row */}
      <div className="bg-white p-4 rounded-xl border border-[var(--border-grey)] space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Semester Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <span className="text-[11px] font-bold text-gray-500 whitespace-nowrap mr-1 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-[#1e3a8a]" />
              <span>Semester:</span>
            </span>
            <button
              onClick={() => setSelectedSemFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                selectedSemFilter === 'all'
                  ? 'bg-[#1e3a8a] text-white shadow-xs'
                  : 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100'
              }`}
            >
              All Sem ({classes.length})
            </button>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
              const count = classes.filter((c) => c.semester === sem).length;
              return (
                <button
                  key={sem}
                  onClick={() => setSelectedSemFilter(String(sem))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                    selectedSemFilter === String(sem)
                      ? 'bg-[#1e3a8a] text-white shadow-xs'
                      : 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  Sem {sem} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedSectionFilter}
              onChange={(e) => setSelectedSectionFilter(e.target.value)}
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-hidden focus:border-[#1e3a8a]"
            >
              <option value="all">All Sections</option>
              {distinctSections.map((secName) => (
                <option key={secName} value={secName}>
                  {secName}
                </option>
              ))}
            </select>

            <select
              value={selectedFacultyFilter}
              onChange={(e) => setSelectedFacultyFilter(e.target.value)}
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-hidden focus:border-[#1e3a8a]"
            >
              <option value="all">All Faculty</option>
              {facultyList.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.full_name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Week Navigator Banner */}
      <div className="bg-white px-4 py-3 rounded-xl border border-[var(--border-grey)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2.5">
          <Calendar className="w-4 h-4 text-[#1e3a8a]" />
          <div>
            <span className="text-xs font-extrabold text-gray-900">
              Week of {formatShortDate(toIsoDate(currentWeekMonday))} – {formatShortDate(toIsoDate(currentWeekEnd))}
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

      {/* Weekly Timetable Grid (Mon - Sat) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {activeDays.map((day) => {
          const dayDate = getDateForWeekdayInWeek(currentWeekMonday, day.value);
          const dayDateStr = toIsoDate(dayDate);
          const isToday = dayDateStr === todayIso;
          const dayDateLabel = dayDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
          const dayHoliday = holidays.find(
            (h) => h.start_date <= dayDateStr && dayDateStr <= (h.end_date || h.start_date)
          );

          const dayClasses = filteredClasses
            .filter((c) => {
              const clsDay = c.day_of_week ?? new Date(`${c.class_date}T00:00:00`).getDay();
              if (c.is_recurring) {
                return clsDay === day.value;
              }
              return c.class_date === dayDateStr;
            })
            .sort((a, b) => formatTimeShort(a.start_time).localeCompare(formatTimeShort(b.start_time)));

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
              <div className={`px-4 py-3 border-b flex items-center justify-between ${
                dayHoliday
                  ? 'bg-amber-50/90 border-amber-200'
                  : isToday
                  ? 'bg-blue-50/70 border-blue-100'
                  : 'bg-gray-50/90 border-gray-100'
              }`}>
                <div className="flex items-center gap-2">
                  <Calendar className={`w-4 h-4 ${dayHoliday ? 'text-amber-700' : 'text-[#1e3a8a]'}`} />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-800">
                        {day.label}
                      </h3>
                      <span className={`text-[11px] font-bold ${dayHoliday ? 'text-amber-800' : 'text-[#1e3a8a]'}`}>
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
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-blue-100 text-[#1e3a8a]">
                    {dayClasses.length} {dayClasses.length === 1 ? 'Slot' : 'Slots'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {!dayHoliday && (
                    <button
                      onClick={() => handleOpenDeclareHoliday(dayDateStr)}
                      className="text-[10px] font-bold text-amber-700 hover:underline"
                      title={`Declare holiday on ${dayDateLabel}`}
                    >
                      Holiday
                    </button>
                  )}
                  <button
                    onClick={() => {
                      handleOpenAddSlot(day.value);
                      setSlotDate(dayDateStr);
                    }}
                    className="text-[11px] font-bold text-[#1e3a8a] hover:underline flex items-center gap-1"
                    title={`Add slot on ${day.label} (${dayDateLabel})`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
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
                    <button
                      onClick={() => handleDeleteHoliday(dayHoliday.id, dayHoliday.title)}
                      className="p-1 text-amber-600 hover:text-red-600 rounded shrink-0"
                      title="Remove holiday"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
                        {/* Top row: Code, Sem, Time, Actions */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-[#1e3a8a]">
                              {cls.course_code || 'COURSE'}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white border border-gray-200 text-gray-700">
                              Sem {cls.semester || '-'} • {cls.section_name || 'Sec A'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => handleOpenEditSlot(cls)}
                              className="p-1 text-gray-400 hover:text-[#1e3a8a] rounded"
                              title="Edit Timetable Slot"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteSlot(cls)}
                              className="p-1 text-gray-400 hover:text-red-600 rounded"
                              title="Delete Timetable Slot"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Subject & Faculty */}
                        <div>
                          <h4 className="text-xs font-bold text-gray-900 leading-snug">
                            {cls.course_name || cls.topic || 'Scheduled Lecture'}
                          </h4>
                          <p className="text-[11px] text-gray-600 mt-0.5 flex items-center gap-1">
                            <Users className="w-3 h-3 text-gray-400 shrink-0" />
                            <span className="truncate font-medium">{cls.faculty_name || 'Assigned Faculty'}</span>
                          </p>
                        </div>

                        {/* Date, Time & Room */}
                        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-gray-500 pt-1 border-t border-gray-100">
                          <span className="font-mono font-bold text-gray-800 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#1e3a8a]" />
                            {formatTimeShort(cls.start_time)} - {formatTimeShort(cls.end_time)}
                          </span>
                          <span className="font-medium text-gray-600 flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-gray-400" />
                            {cls.is_recurring ? `${dayDateLabel} (Weekly)` : formatShortDate(cls.class_date)}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-gray-400" />
                            {cls.room}
                          </span>
                        </div>

                        {/* Engaged Session Indicator inside Timetable Card */}
                        {isLive && summary.liveSession ? (
                          <div className="p-2 rounded-lg bg-emerald-600 text-white text-[11px] flex items-center justify-between gap-2">
                            <span className="font-extrabold flex items-center gap-1.5">
                              <Radio className="w-3.5 h-3.5 animate-pulse" />
                              LIVE SESSION • PIN {summary.liveSession.numeric_code}
                            </span>
                            <span className="font-mono font-bold bg-white/20 px-1.5 py-0.5 rounded text-[10px]">
                              {summary.latestMarkedCount} Marked
                            </span>
                          </div>
                        ) : summary.totalEngaged > 0 && summary.latestSession ? (
                          <div className="p-2 rounded-lg bg-blue-50 border border-blue-100 text-[10px] text-[#1e3a8a] flex items-center justify-between gap-2">
                            <span className="font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                              {summary.totalEngaged} Session{summary.totalEngaged > 1 ? 's' : ''} Engaged
                            </span>
                            <span className="text-gray-600 font-medium truncate">
                              Last: {new Date(summary.latestSession.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} ({summary.latestMarkedCount} marked)
                            </span>
                          </div>
                        ) : (
                          <div className="text-[10px] text-gray-400 flex items-center justify-between pt-0.5">
                            <span>Awaiting faculty session</span>
                            {cls.is_recurring && (
                              <span className="inline-flex items-center gap-0.5 text-emerald-700 font-semibold">
                                <Repeat className="w-2.5 h-2.5" /> Weekly
                              </span>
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

      {/* Declared Holidays Summary */}
      <div className="bg-white rounded-xl border border-[var(--border-grey)] p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-amber-50 text-amber-700">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-900">
                Declared Holidays ({holidays.length})
              </h2>
              <p className="text-[11px] text-gray-500">
                Holidays declared by the Program Manager are shown on the timetable and across faculty and student portals.
              </p>
            </div>
          </div>
          <button
            onClick={() => handleOpenDeclareHoliday()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Declare Holiday</span>
          </button>
        </div>

        {holidays.length === 0 ? (
          <p className="text-xs text-gray-400 py-3 text-center">
            No holidays declared for this semester yet.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {holidays.map((h) => (
              <div
                key={h.id}
                className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/50 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-200 text-amber-950">
                      Holiday
                    </span>
                    <span className="text-[11px] font-mono font-bold text-amber-900">
                      {h.start_date === h.end_date || !h.end_date
                        ? formatShortDate(h.start_date)
                        : `${formatShortDate(h.start_date)} – ${formatShortDate(h.end_date)}`}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-gray-900 mt-1.5 truncate">{h.title}</p>
                  {h.description && (
                    <p className="text-[11px] text-gray-600 mt-0.5 line-clamp-2">{h.description}</p>
                  )}
                </div>
                <button
                  onClick={() => handleDeleteHoliday(h.id, h.title)}
                  className="p-1 text-gray-400 hover:text-red-600 rounded shrink-0"
                  title="Remove declared holiday"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Engaged Faculty Sessions Ledger Across Entire Semester Period */}
      <div className="bg-white rounded-xl border border-[var(--border-grey)] overflow-hidden shadow-xs">
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-gray-50/60">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#1e3a8a]" />
            <div>
              <h2 className="text-sm font-bold text-gray-900">
                Faculty Engaged Sessions History ({filteredSessions.length})
              </h2>
              <p className="text-[11px] text-gray-500">
                Every live or completed session engaged by faculty is automatically mapped to the timetable and preserved for the entire semester period.
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Engaged Date &amp; Time</th>
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4">Faculty</th>
                <th className="py-3 px-4">Timetable Slot</th>
                <th className="py-3 px-4">Sem &amp; Section</th>
                <th className="py-3 px-4 text-center">Session PIN</th>
                <th className="py-3 px-4 text-center">Marked</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredSessions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-gray-500">
                    <BookOpen className="w-7 h-7 text-gray-300 mx-auto mb-2" />
                    <p className="font-semibold text-xs text-gray-700">No faculty sessions engaged yet</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Once a faculty starts an attendance QR session, it will appear in both the weekly timetable and this semester ledger.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredSessions.map((sess) => {
                  const cls = classes.find((c) => c.id === sess.class_id);
                  const isLive = sess.is_active && new Date(sess.expires_at).getTime() > Date.now();
                  const sessionRecs = records.filter((r) => r.session_id === sess.id);
                  const dayObj = DAYS_OF_WEEK.find(
                    (d) => d.value === (cls?.day_of_week ?? new Date(sess.created_at).getDay())
                  );

                  return (
                    <tr key={sess.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono text-gray-700 whitespace-nowrap">
                        {new Date(sess.created_at).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-[#1e3a8a] mr-1.5">
                          {cls?.course_code || '-'}
                        </span>
                        <span className="font-semibold text-gray-900">
                          {cls?.course_name || cls?.topic || 'Lecture'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-medium text-gray-800">
                        {cls?.faculty_name || 'Faculty'}
                      </td>
                      <td className="py-3 px-4 text-gray-600 whitespace-nowrap">
                        {dayObj?.short || '-'} • {cls ? `${formatTimeShort(cls.start_time)}-${formatTimeShort(cls.end_time)}` : '-'} ({cls?.room || '-'})
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#1e3a8a] font-bold text-[10px]">
                          Sem {cls?.semester || '-'} • {cls?.section_name || 'Section A'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-gray-800">
                        {sess.numeric_code}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-gray-900">
                        {sessionRecs.length}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {isLive ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 animate-pulse">
                            <Radio className="w-3 h-3" /> Live Now
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-700">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Engaged
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Timetable Slot Modal */}
      {showSlotModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-gray-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  {editingClass ? 'Edit Timetable Slot' : 'Add Timetable Slot'}
                </h3>
                <p className="text-xs text-gray-500">
                  Schedule recurring weekly lectures for the semester period.
                </p>
              </div>
              <button onClick={() => setShowSlotModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSlot} className="space-y-4">
              {slotError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                  {slotError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Semester (1 - 8)
                  </label>
                  <select
                    value={slotSemester}
                    onChange={(e) => {
                      const nextSem = Number(e.target.value);
                      setSlotSemester(nextSem);
                      const firstMatch = courses.find(
                        (c) => parseSemesterNumber(c.semester, c.code) === nextSem
                      );
                      if (firstMatch) handleCourseSelectChange(firstMatch.id);
                    }}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <option key={s} value={s}>
                        Semester {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Section
                  </label>
                  <input
                    type="text"
                    required
                    value={slotSectionName}
                    onChange={(e) => setSlotSectionName(e.target.value)}
                    placeholder="Section A"
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Subject / Course
                </label>
                <select
                  required
                  value={slotCourseId}
                  onChange={(e) => handleCourseSelectChange(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                >
                  <option value="">-- Select Subject --</option>
                  {effectiveModalCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.name} (Sem {parseSemesterNumber(c.semester, c.code)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Assigned Faculty
                </label>
                <select
                  required
                  value={slotFacultyId}
                  onChange={(e) => setSlotFacultyId(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                >
                  <option value="">-- Select Faculty --</option>
                  {facultyList.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.full_name} {f.usn_faculty_id ? `(${f.usn_faculty_id})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={slotDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSlotDate(val);
                      if (val) {
                        const d = new Date(`${val}T00:00:00`);
                        if (!isNaN(d.getTime())) setSlotDay(d.getDay());
                      }
                    }}
                    className="w-full text-xs px-2.5 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Day of Week
                  </label>
                  <select
                    value={slotDay}
                    onChange={(e) => {
                      const nextDay = Number(e.target.value);
                      setSlotDay(nextDay);
                      const matchedDate = getDateForWeekdayInWeek(currentWeekMonday, nextDay);
                      setSlotDate(toIsoDate(matchedDate));
                    }}
                    className="w-full text-xs px-2.5 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  >
                    {DAYS_OF_WEEK.map((d) => (
                      <option key={d.value} value={d.value}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Room / Lab
                  </label>
                  <input
                    type="text"
                    required
                    value={slotRoom}
                    onChange={(e) => setSlotRoom(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-gray-700">Time Slot</span>
                  <div className="flex flex-wrap gap-1">
                    {TIME_PRESETS.slice(0, 4).map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setSlotStartTime(p.start);
                          setSlotEndTime(p.end);
                        }}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-[#1e3a8a] font-semibold hover:bg-blue-100"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="time"
                    required
                    value={slotStartTime}
                    onChange={(e) => setSlotStartTime(e.target.value)}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300"
                  />
                  <input
                    type="time"
                    required
                    value={slotEndTime}
                    onChange={(e) => setSlotEndTime(e.target.value)}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Topic / Remarks (Optional)
                </label>
                <input
                  type="text"
                  value={slotTopic}
                  onChange={(e) => setSlotTopic(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={slotRecurring}
                  onChange={(e) => setSlotRecurring(e.target.checked)}
                  className="rounded text-[#1e3a8a]"
                />
                <span className="text-xs text-gray-700 font-medium">
                  Repeat weekly across the entire semester period
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowSlotModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingSlot}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-xs disabled:opacity-50"
                >
                  {isSavingSlot ? 'Saving...' : editingClass ? 'Save Slot Changes' : 'Add to Timetable'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Semester Period Configuration Modal */}
      {showPeriodModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
              <div className="flex items-center gap-2">
                <CalendarRange className="w-5 h-5 text-[#1e3a8a]" />
                <h3 className="text-base font-bold text-gray-900">Configure Semester Period</h3>
              </div>
              <button onClick={() => setShowPeriodModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSemesterPeriod} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Semester Title
                </label>
                <input
                  type="text"
                  required
                  value={periodTitle}
                  onChange={(e) => setPeriodTitle(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Semester Start Date
                  </label>
                  <input
                    type="date"
                    required
                    value={periodStart}
                    onChange={(e) => setPeriodStart(e.target.value)}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Semester End Date
                  </label>
                  <input
                    type="date"
                    required
                    value={periodEnd}
                    onChange={(e) => setPeriodEnd(e.target.value)}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300"
                  />
                </div>
              </div>

              <p className="text-[11px] text-gray-500 bg-blue-50/60 p-3 rounded-lg border border-blue-100">
                All timetable entries and engaged faculty session history remain saved in Supabase across the full semester window.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPeriodModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-xs"
                >
                  Save Semester Period
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Declare Holiday Modal */}
      {showHolidayModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-amber-50 text-amber-700">
                  <Calendar className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-gray-900">Declare Institutional Holiday</h3>
              </div>
              <button onClick={() => setShowHolidayModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleDeclareHoliday} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Holiday Name / Occasion
                </label>
                <input
                  type="text"
                  required
                  value={holidayTitle}
                  onChange={(e) => setHolidayTitle(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    required
                    value={holidayStartDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setHolidayStartDate(val);
                      if (!holidayEndDate || holidayEndDate < val) {
                        setHolidayEndDate(val);
                      }
                    }}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    required
                    value={holidayEndDate}
                    min={holidayStartDate}
                    onChange={(e) => setHolidayEndDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Notice / Remarks (Optional)
                </label>
                <textarea
                  rows={2}
                  value={holidayDesc}
                  onChange={(e) => setHolidayDesc(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowHolidayModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-black bg-[#92d40e] hover:bg-[#85c20c] rounded-lg shadow-xs"
                >
                  Declare Holiday
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
