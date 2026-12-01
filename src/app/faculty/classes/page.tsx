'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/db';
import { ClassSession, Section, AttendanceSession, AcademicCalendarItem } from '@/types';
import WeeklyTimetableGrid from '@/components/WeeklyTimetableGrid';
import AcademicYearSemFilter from '@/components/AcademicYearSemFilter';
import {
  collectAcademicBatches,
  getSemestersForAcademicYearLevel,
} from '@/lib/semesterUtils';
import { 
  ArrowLeft, 
  Plus, 
  Clock, 
  MapPin, 
  Calendar, 
  Repeat, 
  QrCode,
  Radio,
  CheckCircle2
} from 'lucide-react';

export default function FacultyClassesPage() {
  const { user } = useAuth();
  const [classes, setClasses] = useState<ClassSession[]>([]);
  const [allClasses, setAllClasses] = useState<ClassSession[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [holidays, setHolidays] = useState<AcademicCalendarItem[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [viewScope, setViewScope] = useState<'mine' | 'all'>('mine');
  const [selectedYearLevel, setSelectedYearLevel] = useState<1 | 2 | 3 | 4>(2);
  const [selectedSemester, setSelectedSemester] = useState<number>(3);
  const [selectedBatchFilter, setSelectedBatchFilter] = useState<string>('all');
  const [selectedSectionFilter, setSelectedSectionFilter] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states
  const [sectionId, setSectionId] = useState('');
  const [room, setRoom] = useState('LH-302');
  const [classDate, setClassDate] = useState('');
  const [startTime, setStartTime] = useState('09:30');
  const [endTime, setEndTime] = useState('10:30');
  const [isRecurring, setIsRecurring] = useState(true);
  const [topic, setTopic] = useState('');

  const refreshSchedule = React.useCallback(() => {
    if (!user) return;
    setClasses(db.getClasses(user.id));
    setAllClasses(db.getClasses());
    const allSections = db.getSections();
    setSections(allSections);
    setSessions(db.getSessions());
    setHolidays(db.getCalendar().filter((c) => c.type === 'holiday'));
    if (allSections.length > 0 && !sectionId) setSectionId(allSections[0].id);
  }, [user, sectionId]);

  useEffect(() => {
    setClassDate(new Date().toISOString().split('T')[0]);
    refreshSchedule();
    void db.syncWithDatabase().then(refreshSchedule).catch(() => {});
    window.addEventListener('classtrack_data_synced', refreshSchedule);
    return () => window.removeEventListener('classtrack_data_synced', refreshSchedule);
  }, [refreshSchedule]);

  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !sectionId) return;

    db.addClass({
      section_id: sectionId,
      faculty_id: user.id,
      room,
      class_date: classDate,
      start_time: startTime,
      end_time: endTime,
      is_recurring: isRecurring,
      day_of_week: new Date(classDate).getDay(),
      topic,
    });

    setClasses(db.getClasses(user.id));
    setShowAddModal(false);
    setTopic('');
  };

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const batchOptions = collectAcademicBatches(
    allClasses.map((c) => c.academic_year),
    sections.map((s) => s.academic_year),
    [db.getCurriculumSettings().academic_year]
  );

  const sectionOptions = Array.from(
    new Set([
      'Section A',
      'Section B',
      ...allClasses.map((c) => c.section_name).filter(Boolean) as string[],
      ...sections.map((s) => s.name).filter(Boolean),
    ])
  ).sort();

  const matchesScopeFilters = (c: ClassSession) => {
    const matchSem = c.semester === selectedSemester;
    const matchBatch = selectedBatchFilter === 'all' || c.academic_year === selectedBatchFilter;
    const matchSec = selectedSectionFilter === 'all' || c.section_name === selectedSectionFilter;
    return matchSem && matchBatch && matchSec;
  };

  const displayedClasses =
    viewScope === 'mine'
      ? classes.filter(
          (c) =>
            (selectedBatchFilter === 'all' || c.academic_year === selectedBatchFilter) &&
            (selectedSectionFilter === 'all' || c.section_name === selectedSectionFilter)
        )
      : allClasses.filter(matchesScopeFilters);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/faculty"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#1e3a8a] transition-colors mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Faculty Home</span>
          </Link>
          <h1 className="text-2xl font-black text-[#1e3a8a] tracking-tight">
            Class &amp; Timetable Management
          </h1>
          <p className="text-xs text-gray-500">
            Configure weekly recurring class schedules, room allocations, and syllabus topics.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1e3a8a] text-white text-xs font-bold hover:bg-blue-900 transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Schedule New Class</span>
        </button>
      </div>

      {/* View Scope & Display Mode Toggle */}
      <div className="bg-white p-3.5 rounded-xl border border-[var(--border-grey)] flex flex-wrap items-center justify-between gap-3 shadow-xs">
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
            My Timetable ({classes.length})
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
            All Department Timetable ({allClasses.length})
          </button>
        </div>

        <div className="flex items-center p-1 bg-gray-100 rounded-xl border border-gray-200">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'grid'
                ? 'bg-white text-[#1e3a8a] shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Weekly Grid
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'list'
                ? 'bg-white text-[#1e3a8a] shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            List View
          </button>
        </div>
      </div>

      {/* Year (4 Academic Years × 2 Semesters each) + Batch AY & Section Filter */}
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

      {viewMode === 'grid' ? (
        <WeeklyTimetableGrid
          classes={displayedClasses}
          sessions={sessions}
          holidays={holidays}
          roleView="faculty"
        />
      ) : (
        /* Class list */
        <div className="bg-white rounded-xl border border-[var(--border-grey)] overflow-hidden shadow-xs">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-xs font-extrabold text-gray-700 uppercase tracking-wider">
              {viewScope === 'mine' ? 'Assigned Teaching Schedule' : `Year ${selectedYearLevel} • Sem ${selectedSemester} Timetable`} ({displayedClasses.length} Lectures)
            </h2>
          </div>

          <div className="divide-y divide-gray-100">
            {displayedClasses.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-500">
                No timetable lectures scheduled yet. Classes added by the Program Manager will appear here automatically.
              </div>
            ) : (
              displayedClasses.map((cls) => {
              const clsSessions = sessions.filter(s => s.class_id === cls.id);
              const liveSession = clsSessions.find(s => s.is_active && new Date(s.expires_at).getTime() > Date.now());
              return (
                <div key={cls.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-50/50 transition-colors">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#1e3a8a] bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                        {cls.course_code}
                      </span>
                      <span className="text-xs font-bold text-gray-900">{cls.course_name}</span>
                      {cls.is_recurring && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                          <Repeat className="w-2.5 h-2.5" /> Weekly Recurring
                        </span>
                      )}
                      {liveSession ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-white bg-emerald-600 px-2 py-0.5 rounded-full animate-pulse">
                          <Radio className="w-2.5 h-2.5" /> Live Session ({liveSession.numeric_code})
                        </span>
                      ) : clsSessions.length > 0 ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#1e3a8a] bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">
                          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" /> {clsSessions.length} Engaged This Sem
                        </span>
                      ) : null}
                    </div>
                    
                    <p className="text-xs text-gray-600 font-medium">
                      {cls.section_name} • Topic: <em>{cls.topic || 'General Lecture Session'}</em>
                    </p>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 pt-1">
                      <span className="flex items-center gap-1 font-mono font-medium">
                        <Clock className="w-3.5 h-3.5 text-gray-400" />
                        {cls.start_time} - {cls.end_time}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-gray-400" />
                        {cls.room}
                      </span>
                      <span className="flex items-center gap-1 text-[11px] text-gray-500 font-medium">
                        <Calendar className="w-3 h-3 text-gray-400" />
                        {cls.class_date
                          ? new Date(`${cls.class_date}T00:00:00`).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })
                          : ''}
                        {cls.day_of_week !== undefined ? ` • Every ${dayNames[cls.day_of_week]}` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    <Link
                      href={`/faculty/classes/${cls.id}/session`}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-bold text-xs transition-colors shadow-xs ${
                        liveSession
                          ? 'bg-[#1e3a8a] text-white hover:bg-blue-900'
                          : 'bg-[#92d40e] text-black hover:bg-[#85c20c]'
                      }`}
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>{liveSession ? 'Manage Live QR' : 'Start Attendance'}</span>
                    </Link>
                  </div>
                </div>
              );
            })
          )}
          </div>
        </div>
      )}

      {/* Add Class Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-gray-200">
            <h3 className="text-base font-bold text-gray-900 mb-4">
              Schedule New Class Session
            </h3>

            <form onSubmit={handleAddClass} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Select Section &amp; Course
                </label>
                <select
                  value={sectionId}
                  onChange={(e) => setSectionId(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                >
                  {sections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.course_code} - {sec.course_name} ({sec.name})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Lecture Topic / Unit
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Distributed Consensus & Cloud Storage"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Room / Lab
                  </label>
                  <input
                    type="text"
                    required
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Session Date
                  </label>
                  <input
                    type="date"
                    required
                    value={classDate}
                    onChange={(e) => setClassDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Start Time
                  </label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    End Time
                  </label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="recurringCheck"
                  checked={isRecurring}
                  onChange={(e) => setIsRecurring(e.target.checked)}
                  className="rounded text-[#1e3a8a]"
                />
                <label htmlFor="recurringCheck" className="text-xs text-gray-700 font-medium">
                  Repeat weekly on this day for the semester
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-xs"
                >
                  Add to Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
