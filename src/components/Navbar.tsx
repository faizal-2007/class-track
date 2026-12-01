'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/context/AuthContext';
import { usePathname } from 'next/navigation';
import { db } from '@/lib/db';
import { CurriculumSettings } from '@/types';
import {
  formatTestCountdown,
  parseCalendarNotifications,
  ParsedPortalNotification,
} from '@/lib/notifications';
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
  Award,
  Bell,
  CalendarClock,
  Megaphone,
  X
} from 'lucide-react';

export default function Navbar() {
  const { user, role, logout } = useAuth();
  const pathname = usePathname();
  const [curriculumSettings, setCurriculumSettings] = useState<CurriculumSettings | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [activeNotifs, setActiveNotifs] = useState<ParsedPortalNotification[]>([]);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCurriculumSettings(db.getCurriculumSettings());
    setNotifOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (role !== 'student') {
      setActiveNotifs([]);
      return;
    }

    const refresh = () => {
      const parsed = parseCalendarNotifications(db.getCalendar(), user?.semester, new Date());
      setActiveNotifs(parsed.allActive);
    };

    refresh();
    const timer = setInterval(refresh, 30000);
    window.addEventListener('classtrack:notifications-updated', refresh);
    window.addEventListener('focus', refresh);

    return () => {
      clearInterval(timer);
      window.removeEventListener('classtrack:notifications-updated', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [role, user?.semester, pathname]);

  useEffect(() => {
    if (!notifOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notifOpen]);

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
              {role === 'student' && (
                <div className="relative" ref={popoverRef}>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(prev => !prev)}
                    title="Notifications & Test Reminders"
                    className="relative p-2 rounded-lg border border-[var(--border-grey)] text-gray-600 hover:text-[var(--primary-blue)] hover:bg-blue-50 transition-colors shrink-0"
                  >
                    <Bell className="w-4 h-4" />
                    {activeNotifs.length > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-600 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                        {activeNotifs.length}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-[var(--border-grey)] shadow-xl z-50 overflow-hidden">
                      <div className="px-4 py-3 border-b border-gray-100 bg-slate-50 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Bell className="w-4 h-4 text-[var(--primary-blue)]" />
                          <span className="text-xs font-bold text-gray-900">
                            Notifications & Test Reminders ({activeNotifs.length})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setNotifOpen(false)}
                          className="p-1 rounded text-gray-400 hover:text-gray-700"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                        {activeNotifs.length === 0 ? (
                          <div className="p-5 text-center text-xs text-gray-500">
                            No active notifications or test reminders right now.
                          </div>
                        ) : (
                          activeNotifs.map(item => (
                            <div key={item.id} className="p-3.5 hover:bg-gray-50/70 transition-colors">
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    item.category === 'test_reminder'
                                      ? 'bg-amber-100 text-amber-900'
                                      : 'bg-blue-100 text-blue-900'
                                  }`}
                                >
                                  {item.category === 'test_reminder' ? (
                                    <>
                                      <CalendarClock className="w-3 h-3" />
                                      {formatTestCountdown(item.startDate, item.testTime)}
                                    </>
                                  ) : (
                                    <>
                                      <Megaphone className="w-3 h-3" />
                                      All Day Notice
                                    </>
                                  )}
                                </span>
                                <span className="text-[10px] font-mono text-gray-400">
                                  {item.startDate}
                                </span>
                              </div>
                              <p className="text-xs font-bold text-gray-900">{item.title}</p>
                              {item.courseName && (
                                <p className="text-[11px] font-medium text-amber-800 mt-0.5">
                                  {item.courseCode ? `${item.courseCode} — ` : ''}
                                  {item.courseName}
                                </p>
                              )}
                              {item.message && (
                                <p className="text-[11px] text-gray-600 mt-1 line-clamp-2">
                                  {item.message}
                                </p>
                              )}
                              {item.postedByName && (
                                <p className="text-[10px] text-gray-400 mt-1">
                                  By {item.postedByName}
                                  {item.postedByRole ? ` (${item.postedByRole})` : ''}
                                </p>
                              )}
                            </div>
                          ))
                        )}
                      </div>

                      <Link
                        href="/student"
                        onClick={() => setNotifOpen(false)}
                        className="block px-4 py-2.5 text-center text-[11px] font-bold text-[var(--primary-blue)] bg-blue-50/60 hover:bg-blue-50 border-t border-gray-100"
                      >
                        Open Student Portal
                      </Link>
                    </div>
                  )}
                </div>
              )}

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
