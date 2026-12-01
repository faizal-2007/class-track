'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/db';
import { PortalNotificationsPanel } from '@/components/PortalNotificationsPanel';
import { ClassSession, AttendanceSession, AttendanceRecord, Course, ProgramDocument } from '@/types';
import { 
  Clock, 
  Calendar, 
  Users, 
  Play, 
  QrCode, 
  CheckCircle, 
  ArrowRight,
  BookOpen,
  MapPin,
  Sparkles,
  FileText,
  GraduationCap,
  Award,
  Check,
  X,
  AlertCircle,
  RefreshCw,
  UserCheck
} from 'lucide-react';

export default function FacultyDashboard() {
  const { user } = useAuth();
  const router = useRouter();
  const [classes, setClasses] = useState<ClassSession[]>([]);
  const [assignedCourses, setAssignedCourses] = useState<Course[]>([]);
  const [activeSessionsMap, setActiveSessionsMap] = useState<Record<string, AttendanceSession | null>>({});
  const [todayString, setTodayString] = useState('Today');
  const [programDocs, setProgramDocs] = useState<ProgramDocument[]>([]);
  const [isCurriculumActive, setIsCurriculumActive] = useState(true);

  // OD requests state
  const [pendingODs, setPendingODs] = useState<AttendanceRecord[]>([]);
  const [odActionLoading, setOdActionLoading] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Selected class for quick roster check
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [classRecords, setClassRecords] = useState<AttendanceRecord[]>([]);

  const loadData = () => {
    if (!user) return;
    setTodayString(new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' }));
    setIsCurriculumActive(db.isCurriculumActive());
    setProgramDocs(db.getProgramDocuments());

    const facClasses = db.getClasses(user.id);
    setClasses(facClasses);

    const courses = db.getAssignedCoursesForFaculty(user.id);
    setAssignedCourses(courses);

    // Check active sessions
    const map: Record<string, AttendanceSession | null> = {};
    facClasses.forEach(c => {
      map[c.id] = db.getActiveSessionForClass(c.id);
    });
    setActiveSessionsMap(map);

    // Pending OD requests for this faculty
    const ods = db.getPendingODRequests(user.id);
    setPendingODs(ods);

    if (facClasses.length > 0 && !selectedClassId) {
      setSelectedClassId(facClasses[0].id);
      loadClassRecords(facClasses[0].id);
    } else if (selectedClassId) {
      loadClassRecords(selectedClassId);
    }
  };

  const loadClassRecords = (cId: string) => {
    const session = db.getActiveSessionForClass(cId);
    if (session) {
      setClassRecords(db.getRecordsForSession(session.id));
    } else {
      // Find latest records for this class
      const recs = db.getAllRecords().filter((r: AttendanceRecord) => r.class_id === cId);
      setClassRecords(recs);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 4000);
    return () => clearInterval(interval);
  }, [user]);

  const handleStartSessionForCourse = (courseId: string) => {
    if (!user) return;
    const cls = db.ensureClassForCourse(courseId, user.id);
    router.push(`/faculty/classes/${cls.id}/session`);
  };

  const handleApproveOD = async (recordId: string) => {
    if (!user) return;
    setOdActionLoading(recordId);
    try {
      const res = await fetch('/api/attendance/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'od',
          action: 'approve',
          recordId,
          reviewerName: user.full_name,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedbackMessage({ type: 'success', text: 'On Duty (OD) approved! Student marked as Excused.' });
        loadData();
      } else {
        setFeedbackMessage({ type: 'error', text: data.error || 'Failed to approve OD' });
      }
    } catch {
      // Local fallback
      db.approveOD(recordId, user.full_name);
      setFeedbackMessage({ type: 'success', text: 'On Duty (OD) approved! Student marked as Excused.' });
      loadData();
    } finally {
      setOdActionLoading(null);
    }
  };

  const handleRejectOD = async (recordId: string) => {
    if (!user) return;
    const remarks = prompt('Enter rejection reason for this OD request:', 'Event duty not verified') || 'Duty not verified';
    setOdActionLoading(recordId);
    try {
      const res = await fetch('/api/attendance/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'od',
          action: 'reject',
          recordId,
          reviewerName: user.full_name,
          remarks,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedbackMessage({ type: 'success', text: 'On Duty (OD) rejected.' });
        loadData();
      } else {
        setFeedbackMessage({ type: 'error', text: data.error || 'Failed to reject OD' });
      }
    } catch {
      db.rejectOD(recordId, user.full_name, remarks);
      setFeedbackMessage({ type: 'success', text: 'On Duty (OD) rejected.' });
      loadData();
    } finally {
      setOdActionLoading(null);
    }
  };

  const handleQuickStatusToggle = (studentId: string, newStatus: 'present' | 'late' | 'absent' | 'excused') => {
    if (!user || !selectedClassId) return;
    const activeSession = activeSessionsMap[selectedClassId];
    const sessionId = activeSession?.id || `manual-session-${selectedClassId}`;

    void fetch('/api/attendance/override', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        studentId,
        status: newStatus,
        facultyId: user.id,
      }),
    }).then(() => {
      loadClassRecords(selectedClassId);
    });
  };

  const currentClass = classes.find(c => c.id === selectedClassId);
  const enrolledStudents = currentClass ? db.getEnrollments(currentClass.section_id) : [];

  return (
    <div className="space-y-6">
      {/* Faculty Header Banner */}
      <div className="bg-gradient-to-r from-[#1e3a8a] via-[#204060] to-[#1b9aaa] text-white rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <span className="text-[11px] font-bold tracking-wider uppercase px-2.5 py-1 rounded bg-[#92d40e] text-black">
            Faculty Attendance Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mt-2 tracking-tight">
            {user?.full_name}
          </h1>
          <p className="text-xs text-blue-100 mt-1 flex items-center gap-2">
            <span>Faculty ID: <strong className="font-mono">{user?.usn_faculty_id}</strong></span>
            <span>•</span>
            <span>Department: <strong>{user?.department_name || 'Engineering'}</strong></span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isCurriculumActive && programDocs.length > 0 && (
            <a
              href={programDocs[0].file_url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-[#92d40e] text-black font-extrabold text-xs hover:bg-[#85c20c] transition-all shadow-md flex items-center gap-1.5"
            >
              <FileText className="w-4 h-4" />
              <span>Program Structure (PDF)</span>
            </a>
          )}
          <Link
            href="/faculty/classes"
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors border border-white/20"
          >
            Manage Timetable
          </Link>
          <Link
            href="/faculty/calendar"
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors border border-white/20 flex items-center gap-1.5"
          >
            <Calendar className="w-4 h-4" />
            <span>Academic Calendar</span>
          </Link>
        </div>
      </div>

      {/* Feedback banner */}
      {feedbackMessage && (
        <div className={`p-4 rounded-xl flex items-center justify-between text-xs font-semibold ${
          feedbackMessage.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          <div className="flex items-center gap-2">
            {feedbackMessage.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{feedbackMessage.text}</span>
          </div>
          <button onClick={() => setFeedbackMessage(null)} className="text-gray-400 hover:text-gray-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Declared Holiday Banner for Today */}
      {(() => {
        const todayStr = new Date().toISOString().split('T')[0];
        const todayHoliday = db
          .getCalendar()
          .find((item) => item.type === 'holiday' && item.start_date <= todayStr && todayStr <= (item.end_date || item.start_date));
        if (!todayHoliday) return null;
        return (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Calendar className="w-5 h-5 text-amber-700 shrink-0" />
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-amber-700">
                  Declared Institutional Holiday Today
                </p>
                <p className="text-xs font-bold">
                  {todayHoliday.title}
                  {todayHoliday.description ? ` — ${todayHoliday.description}` : ''}
                </p>
              </div>
            </div>
            <Link
              href="/faculty/calendar"
              className="text-xs font-bold text-amber-900 hover:underline shrink-0"
            >
              View Calendar
            </Link>
          </div>
        );
      })()}

      {/* Notifications & Test Reminders Publisher */}
      {user && <PortalNotificationsPanel mode="manage" user={user} defaultTab="test_reminder" />}

      {/* Pending On Duty (OD) Approvals */}
      {pendingODs.length > 0 && (
        <div className="bg-amber-50/80 border-2 border-amber-300 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-amber-500 animate-ping"></span>
              <h2 className="text-sm font-black text-amber-950 uppercase tracking-wider flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-700" />
                Action Required: Pending Student On Duty (OD) Requests ({pendingODs.length})
              </h2>
            </div>
            <span className="text-[11px] font-bold text-amber-900 bg-amber-200/80 px-2.5 py-0.5 rounded-full">
              Faculty Verification
            </span>
          </div>
          <p className="text-xs text-amber-900">
            Students have applied for official On Duty (OD) leave for your lectures. Approved requests grant legitimate attendance exemption (&quot;Excused&quot; status).
          </p>

          <div className="grid md:grid-cols-2 gap-3">
            {pendingODs.map((od) => (
              <div key={od.id} className="bg-white rounded-xl p-4 border border-amber-200 shadow-xs flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#1e3a8a] bg-blue-50 px-2 py-0.5 rounded">
                      {od.student_usn || 'USN'}
                    </span>
                    <span className="text-[10px] text-gray-400">
                      {new Date(od.marked_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-gray-900 mt-1">{od.student_name}</h4>
                  <p className="text-xs text-gray-600 font-medium mt-1">
                    Subject: <strong>{od.course_code} - {od.course_name}</strong>
                  </p>
                  <div className="mt-2 text-xs bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                    <p className="font-semibold text-gray-800">Event: {od.od_event_name || 'Academic Duty'}</p>
                    <p className="text-gray-600 text-[11px] mt-0.5">Reason: {od.od_reason}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                  <button
                    onClick={() => handleApproveOD(od.id)}
                    disabled={odActionLoading === od.id}
                    className="flex-1 py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve OD</span>
                  </button>
                  <button
                    onClick={() => handleRejectOD(od.id)}
                    disabled={odActionLoading === od.id}
                    className="flex-1 py-1.5 px-3 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors border border-red-200"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link
          href="/faculty/students"
          className="bg-white p-5 rounded-2xl border border-[var(--border-grey)] hover:border-[#1e3a8a] transition-all shadow-xs group flex items-center gap-4"
        >
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold text-gray-900 group-hover:text-[#1e3a8a] flex items-center justify-between">
              <span>Student Roster</span>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
            </h3>
            <p className="text-[11px] text-gray-500 mt-0.5">View and edit student records — USN, Campus ID, Name, Department</p>
          </div>
        </Link>

        <Link
          href="/faculty/classes"
          className="bg-white p-5 rounded-2xl border border-[var(--border-grey)] hover:border-[#1e3a8a] transition-all shadow-xs group flex items-center gap-4"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1e3a8a] flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold text-gray-900 group-hover:text-[#1e3a8a] flex items-center justify-between">
              <span>Manage Timetable</span>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
            </h3>
            <p className="text-[11px] text-gray-500 mt-0.5">Edit class timings, rooms, and course assignments for each session</p>
          </div>
        </Link>
      </div>

      {/* Assigned Subjects & Timetabled Classes */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#1e3a8a] tracking-tight">
              Assigned Subjects &amp; Scheduled Classes
            </h2>
            <p className="text-xs text-gray-500">
              Launch dynamic QR attendance sessions and monitor student check-ins.
            </p>
          </div>
          <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
            {todayString}
          </span>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Render scheduled classes */}
          {classes.map((cls) => {
            const activeSession = activeSessionsMap[cls.id];
            return (
              <div 
                key={cls.id} 
                className={`bg-white rounded-2xl border transition-all p-5 shadow-xs flex flex-col justify-between ${
                  activeSession 
                    ? 'border-[#92d40e] ring-2 ring-[#92d40e]/20' 
                    : 'border-[var(--border-grey)] hover:border-blue-300'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#1e3a8a] bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                      {cls.course_code}
                    </span>
                    {activeSession ? (
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-[#92d40e]/20 text-[#4c7500] animate-pulse">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#92d40e]"></span> Live Session
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-gray-400 bg-gray-50 px-2 py-0.5 rounded">
                        Ready
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-gray-900 mt-2.5 leading-snug">
                    {cls.course_name}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1 font-medium">
                    {cls.section_name}
                  </p>

                  <div className="mt-4 pt-3 border-t border-gray-100 space-y-1.5 text-xs text-gray-600">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-gray-400" />
                      <span className="font-mono">{cls.start_time} - {cls.end_time}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-gray-400" />
                      <span>{cls.room}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3 flex gap-2">
                  <Link
                    href={`/faculty/classes/${cls.id}/session`}
                    className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all shadow-xs ${
                      activeSession
                        ? 'bg-[#1e3a8a] text-white hover:bg-blue-900'
                        : 'bg-[#92d40e] text-black hover:bg-[#85c20c]'
                    }`}
                  >
                    <QrCode className="w-4 h-4" />
                    <span>{activeSession ? 'Live Session QR' : 'Start QR'}</span>
                  </Link>
                  <button
                    onClick={() => {
                      setSelectedClassId(cls.id);
                      loadClassRecords(cls.id);
                    }}
                    className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                      selectedClassId === cls.id ? 'bg-blue-50 border-blue-400 text-[#1e3a8a]' : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                    }`}
                    title="View attendance roster below"
                  >
                    <Users className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}

          {/* Render assigned courses that don't have a timetable entry yet */}
          {assignedCourses
            .filter(course => !classes.some(c => c.course_code === course.code))
            .map(course => (
              <div 
                key={course.id}
                className="bg-white rounded-2xl border border-[var(--border-grey)] hover:border-blue-300 p-5 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#1e3a8a] bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                      {course.code}
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      Assigned Subject
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-gray-900 mt-2.5 leading-snug">
                    {course.name}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1 font-medium">
                    Semester {course.semester || 1} • {course.credits || 3} Credits
                  </p>
                </div>

                <div className="mt-5 pt-3">
                  <button
                    onClick={() => handleStartSessionForCourse(course.id)}
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 bg-[#92d40e] text-black hover:bg-[#85c20c] transition-all shadow-xs"
                  >
                    <Play className="w-4 h-4 fill-black" />
                    <span>Launch Attendance QR</span>
                  </button>
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Live Class Attendance Roster with Direct Status Controls */}
      {currentClass && (
        <div className="bg-white rounded-2xl border border-[var(--border-grey)] p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-[#1e3a8a] bg-blue-50 px-2 py-0.5 rounded">
                  {currentClass.course_code}
                </span>
                <h3 className="text-base font-bold text-gray-900">
                  {currentClass.course_name} — Student Attendance Roster
                </h3>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Check whether enrolled students are Present, Late, Absent, or Excused/OD. Click any pill to toggle status.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href={`/faculty/classes/${currentClass.id}/session`}
                className="px-4 py-2 rounded-xl bg-[#1e3a8a] text-white text-xs font-bold hover:bg-blue-900 transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <QrCode className="w-4 h-4" />
                <span>Open Live Projector QR</span>
              </Link>
            </div>
          </div>

          <div className="divide-y divide-gray-100 max-h-[450px] overflow-y-auto">
            {enrolledStudents.map((enr) => {
              const record = classRecords.find(r => r.student_id === enr.student_id);
              const status = record?.status || 'absent';

              return (
                <div key={enr.student_id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50/70 px-2 rounded-lg transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                      status === 'present'
                        ? 'bg-emerald-100 text-emerald-800'
                        : status === 'late'
                        ? 'bg-amber-100 text-amber-800'
                        : status === 'excused'
                        ? 'bg-purple-100 text-purple-800'
                        : status === 'pending_od' || status === 'pending_medical'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-red-50 text-red-700'
                    }`}>
                      {enr.student_name ? enr.student_name[0] : 'S'}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-gray-900 leading-tight">
                        {enr.student_name}
                      </p>
                      <p className="text-[10px] font-mono text-gray-500">
                        {enr.student_usn} {record?.marked_at && `• Marked at ${new Date(record.marked_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Status badge */}
                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                      status === 'present'
                        ? 'bg-emerald-100 text-emerald-800'
                        : status === 'late'
                        ? 'bg-amber-100 text-amber-800'
                        : status === 'excused'
                        ? 'bg-purple-100 text-purple-800'
                        : status === 'pending_od'
                        ? 'bg-amber-200 text-amber-900'
                        : status === 'pending_medical'
                        ? 'bg-cyan-100 text-cyan-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {status === 'pending_od' ? 'OD Pending' : status === 'pending_medical' ? 'Med Pending' : status}
                    </span>

                    {/* Quick 1-click status overrides */}
                    <div className="flex items-center gap-1 bg-gray-100 p-0.5 rounded-lg border border-gray-200">
                      <button
                        onClick={() => handleQuickStatusToggle(enr.student_id, 'present')}
                        className={`px-2 py-1 rounded text-[10px] font-black transition-colors ${
                          status === 'present' ? 'bg-emerald-600 text-white' : 'hover:bg-white text-gray-700'
                        }`}
                        title="Mark Present"
                      >
                        P
                      </button>
                      <button
                        onClick={() => handleQuickStatusToggle(enr.student_id, 'late')}
                        className={`px-2 py-1 rounded text-[10px] font-black transition-colors ${
                          status === 'late' ? 'bg-amber-500 text-white' : 'hover:bg-white text-gray-700'
                        }`}
                        title="Mark Late"
                      >
                        L
                      </button>
                      <button
                        onClick={() => handleQuickStatusToggle(enr.student_id, 'absent')}
                        className={`px-2 py-1 rounded text-[10px] font-black transition-colors ${
                          status === 'absent' ? 'bg-red-600 text-white' : 'hover:bg-white text-gray-700'
                        }`}
                        title="Mark Absent"
                      >
                        A
                      </button>
                      <button
                        onClick={() => handleQuickStatusToggle(enr.student_id, 'excused')}
                        className={`px-2 py-1 rounded text-[10px] font-black transition-colors ${
                          status === 'excused' ? 'bg-purple-600 text-white' : 'hover:bg-white text-gray-700'
                        }`}
                        title="Mark Excused / OD"
                      >
                        OD
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
