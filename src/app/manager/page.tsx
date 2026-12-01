'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/db';
import { PortalNotificationsPanel } from '@/components/PortalNotificationsPanel';
import { 
  Users, 
  BookOpen, 
  KeyRound, 
  ShieldCheck, 
  UserCheck, 
  ArrowRight, 
  Plus, 
  CheckCircle2, 
  Briefcase,
  GraduationCap,
  FileText,
  UploadCloud,
  Download,
  Eye,
  Award,
  Calendar
} from 'lucide-react';
import { ProgramDocument } from '@/types';

export default function ProgramManagerDashboard() {
  const { user } = useAuth();
  const [facultyCount, setFacultyCount] = useState(0);
  const [studentCount, setStudentCount] = useState(0);
  const [coursesCount, setCoursesCount] = useState(0);
  const [assignedCount, setAssignedCount] = useState(0);
  const [programDocs, setProgramDocs] = useState<ProgramDocument[]>([]);
  const [isCurriculumActive, setIsCurriculumActive] = useState(true);
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);

  useEffect(() => {
    const profiles = db.getProfiles();
    setFacultyCount(profiles.filter(p => p.role === 'faculty').length);
    setStudentCount(profiles.filter(p => p.role === 'student').length);
    const crs = db.getCourses();
    setCoursesCount(crs.length);
    setAssignedCount(crs.filter(c => c.assigned_faculty_id).length);
    setIsCurriculumActive(db.isCurriculumActive());
    setProgramDocs(db.getProgramDocuments());
    const records = db.getAllRecords();
    const pending = records.filter((r: any) => r.status === 'pending_medical' || r.status === 'pending_od').length;
    setPendingApprovalsCount(pending);
  }, []);

  return (
    <div className="space-y-6">
      {/* Program Manager Institutional Header */}
      <div className="bg-gradient-to-r from-[#1e3a8a] via-[#1b9aaa] to-[#204060] text-white rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[11px] font-bold tracking-wider uppercase px-2.5 py-1 rounded bg-[#92d40e] text-black">
              Leading Role
            </span>
            <span className="text-[11px] font-bold tracking-wider uppercase px-2.5 py-1 rounded bg-white/20 text-white border border-white/20">
              Proxima EduTech Academic Operations
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Program Manager Portal
          </h1>
          <p className="text-xs text-blue-100 mt-1 flex items-center gap-2">
            <span>Signed in as: <strong>{user?.full_name || 'Mr. Yashwin V Shettighar'}</strong></span>
            <span>•</span>
            <span>Role: <strong>Program Manager (Proxima &amp; YSET)</strong></span>
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/manager/faculty"
            className="px-4 py-2.5 rounded-xl bg-[#92d40e] text-black font-extrabold text-xs hover:bg-[#85c20c] transition-all shadow-md flex items-center gap-2"
          >
            <Users className="w-4 h-4" />
            <span>Manage Faculty</span>
          </Link>
          <Link
            href="/manager/subjects"
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors border border-white/20 flex items-center gap-2"
          >
            <BookOpen className="w-4 h-4" />
            <span>Subjects &amp; Teachers</span>
          </Link>
        </div>
      </div>

      {/* Notifications & Test Reminders Publisher */}
      {user && <PortalNotificationsPanel mode="manage" user={user} defaultTab="announcement" />}

      {/* Top 4 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-[var(--border-grey)] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Faculty Members</span>
            <div className="p-2 bg-blue-50 text-[#1e3a8a] rounded-lg">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-gray-900 mt-2">{facultyCount}</p>
          <p className="text-[11px] text-gray-400 mt-1">Teaching staff under management</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[var(--border-grey)] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Active Subjects</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-gray-900 mt-2">{coursesCount}</p>
          <p className="text-[11px] text-gray-400 mt-1">B.Tech CSE &amp; B.Tech AIML</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[var(--border-grey)] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Teacher Allocation</span>
            <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-gray-900 mt-2">{assignedCount} / {coursesCount}</p>
          <p className="text-[11px] text-gray-400 mt-1">Subjects assigned to faculty</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[var(--border-grey)] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Password Recovery</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <KeyRound className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-emerald-600 mt-2">Active</p>
          <p className="text-[11px] text-gray-400 mt-1">Faculty &amp; student resets enabled</p>
        </div>
      </div>

      {/* Program Structure PDF Live Banner */}
      {isCurriculumActive && programDocs.length > 0 && (
        <div className="bg-gradient-to-r from-blue-50 to-emerald-50/40 p-4 rounded-2xl border border-blue-200/60 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-white text-[#1e3a8a] shadow-xs border border-blue-100">
              <FileText className="w-5 h-5 text-[#1e3a8a]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-[#1e3a8a] text-white">
                  Active Scheme PDF
                </span>
                <span className="text-xs font-bold text-gray-900">
                  {programDocs[0].title}
                </span>
              </div>
              <p className="text-[11px] text-gray-500 mt-0.5">
                {programDocs[0].file_name} ({programDocs[0].file_size}) • AY {programDocs[0].academic_year} • Uploaded by {programDocs[0].uploaded_by_name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={programDocs[0].file_url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-white text-[#1e3a8a] font-bold text-xs hover:bg-blue-50 transition-colors border border-blue-200 flex items-center gap-1.5 shadow-xs"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>View PDF</span>
            </a>
            <Link
              href="/manager/subjects"
              className="px-3 py-1.5 rounded-lg bg-[#1e3a8a] text-white font-bold text-xs hover:bg-blue-900 transition-colors flex items-center gap-1.5 shadow-xs"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Upload / Replace</span>
            </Link>
          </div>
        </div>
      )}

      {/* Action Panels Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Link
          href="/manager/faculty"
          className="bg-white p-6 rounded-2xl border border-[var(--border-grey)] hover:border-[#1e3a8a] transition-all shadow-xs group"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1e3a8a] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-gray-900 group-hover:text-[#1e3a8a] flex items-center justify-between">
            <span>Faculty Operations</span>
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
          </h3>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
            Add, update, or remove faculty members. Manage departmental affiliations across B.Tech CSE and B.Tech AIML.
          </p>
        </Link>

        <Link
          href="/manager/students"
          className="bg-white p-6 rounded-2xl border border-[var(--border-grey)] hover:border-[#1e3a8a] transition-all shadow-xs group"
        >
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <GraduationCap className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-gray-900 group-hover:text-[#1e3a8a] flex items-center justify-between">
            <span>Student Roster</span>
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
          </h3>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
            View and edit student records — USN, Campus ID, Name, Phone number, and Department affiliation.
          </p>
        </Link>

        <Link
          href="/manager/subjects"
          className="bg-white p-6 rounded-2xl border border-[var(--border-grey)] hover:border-[#1e3a8a] transition-all shadow-xs group"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <BookOpen className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-gray-900 group-hover:text-[#1e3a8a] flex items-center justify-between">
            <span>Curriculum &amp; Teacher Assignment</span>
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
          </h3>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
            Create, edit, or delete subjects and assign specific teachers to each subject for the academic semester.
          </p>
        </Link>

        <Link
          href="/manager/timetable"
          className="bg-white p-6 rounded-2xl border border-[var(--border-grey)] hover:border-[#1e3a8a] transition-all shadow-xs group"
        >
          <div className="w-10 h-10 rounded-xl bg-cyan-50 text-[#1e3a8a] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Calendar className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-gray-900 group-hover:text-[#1e3a8a] flex items-center justify-between">
            <span>Academic Timetable &amp; Sessions</span>
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
          </h3>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
            Create weekly semester timetables and view live and completed sessions engaged by faculty across the semester.
          </p>
        </Link>

        <Link
          href="/manager/resets"
          className="bg-white p-6 rounded-2xl border border-[var(--border-grey)] hover:border-[#1e3a8a] transition-all shadow-xs group"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <KeyRound className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-gray-900 group-hover:text-[#1e3a8a] flex items-center justify-between">
            <span>Password Reset Dispatch</span>
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
          </h3>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
            Send password reset recovery links directly to faculty or students who have forgotten their credentials.
          </p>
        </Link>
        <Link
          href="/manager/approvals"
          className="bg-white p-6 rounded-2xl border border-[var(--border-grey)] hover:border-purple-600 transition-all shadow-xs group relative overflow-hidden"
        >
          {pendingApprovalsCount > 0 && (
            <span className="absolute top-3 right-3 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400 text-black">
              {pendingApprovalsCount} Pending
            </span>
          )}
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Award className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-gray-900 group-hover:text-purple-700 flex items-center justify-between">
            <span>OD &amp; Medical Approvals</span>
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
          </h3>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
            Review uploaded medical certificates and evaluate On Duty (OD) condonation requests from students.
          </p>
        </Link>
      </div>
    </div>
  );
}
