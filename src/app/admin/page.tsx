'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/db';
import { 
  Users, 
  GraduationCap, 
  Building2, 
  BarChart3, 
  ShieldCheck, 
  Upload, 
  FileSpreadsheet,
  ArrowRight,
  BookOpen,
  Calendar,
  Settings
} from 'lucide-react';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [facultyCount, setFacultyCount] = useState(0);
  const [studentCount, setStudentCount] = useState(0);
  const [deptCount, setDeptCount] = useState(0);
  const [totalRecords, setTotalRecords] = useState(0);
  const [isCurriculumActive, setIsCurriculumActive] = useState(true);

  const isSubAdmin = user?.role === 'sub_admin';

  useEffect(() => {
    const profiles = db.getProfiles();
    setFacultyCount(profiles.filter(p => p.role === 'faculty').length);
    setStudentCount(profiles.filter(p => p.role === 'student').length);
    setDeptCount(db.getDepartments().length);
    setTotalRecords(db.getAttendanceRecords().length);
    setIsCurriculumActive(db.isCurriculumActive());
  }, []);

  return (
    <div className="space-y-6">
      {/* Institutional Top Banner */}
      <div className="bg-gradient-to-r from-[#1e3a8a] via-[#1b9aaa] to-[#204060] text-white rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[11px] font-bold tracking-wider uppercase px-2.5 py-1 rounded bg-[#92d40e] text-black">
              Executive Administration
            </span>
            <span className="text-[11px] font-bold tracking-wider uppercase px-2.5 py-1 rounded bg-white/20 text-white border border-white/20">
              Rank 1 &amp; 2 Governance
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Yenepoya School of Engineering &amp; Technology
          </h1>
          <p className="text-xs text-blue-100 mt-1 flex items-center gap-2">
            <span>Signed in as: <strong>{user?.full_name}</strong></span>
            <span>•</span>
            <span>Designation: <strong>{isSubAdmin ? 'HOD - CSE / Sub-Admin' : 'Dean / Academic Head'}</strong></span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/departments"
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors border border-white/20 flex items-center gap-2"
          >
            <Settings className="w-4 h-4" />
            <span>Curriculum &amp; Schemes</span>
          </Link>
          <Link
            href="/admin/students"
            className="px-4 py-2.5 rounded-xl bg-[#92d40e] text-black font-extrabold text-xs hover:bg-[#85c20c] transition-all shadow-md flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            <span>Bulk CSV Import</span>
          </Link>
        </div>
      </div>

      {/* Institutional Leadership Hierarchy Bar */}
      <div className="bg-white p-4 rounded-xl border border-[var(--border-grey)] shadow-xs">
        <p className="text-[11px] font-extrabold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#1e3a8a]" />
          <span>Institutional Governance &amp; Administrative Hierarchy</span>
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
          <div className={`p-2.5 rounded-lg border flex flex-col justify-between ${
            user?.role === 'dean' || user?.role === 'admin'
              ? 'bg-purple-50 border-purple-300 ring-2 ring-purple-400/30'
              : 'bg-gray-50 border-gray-200'
          }`}>
            <div>
              <span className="text-[10px] font-black uppercase text-purple-700 bg-purple-100 px-1.5 py-0.5 rounded">1. Dean</span>
              <p className="font-bold text-gray-900 mt-1">Dr. R. G. D&apos;Souza</p>
            </div>
            <p className="text-[10px] text-gray-500 mt-1">Executive Head of Institution</p>
          </div>

          <div className={`p-2.5 rounded-lg border flex flex-col justify-between ${
            user?.role === 'sub_admin'
              ? 'bg-blue-50 border-blue-300 ring-2 ring-blue-400/30'
              : 'bg-gray-50 border-gray-200'
          }`}>
            <div>
              <span className="text-[10px] font-black uppercase text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded">2. HOD (Sub-Admin)</span>
              <p className="font-bold text-gray-900 mt-1">Dr. Prabhakara B. K</p>
            </div>
            <p className="text-[10px] text-gray-500 mt-1">Sub-Admin &amp; HOD CSE</p>
          </div>

          <div className="p-2.5 rounded-lg border border-gray-200 bg-gray-50 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-black uppercase text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">3. Program Mgr</span>
              <p className="font-bold text-gray-900 mt-1">Mr. Yashwin V Shettighar</p>
            </div>
            <p className="text-[10px] text-gray-500 mt-1">EduTech Partner Lead</p>
          </div>

          <div className="p-2.5 rounded-lg border border-gray-200 bg-gray-50 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-black uppercase text-teal-700 bg-teal-100 px-1.5 py-0.5 rounded">4. Faculty</span>
              <p className="font-bold text-gray-900 mt-1">Teaching Staff ({facultyCount})</p>
            </div>
            <p className="text-[10px] text-gray-500 mt-1">
              {facultyCount > 0 ? `${facultyCount} Active Instructors` : 'Ready for onboarding'}
            </p>
          </div>

          <div className="p-2.5 rounded-lg border border-gray-200 bg-gray-50 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-black uppercase text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">5. Students</span>
              <p className="font-bold text-gray-900 mt-1">Cohorts ({studentCount})</p>
            </div>
            <p className="text-[10px] text-gray-500 mt-1">
              {studentCount > 0 ? `${studentCount} Enrolled Students` : 'Ready for CSV import'}
            </p>
          </div>
        </div>
      </div>

      {/* Top 4 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-[var(--border-grey)] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Total Students</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <GraduationCap className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-gray-900 mt-2">{studentCount}</p>
          <p className="text-[11px] text-gray-400 mt-1">Enrolled across cohorts</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[var(--border-grey)] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Faculty Members</span>
            <div className="p-2 bg-blue-50 text-[#1e3a8a] rounded-lg">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-gray-900 mt-2">{facultyCount}</p>
          <p className="text-[11px] text-gray-400 mt-1">Approved teaching staff</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[var(--border-grey)] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Departments</span>
            <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-gray-900 mt-2">{deptCount}</p>
          <p className="text-[11px] text-gray-400 mt-1">
            {deptCount > 0 ? `${deptCount} Active Programs` : 'Ready to configure'}
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[var(--border-grey)] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Total Logs</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <BarChart3 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-gray-900 mt-2">{totalRecords}</p>
          <p className="text-[11px] text-gray-400 mt-1">Verified attendance records</p>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Link
          href="/admin/departments"
          className="bg-white p-6 rounded-2xl border border-[var(--border-grey)] hover:border-[#1e3a8a] transition-all shadow-xs group"
        >
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Building2 className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-gray-900 group-hover:text-[#1e3a8a] flex items-center justify-between">
            <span className="flex items-center gap-2">
              <span>Curriculum &amp; Hierarchy</span>
              {!isCurriculumActive && (
                <span className="text-[10px] font-black uppercase text-red-600 bg-red-50 px-1.5 py-0.5 rounded border border-red-200">
                  Inactive / Deleted
                </span>
              )}
            </span>
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
          </h3>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
            Configure departments, curriculum offerings, courses, semester cohorts, and upload the official Program Structure PDF.
          </p>
        </Link>

        <Link
          href="/admin/faculty"
          className="bg-white p-6 rounded-2xl border border-[var(--border-grey)] hover:border-[#1e3a8a] transition-all shadow-xs group"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1e3a8a] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-gray-900 group-hover:text-[#1e3a8a] flex items-center justify-between">
            <span>Faculty Management</span>
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
          </h3>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
            Create and onboard faculty profiles, allocate departments, and configure teaching credentials.
          </p>
        </Link>

        <Link
          href="/admin/students"
          className="bg-white p-6 rounded-2xl border border-[var(--border-grey)] hover:border-[#1e3a8a] transition-all shadow-xs group"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <GraduationCap className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-gray-900 group-hover:text-[#1e3a8a] flex items-center justify-between">
            <span>Student Roster &amp; Import</span>
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
          </h3>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
            Bulk-import entire class cohorts via CSV spreadsheets and manage section enrollments.
          </p>
        </Link>

        <Link
          href="/faculty/calendar"
          className="bg-white p-6 rounded-2xl border border-[var(--border-grey)] hover:border-[#1e3a8a] transition-all shadow-xs group"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Calendar className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-gray-900 group-hover:text-[#1e3a8a] flex items-center justify-between">
            <span>Academic Calendar</span>
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
          </h3>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
            Schedule academic semester dates, internal assessment schedules, exams, and holidays.
          </p>
        </Link>
      </div>
    </div>
  );
}
