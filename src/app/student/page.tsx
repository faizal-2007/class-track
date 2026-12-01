'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/db';
import { AttendanceStats, ClassSession, AttendanceRecord, ProgramDocument } from '@/types';
import LowAttendanceAlert from '@/components/LowAttendanceAlert';
import { PortalNotificationsPanel } from '@/components/PortalNotificationsPanel';
import { 
  QrCode, 
  Clock, 
  Calendar, 
  BookOpen, 
  CheckCircle, 
  AlertCircle, 
  ArrowRight,
  TrendingUp,
  MapPin,
  FileText,
  Award,
  FileCheck,
  ShieldCheck,
  ExternalLink,
  Info
} from 'lucide-react';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<AttendanceStats | null>(null);
  const [classes, setClasses] = useState<ClassSession[]>([]);
  const [studentRequests, setStudentRequests] = useState<AttendanceRecord[]>([]);
  const [dateDisplay, setDateDisplay] = useState('Today');
  const [programDocs, setProgramDocs] = useState<ProgramDocument[]>([]);
  const [isCurriculumActive, setIsCurriculumActive] = useState(true);

  const currentSemester = user?.semester ? Number(user.semester) : 1;
  const [selectedSem, setSelectedSem] = useState<number>(currentSemester);

  useEffect(() => {
    if (user?.semester) {
      setSelectedSem(Number(user.semester));
    }
  }, [user?.semester]);

  const loadStudentData = () => {
    if (user && user.role === 'student') {
      setDateDisplay(new Date().toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' }));
      setIsCurriculumActive(db.isCurriculumActive());
      const allDocs = db.getProgramDocuments();
      const batchFilteredDocs = user.academic_year
        ? allDocs.filter((doc) => doc.academic_year === user.academic_year)
        : allDocs;
      setProgramDocs(batchFilteredDocs);

      const studentStats = db.getStudentStats(user.id, selectedSem);
      setStats(studentStats);

      const studentClasses = db.getClasses(undefined, user.id);
      setClasses(studentClasses);

      // Fetch student's OD and medical requests
      const allRecords = db.getRecordsForStudent(user.id);
      const leaveRequests = allRecords.filter(r => 
        r.verification_method === 'od_request' || 
        r.verification_method === 'medical_request' ||
        r.status === 'pending_od' ||
        r.status === 'pending_medical' ||
        r.status === 'rejected_od' ||
        r.status === 'rejected_medical'
      );
      setStudentRequests(leaveRequests);
    }
  };

  useEffect(() => {
    loadStudentData();
    const interval = setInterval(loadStudentData, 4000);
    return () => clearInterval(interval);
  }, [user, selectedSem]);

  if (!user || !stats) {
    return <div className="p-8 text-center text-xs text-gray-500">Loading student dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Welcome banner & Fast Actions */}
      <div className="bg-gradient-to-r from-[#1e3a8a] via-[#1e40af] to-[#0d9488] text-white rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <span className="text-[11px] font-bold tracking-wider uppercase px-2.5 py-1 rounded bg-[#92d40e] text-black">
            Student Attendance Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mt-2 tracking-tight">
            Welcome, {user.full_name}
          </h1>
          <p className="text-xs text-blue-100 mt-1 flex flex-wrap items-center gap-2">
            <span>USN: <strong className="font-mono">{user.usn_faculty_id}</strong></span>
            <span>•</span>
            <span>Department: <strong>{user.department_name || 'CSE'}</strong></span>
            <span>•</span>
            <span>Semester: <strong>{user.semester || 1}</strong></span>
            {user.section_name && (
              <>
                <span>•</span>
                <span>Section: <strong>{user.section_name}</strong></span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isCurriculumActive && programDocs.length > 0 && (
            <a
              href={programDocs[0].file_url}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors border border-white/20 shadow-xs"
            >
              <FileText className="w-4 h-4 text-[#92d40e]" />
              <span>Program Structure</span>
            </a>
          )}
          <Link
            href="/student/scan"
            className="shrink-0 flex items-center gap-2.5 px-5 py-3 rounded-xl bg-[#92d40e] text-black font-extrabold text-xs sm:text-sm hover:bg-[#85c20c] hover:scale-102 transition-all shadow-md"
          >
            <QrCode className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>Scan QR / PIN</span>
          </Link>
        </div>
      </div>

      {/* Mandatory <75% University Warning */}
      <LowAttendanceAlert percentage={stats.percentage} threshold={75} />

      {/* Daily Notifications & Upcoming Test Reminders */}
      {user && <PortalNotificationsPanel mode="student" user={user} />}

      {/* Quick Action Navigation Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Link
          href="/student/scan"
          className="bg-white p-4 rounded-xl border border-[var(--border-grey)] hover:border-[#1e3a8a] transition-all shadow-xs flex items-center gap-3 group"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1e3a8a] flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
            <QrCode className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-bold text-gray-900 group-hover:text-[#1e3a8a]">
              Scan Attendance QR
            </h4>
            <p className="text-[11px] text-gray-500">Scan live code or enter 6-digit PIN</p>
          </div>
        </Link>

        <Link
          href="/student/scan"
          className="bg-white p-4 rounded-xl border border-[var(--border-grey)] hover:border-purple-600 transition-all shadow-xs flex items-center gap-3 group"
        >
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
            <Award className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-bold text-gray-900 group-hover:text-purple-700">
              Apply for On Duty (OD)
            </h4>
            <p className="text-[11px] text-gray-500">Hackathons, sports &amp; university duties</p>
          </div>
        </Link>

        <Link
          href="/student/scan"
          className="bg-white p-4 rounded-xl border border-[var(--border-grey)] hover:border-emerald-600 transition-all shadow-xs flex items-center gap-3 group"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
            <FileText className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-bold text-gray-900 group-hover:text-emerald-700">
              Upload Medical Certificate
            </h4>
            <p className="text-[11px] text-gray-500">Submit certificate for PM approval</p>
          </div>
        </Link>
      </div>

      {/* Top Level Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-[var(--border-grey)] shadow-xs">
          <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Overall Attendance</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className={`text-3xl font-black tracking-tight ${
              stats.percentage >= 75 ? 'text-[#1e3a8a]' : 'text-amber-600'
            }`}>
              {stats.percentage}%
            </span>
            <span className="text-xs text-gray-400">Target &ge; 75%</span>
          </div>
          <div className="mt-2 w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
            <div 
              className={`h-full rounded-full transition-all duration-500 ${
                stats.percentage >= 75 ? 'bg-[#92d40e]' : 'bg-amber-500'
              }`}
              style={{ width: `${Math.min(100, stats.percentage)}%` }}
            />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[var(--border-grey)] shadow-xs">
          <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Classes Attended</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-gray-900 tracking-tight">
              {stats.attended}
            </span>
            <span className="text-xs text-gray-500">/ {stats.totalClasses} total</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-2">
            {selectedSem === currentSemester ? 'Current semester count' : `Semester ${selectedSem} past count`}
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[var(--border-grey)] shadow-xs">
          <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Today&apos;s Lectures</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-gray-900 tracking-tight">
              {classes.length}
            </span>
            <span className="text-xs text-gray-500">Scheduled</span>
          </div>
          <p className="text-[11px] text-emerald-600 font-medium mt-2">Timetable synced</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[var(--border-grey)] shadow-xs">
          <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Exam Eligibility</p>
          <div className="mt-2 flex items-center gap-2">
            {stats.percentage >= 75 ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-100 text-emerald-800">
                <CheckCircle className="w-3.5 h-3.5" /> Eligible
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-amber-100 text-amber-800">
                <AlertCircle className="w-3.5 h-3.5" /> At Risk (&lt;75%)
              </span>
            )}
          </div>
          <p className="text-[11px] text-gray-400 mt-2">Per University Ordinance</p>
        </div>
      </div>

      {/* Two Column Layout: Subject-wise Breakdown & Today's Schedule */}
      <div className="grid lg:grid-cols-12 gap-6">
        
        {/* Subject-wise breakdown (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[var(--border-grey)] p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
            <div>
              <h2 className="text-sm font-extrabold text-[#1e3a8a] uppercase tracking-wider flex items-center gap-2">
                <BookOpen className="w-4 h-4" />
                <span>Subject-wise Attendance</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full normal-case ${
                  selectedSem === currentSemester
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}>
                  {selectedSem === currentSemester ? `Sem ${selectedSem} (Current)` : `Sem ${selectedSem} (Past)`}
                </span>
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                {selectedSem === currentSemester
                  ? `Showing ${stats.courseBreakdown.length} subject${stats.courseBreakdown.length === 1 ? '' : 's'} for your current Semester ${selectedSem}.`
                  : `Viewing past attendance record for Semester ${selectedSem} (${stats.courseBreakdown.length} subjects).`}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="flex items-center gap-1.5">
                <label htmlFor="student-sem-select" className="text-[11px] font-bold text-gray-500">
                  Semester:
                </label>
                <select
                  id="student-sem-select"
                  value={selectedSem}
                  onChange={(e) => setSelectedSem(Number(e.target.value))}
                  className="text-xs font-bold px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50/40 text-[#1e3a8a] focus:outline-hidden focus:border-[#1e3a8a]"
                >
                  <option value={currentSemester}>
                    Sem {currentSemester} (Current Semester)
                  </option>
                  {Array.from({ length: Math.max(0, currentSemester - 1) }, (_, idx) => currentSemester - 1 - idx).map(
                    (pastSem) => (
                      <option key={pastSem} value={pastSem}>
                        Sem {pastSem} (Past Semester)
                      </option>
                    )
                  )}
                </select>
              </div>
              <Link href="/student/history" className="text-xs font-bold text-[#1e3a8a] hover:underline flex items-center gap-1">
                <span>View Logs</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {currentSemester > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedSem(currentSemester)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  selectedSem === currentSemester
                    ? 'bg-[#1e3a8a] text-white shadow-xs'
                    : 'bg-gray-50 text-gray-700 border border-gray-200 hover:bg-gray-100'
                }`}
              >
                Sem {currentSemester} (Current)
              </button>
              {Array.from({ length: currentSemester - 1 }, (_, i) => i + 1).map((pastSem) => (
                <button
                  key={pastSem}
                  type="button"
                  onClick={() => setSelectedSem(pastSem)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    selectedSem === pastSem
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  Sem {pastSem} (Past)
                </button>
              ))}
            </div>
          )}

          {stats.courseBreakdown.length === 0 ? (
            <div className="p-8 text-center rounded-xl border border-dashed border-gray-200 bg-gray-50/60 text-xs text-gray-500">
              No subjects registered yet for Semester {selectedSem}.
            </div>
          ) : (
            <div className="space-y-3">
              {stats.courseBreakdown.map((item) => (
              <div key={item.courseId} className="p-4 rounded-xl border border-gray-100 bg-gray-50/40 hover:bg-white transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-blue-100 text-[#1e3a8a]">
                      {item.courseCode}
                    </span>
                    <h3 className="text-xs font-bold text-gray-900 mt-1">{item.courseName}</h3>
                  </div>
                  <div className="text-right">
                    <span className={`text-base font-black ${item.percentage >= 75 ? 'text-[#1e3a8a]' : 'text-red-600'}`}>
                      {item.percentage}%
                    </span>
                    <p className="text-[10px] text-gray-500">{item.attended}/{item.total} classes</p>
                  </div>
                </div>

                <div className="mt-2.5 w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${item.percentage >= 75 ? 'bg-[#92d40e]' : 'bg-red-500'}`}
                    style={{ width: `${Math.min(100, item.percentage)}%` }}
                  />
                </div>

                {item.isLow && (
                  <p className="text-[10px] text-red-600 font-semibold mt-2 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Minimum 75% required to sit for semester examinations.
                  </p>
                )}
              </div>
              ))}
            </div>
          )}
        </div>

        {/* Right column: Leave / OD Tracker & Today's Schedule (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* My OD & Medical Requests Tracker */}
          <div className="bg-white rounded-2xl border border-[var(--border-grey)] p-6 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h2 className="text-sm font-extrabold text-[#1e3a8a] uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-purple-700" />
                Leave &amp; OD Requests
              </h2>
              <span className="text-[10px] font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded">
                {studentRequests.length} Total
              </span>
            </div>

            {studentRequests.length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-500">
                <Info className="w-6 h-6 text-gray-400 mx-auto mb-1.5" />
                <p>No On Duty or Medical leave requests submitted yet.</p>
                <Link href="/student/scan" className="text-xs font-bold text-[#1e3a8a] hover:underline mt-1 inline-block">
                  Apply for OD or Medical &rarr;
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[300px] overflow-y-auto">
                {studentRequests.map((req) => {
                  const isOD = req.verification_method === 'od_request' || req.status === 'pending_od' || req.status === 'rejected_od';
                  const isPending = req.status === 'pending_od' || req.status === 'pending_medical';
                  const isApproved = req.status === 'excused';

                  return (
                    <div key={req.id} className="p-3 rounded-xl border border-gray-100 bg-gray-50/50 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                          isOD ? 'bg-purple-100 text-purple-800' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {isOD ? 'On Duty (OD)' : 'Medical Certificate'}
                        </span>

                        <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                          isApproved 
                            ? 'bg-emerald-100 text-emerald-800' 
                            : isPending 
                            ? 'bg-amber-100 text-amber-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {isApproved ? 'Approved (Excused)' : isPending ? 'Pending Review' : 'Rejected'}
                        </span>
                      </div>

                      <p className="text-xs font-bold text-gray-900">
                        {req.course_code ? `${req.course_code} - ${req.course_name}` : 'Academic Session'}
                      </p>

                      <p className="text-[11px] text-gray-600">
                        {isOD ? `Event: ${req.od_event_name || req.od_reason}` : `Reason: ${req.medical_reason}`}
                      </p>

                      {req.rejection_reason && (
                        <p className="text-[10px] text-red-600 bg-red-50 p-1.5 rounded">
                          Remarks: {req.rejection_reason}
                        </p>
                      )}

                      {req.medical_certificate_url && (
                        <a
                          href={req.medical_certificate_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] font-bold text-emerald-700 hover:underline flex items-center gap-1 pt-0.5"
                        >
                          <FileCheck className="w-3 h-3" />
                          <span>View Uploaded Certificate</span>
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Today's Timetable */}
          <div className="bg-white rounded-2xl border border-[var(--border-grey)] p-6 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h2 className="text-sm font-extrabold text-[#1e3a8a] uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Today&apos;s Lectures
              </h2>
              <Link
                href="/student/timetable"
                className="text-xs font-bold text-[#1e3a8a] hover:underline flex items-center gap-1"
              >
                <span>Full Timetable</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {(() => {
              const todayStr = new Date().toISOString().split('T')[0];
              const todayHoliday = db
                .getCalendar()
                .find((item) => item.type === 'holiday' && item.start_date <= todayStr && todayStr <= (item.end_date || item.start_date));
              if (!todayHoliday) return null;
              return (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs">
                  <p className="font-black text-[10px] uppercase tracking-wider text-amber-700">
                    Declared Holiday Today
                  </p>
                  <p className="font-bold mt-0.5">{todayHoliday.title}</p>
                  {todayHoliday.description && (
                    <p className="text-[11px] text-amber-800 mt-0.5">{todayHoliday.description}</p>
                  )}
                </div>
              );
            })()}

            <div className="space-y-2.5">
              {classes.length === 0 ? (
                <p className="text-xs text-gray-500 py-4 text-center">No scheduled lectures in your semester timetable yet.</p>
              ) : (
                classes.map((cls) => {
                  const liveSession = db.getActiveSessionForClass(cls.id);
                  const engagedCount = db.getSessions(cls.id).length;
                  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                  const dayLabel = cls.day_of_week !== undefined ? dayLabels[cls.day_of_week] : null;
                  return (
                    <div
                      key={cls.id}
                      className={`p-3 rounded-xl border transition-colors ${
                        liveSession
                          ? 'border-[#92d40e] bg-emerald-50/40 ring-1 ring-[#92d40e]/30'
                          : 'border-gray-100 bg-gray-50/30 hover:border-[#1e3a8a]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-bold font-mono text-[#1e3a8a]">
                              {cls.course_code}
                            </span>
                            {dayLabel && (
                              <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-blue-50 text-[#1e3a8a]">
                                {dayLabel}
                                {cls.class_date
                                  ? ` • ${new Date(`${cls.class_date}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`
                                  : ''}
                              </span>
                            )}
                            {liveSession && (
                              <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-emerald-600 text-white animate-pulse">
                                LIVE NOW
                              </span>
                            )}
                          </div>
                          <h4 className="text-xs font-bold text-gray-900 mt-0.5">{cls.course_name}</h4>
                        </div>
                        <span className="text-[11px] font-mono font-bold text-gray-700 bg-gray-100 px-2 py-0.5 rounded shrink-0">
                          {cls.start_time} - {cls.end_time}
                        </span>
                      </div>

                      <div className="mt-2 flex items-center justify-between text-[11px] text-gray-500 pt-1.5 border-t border-gray-100">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-gray-400" />
                          {cls.room}
                        </span>
                        <div className="flex items-center gap-2">
                          <span>Faculty: <strong>{cls.faculty_name}</strong></span>
                          {liveSession ? (
                            <Link
                              href="/student/scan"
                              className="px-2 py-0.5 rounded bg-[#92d40e] text-black font-extrabold text-[10px] hover:bg-[#85c20c]"
                            >
                              Scan QR
                            </Link>
                          ) : engagedCount > 0 ? (
                            <span className="text-[10px] text-emerald-700 font-semibold">
                              • {engagedCount} Engaged
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
