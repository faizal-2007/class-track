'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/context/AuthContext';
import { usePathname } from 'next/navigation';
import { db } from '@/lib/db';
import { CurriculumSettings } from '@/types';
import { 
  LogOut, 
  User, 
  Calendar, 
  Clock, 
  QrCode, 
  BarChart3, 
  ShieldCheck, 
  BookOpen, 
  Users,
  RefreshCw,
  Award
} from 'lucide-react';

export default function Navbar() {
  const { user, role, logout } = useAuth();
  const pathname = usePathname();
  const [curriculumSettings, setCurriculumSettings] = useState<CurriculumSettings | null>(null);

  useEffect(() => {
    setCurriculumSettings(db.getCurriculumSettings());
  }, [pathname]);

  const getNavLinks = () => {
    if (role === 'admin' || role === 'dean' || role === 'sub_admin' || role === 'hod') {
      return [
        { label: 'Overview', href: '/admin', icon: ShieldCheck },
        { label: 'Faculty', href: '/admin/faculty', icon: Users },
        { label: 'Students', href: '/admin/students', icon: BookOpen },
        { label: 'Departments', href: '/admin/departments', icon: Calendar },
        { label: 'Reports', href: '/admin/reports', icon: BarChart3 },
      ];
    }
    if (role === 'program_manager') {
      return [
        { label: 'Manager Hub', href: '/manager', icon: ShieldCheck },
        { label: 'Faculty', href: '/manager/faculty', icon: Users },
        { label: 'Students', href: '/manager/students', icon: BookOpen },
        { label: 'Subjects & Teachers', href: '/manager/subjects', icon: BookOpen },
        { label: 'Timetable', href: '/manager/timetable', icon: Calendar },
        { label: 'OD & Leaves', href: '/manager/approvals', icon: Award },
        { label: 'Password Reset', href: '/manager/resets', icon: RefreshCw },
      ];
    }
    if (role === 'faculty') {
      return [
        { label: 'Classes', href: '/faculty', icon: Clock },
        { label: 'Timetable', href: '/faculty/classes', icon: Calendar },
        { label: 'Students', href: '/faculty/students', icon: Users },
        { label: 'Calendar', href: '/faculty/calendar', icon: Calendar },
        { label: 'Reports', href: '/faculty/reports', icon: BarChart3 },
      ];
    }
    if (role === 'student') {
      return [
        { label: 'Dashboard', href: '/student', icon: Clock },
        { label: 'Timetable', href: '/student/timetable', icon: Calendar },
        { label: 'Scan QR', href: '/student/scan', icon: QrCode },
        { label: 'History', href: '/student/history', icon: BarChart3 },
      ];
    }
    return [];
  };

  const navLinks = getNavLinks();

  const getHomeHref = () => {
    if (!user) return '/login';
    if (role === 'admin' || role === 'dean' || role === 'sub_admin' || role === 'hod') return '/admin';
    if (role === 'program_manager') return '/manager';
    return `/${role}`;
  };

  return (
    <header className="sticky top-0 z-50 bg-[var(--bg-white)] border-b border-[var(--border-grey)] shadow-xs">
      {/* Top institutional strip */}
      <div className="bg-[#1e3a8a] text-white text-[11px] px-4 py-1.5 flex justify-between items-center tracking-wide font-medium">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#92d40e] animate-pulse"></span>
          <span>
            Yenepoya School of Engineering &amp; Technology
            {!curriculumSettings?.is_deleted && curriculumSettings?.partner_name && (
              <span className="text-[#92d40e] font-bold"> × {curriculumSettings.partner_name}</span>
            )} — Academic Attendance Portal
          </span>
        </div>
        <div className="hidden sm:flex items-center gap-2.5 text-[11px] text-blue-100">
          <span>Yenepoya (Deemed to be University)</span>
          <span>•</span>
          <span className="text-[#92d40e] font-semibold">
            {curriculumSettings?.academic_year ? `Academic Term ${curriculumSettings.academic_year}` : 'Academic Term 2025–26'}
          </span>
        </div>
      </div>

      {/* Main Brand & User Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-14 sm:h-16 gap-4">
          {/* Logo & App Name */}
          <Link href={getHomeHref()} className="flex items-center gap-3 shrink-0 group">
            <Image
              src="/logo.png"
              alt="Yenepoya School of Engineering & Technology"
              width={171}
              height={53}
              className="h-10 sm:h-11 w-auto object-contain shrink-0"
              priority
            />
            <div className="hidden sm:flex flex-col justify-center pl-3 border-l border-[var(--border-grey)] shrink-0">
              <span className="font-extrabold text-[15px] leading-tight tracking-tight text-[var(--brand-navy)] flex items-center gap-1.5 whitespace-nowrap">
                <span>Class Track</span>
                <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#92d40e]/20 text-[#4e7900] border border-[#92d40e]/40 leading-none">
                  Live
                </span>
              </span>
              {!curriculumSettings?.is_deleted && curriculumSettings?.partner_name ? (
                <p className="text-[10px] text-gray-500 font-medium whitespace-nowrap mt-0.5">
                  EduTech Partner: <strong className="text-[#1e3a8a]">{curriculumSettings.partner_name}</strong>
                </p>
              ) : (
                <p className="text-[10px] text-gray-500 font-medium whitespace-nowrap mt-0.5">
                  Official Institutional Portal
                </p>
              )}
            </div>
          </Link>

          {/* User profile & logout */}
          {user ? (
            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-[var(--text-dark)] leading-tight whitespace-nowrap">
                  {user.full_name}
                </p>
                <div className="flex items-center justify-end gap-1.5 mt-0.5 whitespace-nowrap">
                  {user.usn_faculty_id && (
                    <span className="text-[10px] font-mono text-gray-500 uppercase">{user.usn_faculty_id}</span>
                  )}
                  <span className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded leading-none ${
                    user.role === 'dean' || user.role === 'admin'
                      ? 'bg-purple-100 text-purple-700' 
                      : user.role === 'sub_admin' || user.role === 'hod'
                      ? 'bg-blue-100 text-blue-800'
                      : user.role === 'program_manager'
                      ? 'bg-amber-100 text-amber-800'
                      : user.role === 'faculty' 
                      ? 'bg-teal-100 text-teal-800' 
                      : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {user.role === 'dean'
                      ? 'Dean'
                      : user.role === 'sub_admin' || user.role === 'hod'
                      ? 'HOD'
                      : user.role === 'program_manager'
                      ? 'Program Mgr'
                      : user.role === 'faculty'
                      ? 'Faculty'
                      : user.role === 'admin'
                      ? 'Admin'
                      : 'Student'}
                  </span>
                </div>
              </div>
              <button
                onClick={logout}
                title="Sign out"
                className="p-2 rounded-lg border border-[var(--border-grey)] text-gray-600 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="px-4 py-2 rounded-lg bg-[var(--brand-navy)] text-white text-xs font-semibold hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>

      {/* Evenly Spaced Desktop Navigation Bar */}
      {user && (
        <nav className="hidden md:block border-t border-gray-100 bg-gray-50/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5">
            <div className="flex items-center justify-between gap-2 overflow-x-auto scrollbar-none">
              {navLinks.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                      isActive
                        ? 'bg-[#1e3a8a] text-white shadow-xs'
                        : 'text-gray-700 hover:text-[#1e3a8a] hover:bg-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>
      )}

      {/* Mobile navigation bottom bar for responsive student/faculty use */}
      {user && (
        <div className="md:hidden border-t border-[var(--border-grey)] bg-white px-2 py-1.5 flex justify-around">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center py-1 px-2 rounded-md text-[10px] font-medium transition-colors ${
                  isActive ? 'text-[#1e3a8a] font-bold' : 'text-gray-500'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-[#1e3a8a]' : 'text-gray-400'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
