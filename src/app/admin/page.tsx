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

  const isHOD = user?.role === 'sub_admin' || user?.role === 'hod';

  useEffect(() => {
    const refresh = () => {
      const profiles = db.getProfiles();
      setFacultyCount(profiles.filter(p => p.role === 'faculty' || p.role === 'hod' || p.role === 'sub_admin' || p.role === 'program_manager').length);
      setStudentCount(profiles.filter(p => p.role === 'student').length);
      setDeptCount(db.getDepartments().length);
      setTotalRecords(db.getAttendanceRecords().length);
      setIsCurriculumActive(db.isCurriculumActive());
    };
    refresh();
    window.addEventListener('classtrack_data_synced', refresh);
    return () => window.removeEventListener('classtrack_data_synced', refresh);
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
              Institutional Leadership
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Yenepoya School of Engineering &amp; Technology
          </h1>
          <p className="text-xs text-blue-100 mt-1 flex items-center gap-2">
            <span>Signed in as: <strong>{user?.full_name}</strong></span>
            <span>•</span>
            <span>Designation: <strong>{isHOD ? 'HOD - CSE' : 'Dean / Academic Head'}</strong></span>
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
            <span>Curriculum &amp; Hierarchy</span>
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
