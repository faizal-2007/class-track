'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/db';
import {
  AcademicCalendarItem,
  AttendanceSession,
  ClassSession,
} from '@/types';
import WeeklyTimetableGrid, { formatShortDate } from '@/components/WeeklyTimetableGrid';
import AcademicYearSemFilter from '@/components/AcademicYearSemFilter';
import {
  collectAcademicBatches,
  getAcademicYearLevelFromSemester,
  getSemestersForAcademicYearLevel,
  getYearLabelFromLevel,
} from '@/lib/semesterUtils';
import {
  ArrowLeft,
  Calendar,
  CalendarRange,
  QrCode,
  RefreshCw,
} from 'lucide-react';

export default function StudentTimetablePage() {
  const { user } = useAuth();
  const [myClasses, setMyClasses] = useState<ClassSession[]>([]);
  const [allClasses, setAllClasses] = useState<ClassSession[]>([]);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [holidays, setHolidays] = useState<AcademicCalendarItem[]>([]);
  const [semesterBoundary, setSemesterBoundary] = useState<AcademicCalendarItem | null>(null);
  const [viewScope, setViewScope] = useState<'mine' | 'all'>('mine');
  const [selectedYearLevel, setSelectedYearLevel] = useState<1 | 2 | 3 | 4>(() =>
    getAcademicYearLevelFromSemester(user?.semester || 3)
  );
  const [selectedSemester, setSelectedSemester] = useState<number>(() => user?.semester || 3);
  const [selectedBatchFilter, setSelectedBatchFilter] = useState<string>(() => user?.academic_year || 'all');
  const [selectedSectionFilter, setSelectedSectionFilter] = useState<string>(() => user?.section_name || 'all');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadData = useCallback(() => {
    if (!user) return;
    setMyClasses(db.getClasses(undefined, user.id));
    setAllClasses(db.getClasses());
    setSessions(db.getSessions());
    setHolidays(db.getCalendar().filter((c) => c.type === 'holiday'));
    setSemesterBoundary(db.getSemesterBoundary());
  }, [user]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await db.syncWithDatabase().catch(() => {});
    loadData();
    setIsRefreshing(false);
  }, [loadData]);

  useEffect(() => {
    loadData();
    void handleRefresh();
    window.addEventListener('classtrack_data_synced', loadData);
    const interval = setInterval(() => {
      void db.syncWithDatabase().then(loadData).catch(() => {});
    }, 6000);
    return () => {
      window.removeEventListener('classtrack_data_synced', loadData);
      clearInterval(interval);
    };
  }, [loadData, handleRefresh]);

  const batchOptions = collectAcademicBatches(
    allClasses.map((c) => c.academic_year),
    [user?.academic_year, db.getCurriculumSettings().academic_year]
  );

  const sectionOptions = Array.from(
    new Set([
      'Section A',
      'Section B',
      ...(user?.section_name ? [user.section_name] : []),
      ...allClasses.map((c) => c.section_name).filter(Boolean) as string[],
    ])
  ).sort();

  const matchesBrowseFilters = (c: ClassSession) => {
    const matchSem = c.semester === selectedSemester;
    const matchBatch = selectedBatchFilter === 'all' || c.academic_year === selectedBatchFilter;
    const matchSec = selectedSectionFilter === 'all' || c.section_name === selectedSectionFilter;
    return matchSem && matchBatch && matchSec;
  };

  const displayedClasses = viewScope === 'mine' ? myClasses : allClasses.filter(matchesBrowseFilters);

  const studentYearLabel =
    user?.year || getYearLabelFromLevel(getAcademicYearLevelFromSemester(user?.semester || 1));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/student"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#1e3a8a] transition-colors mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Student Dashboard</span>
          </Link>
          <h1 className="text-2xl font-black text-[#1e3a8a] tracking-tight">
            Class Timetable &amp; Academic Schedule
          </h1>
          <p className="text-xs text-gray-500">
            View your semester weekly timetable, live faculty attendance sessions, and declared holidays.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => void handleRefresh()}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-gray-200 text-gray-700 font-bold text-xs hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#1e3a8a]' : ''}`} />
            <span>Refresh</span>
          </button>

          <Link
            href="/student/scan"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#92d40e] text-black font-extrabold text-xs hover:bg-[#85c20c] transition-all shadow-md"
          >
            <QrCode className="w-4 h-4" />
            <span>Scan Attendance QR</span>
          </Link>
        </div>
      </div>

      {/* Semester Period & Scope Selector */}
      <div className="bg-white p-4 rounded-xl border border-[var(--border-grey)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2.5 text-xs text-gray-700">
          <CalendarRange className="w-4 h-4 text-[#1e3a8a]" />
          <span>
            {semesterBoundary
              ? `${semesterBoundary.title} (${semesterBoundary.start_date} – ${semesterBoundary.end_date}) • `
              : ''}
            {studentYearLabel} • Sem {user?.semester || 1}
            {user?.academic_year ? ` • Batch AY ${user.academic_year}` : ''}
            {user?.section_name ? ` • ${user.section_name}` : ''}
          </span>
        </div>

        <div className="flex items-center p-1 bg-gray-100 rounded-xl border border-gray-200">
          <button
            type="button"
            onClick={() => setViewScope('mine')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              viewScope === 'mine'
                ? 'bg-[#1e3a8a] text-white shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            My Semester Timetable ({myClasses.length})
          </button>
          <button
            type="button"
            onClick={() => setViewScope('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              viewScope === 'all'
                ? 'bg-[#1e3a8a] text-white shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Browse Year &amp; Section
          </button>
        </div>
      </div>

      {viewScope === 'all' && (
        <AcademicYearSemFilter
          selectedYearLevel={selectedYearLevel}
          selectedSemester={selectedSemester}
          onSelectYearLevel={setSelectedYearLevel}
          onSelectSemester={setSelectedSemester}
          selectedBatch={selectedBatchFilter}
          batchOptions={batchOptions}
          onBatchChange={setSelectedBatchFilter}
          selectedSection={selectedSectionFilter}
          sectionOptions={sectionOptions}
          onSectionChange={setSelectedSectionFilter}
          getYearCount={(lvl) => {
            const [s1, s2] = getSemestersForAcademicYearLevel(lvl);
            return allClasses.filter(
              (c) =>
                (c.semester === s1 || c.semester === s2) &&
                (selectedBatchFilter === 'all' || c.academic_year === selectedBatchFilter) &&
                (selectedSectionFilter === 'all' || c.section_name === selectedSectionFilter)
            ).length;
          }}
          getSemCount={(sem) =>
            allClasses.filter(
              (c) =>
                c.semester === sem &&
                (selectedBatchFilter === 'all' || c.academic_year === selectedBatchFilter) &&
                (selectedSectionFilter === 'all' || c.section_name === selectedSectionFilter)
            ).length
          }
        />
      )}

      {/* Weekly Timetable Grid */}
      <WeeklyTimetableGrid
        classes={displayedClasses}
        sessions={sessions}
        holidays={holidays}
        roleView="student"
      />

      {/* Upcoming / Declared Holidays Card */}
      {holidays.length > 0 && (
        <div className="bg-white rounded-xl border border-[var(--border-grey)] p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
            <Calendar className="w-4 h-4 text-amber-700" />
            <h2 className="text-sm font-bold text-gray-900">
              Declared Holidays ({holidays.length})
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {holidays.map((h) => (
              <div
                key={h.id}
                className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/50"
              >
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-200 text-amber-950">
                    Holiday
                  </span>
                  <span className="text-[11px] font-mono font-bold text-amber-900">
                    {h.start_date === h.end_date || !h.end_date
                      ? formatShortDate(h.start_date)
                      : `${formatShortDate(h.start_date)} – ${formatShortDate(h.end_date)}`}
                  </span>
                </div>
                <p className="text-xs font-bold text-gray-900 mt-1.5">{h.title}</p>
                {h.description && (
                  <p className="text-[11px] text-gray-600 mt-0.5">{h.description}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
