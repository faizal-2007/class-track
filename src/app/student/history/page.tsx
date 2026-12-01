'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/db';
import { AttendanceRecord } from '@/types';
import { parseSemesterNumber } from '@/lib/semesterUtils';
import { 
  ArrowLeft, 
  Calendar, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  QrCode, 
  KeyRound, 
  UserCheck,
  Search,
  Filter,
  Award,
  FileText,
  FileCheck,
  ShieldCheck,
  ExternalLink
} from 'lucide-react';

export default function StudentHistoryPage() {
  const { user } = useAuth();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selectedSem, setSelectedSem] = useState<string>(() =>
    user?.semester ? String(user.semester) : 'all'
  );
  const [searchQuery, setSearchQuery] = useState('');

  const currentSem = user?.semester ? Number(user.semester) : 1;

  useEffect(() => {
    if (user) {
      const studentRecords = db.getRecordsForStudent(user.id);
      setRecords(studentRecords);
      if (user.semester) {
        setSelectedSem(String(user.semester));
      }
    }
  }, [user]);

  const getRecordSemester = (r: AttendanceRecord): number | undefined => {
    if (r.class_id) {
      const cls = db.getClassById(r.class_id);
      if (cls?.semester) return cls.semester;
    }
    if (r.course_code) {
      const crs = db.getCourses().find((c) => c.code === r.course_code);
      if (crs?.semester) return parseSemesterNumber(crs.semester, crs.code);
      return parseSemesterNumber(undefined, r.course_code);
    }
    return undefined;
  };

  const filteredRecords = records.filter(r => {
    const recSem = getRecordSemester(r);
    const matchesSemester =
      selectedSem === 'all' || !recSem || recSem === Number(selectedSem);

    const matchesStatus = filterStatus === 'all' || 
      (filterStatus === 'present' && r.status === 'present') ||
      (filterStatus === 'late' && r.status === 'late') ||
      (filterStatus === 'od' && (r.status === 'pending_od' || (r.status === 'excused' && r.verification_method === 'od_request') || r.status === 'rejected_od')) ||
      (filterStatus === 'medical' && (r.status === 'pending_medical' || (r.status === 'excused' && r.verification_method === 'medical_request') || r.status === 'rejected_medical')) ||
      (filterStatus === 'absent' && r.status === 'absent');

    const matchesSearch = !searchQuery || 
      (r.course_code && r.course_code.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (r.course_name && r.course_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (r.verification_method && r.verification_method.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (r.od_event_name && r.od_event_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (r.status && r.status.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesSemester && matchesStatus && matchesSearch;
  });

  const getMethodBadge = (record: AttendanceRecord) => {
    if (record.verification_method === 'od_request' || record.status === 'pending_od') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-100">
          <Award className="w-3 h-3" /> On Duty (OD)
        </span>
      );
    }
    if (record.verification_method === 'medical_request' || record.status === 'pending_medical') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
          <FileText className="w-3 h-3" /> Medical Leave
        </span>
      );
    }
    if (record.verification_method === 'qr_scan') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
          <QrCode className="w-3 h-3" /> QR Scan
        </span>
      );
    }
    if (record.verification_method === 'numeric_code') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded border border-cyan-100">
          <KeyRound className="w-3 h-3" /> 6-Digit Code
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-100">
        <UserCheck className="w-3 h-3" /> Faculty Override
      </span>
    );
  };

  const getStatusBadge = (record: AttendanceRecord) => {
    const status = record.status;
    if (status === 'present') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800">
          <CheckCircle className="w-3.5 h-3.5" /> Present
        </span>
      );
    }
    if (status === 'late') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-800">
          <Clock className="w-3.5 h-3.5" /> Late
        </span>
      );
    }
    if (status === 'excused') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-purple-100 text-purple-800">
          <CheckCircle className="w-3.5 h-3.5" /> Excused (Credit)
        </span>
      );
    }
    if (status === 'pending_od') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-blue-100 text-blue-800">
          <Clock className="w-3.5 h-3.5" /> OD Pending
        </span>
      );
    }
    if (status === 'pending_medical') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-cyan-100 text-cyan-800">
          <Clock className="w-3.5 h-3.5" /> Med Pending
        </span>
      );
    }
    if (status === 'rejected_od' || status === 'rejected_medical') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-red-100 text-red-800">
          <AlertCircle className="w-3.5 h-3.5" /> Rejected
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-red-100 text-red-800">
        <AlertCircle className="w-3.5 h-3.5" /> Absent
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/student"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#1e3a8a] transition-colors mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </Link>
          <h1 className="text-2xl font-black text-[#1e3a8a] tracking-tight">
            Personal Attendance Log
          </h1>
          <p className="text-xs text-gray-500">
            Chronological record of verified class attendance, On Duty (OD) applications, and medical certificates.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-xs flex items-center gap-2">
            <span className="text-gray-400">Total Entries:</span>
            <strong className="text-gray-900 font-mono">{records.length}</strong>
          </div>
        </div>
      </div>

      {/* Filter and search bar */}
      <div className="bg-white p-4 rounded-xl border border-[var(--border-grey)] flex flex-col sm:flex-row gap-3 items-center justify-between shadow-xs">
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search subject, OD, or method..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 focus:outline-hidden focus:border-[#1e3a8a]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-gray-400" />
          <span className="text-xs text-gray-500">Semester:</span>
          <select
            value={selectedSem}
            onChange={(e) => setSelectedSem(e.target.value)}
            className="text-xs font-semibold border border-blue-200 rounded-lg px-2.5 py-1.5 bg-blue-50/40 text-[#1e3a8a] focus:outline-hidden focus:border-[#1e3a8a]"
          >
            <option value={String(currentSem)}>
              Sem {currentSem} (Current)
            </option>
            {Array.from({ length: Math.max(0, currentSem - 1) }, (_, idx) => currentSem - 1 - idx).map(
              (pastSem) => (
                <option key={pastSem} value={String(pastSem)}>
                  Sem {pastSem} (Past)
                </option>
              )
            )}
            <option value="all">All Semesters</option>
          </select>

          <span className="text-xs text-gray-500 ml-1">Status:</span>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-hidden focus:border-[#1e3a8a]"
          >
            <option value="all">All Records</option>
            <option value="present">Present Only</option>
            <option value="late">Late Only</option>
            <option value="od">On Duty (OD) Records</option>
            <option value="medical">Medical Certificates</option>
            <option value="absent">Absent</option>
          </select>
        </div>
      </div>

      {/* Records table */}
      <div className="bg-white rounded-xl border border-[var(--border-grey)] overflow-hidden shadow-xs">
        {filteredRecords.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500">
            No attendance entries matching criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Method / Category</th>
                  <th className="py-3 px-4">Notes &amp; Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-gray-900">
                        {new Date(rec.marked_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </div>
                      <div className="font-mono text-[10px] text-gray-400">
                        {new Date(rec.marked_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-[#1e3a8a] bg-blue-50 px-1.5 py-0.5 rounded text-[10px]">
                        {rec.course_code || 'ACAD'}
                      </span>
                      <p className="font-semibold text-gray-800 text-[11px] mt-0.5">
                        {rec.course_name || 'Academic Class'}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      {getStatusBadge(rec)}
                    </td>
                    <td className="py-3 px-4">
                      {getMethodBadge(rec)}
                    </td>
                    <td className="py-3 px-4 text-gray-600 max-w-xs">
                      {rec.od_event_name && (
                        <p className="font-medium text-gray-900">Event: {rec.od_event_name}</p>
                      )}
                      {rec.od_reason && (
                        <p className="text-[11px] text-gray-500">OD: {rec.od_reason}</p>
                      )}
                      {rec.medical_reason && (
                        <p className="text-[11px] text-gray-500">Medical: {rec.medical_reason}</p>
                      )}
                      {rec.rejection_reason && (
                        <p className="text-[10px] text-red-600 font-medium">Rejection Remarks: {rec.rejection_reason}</p>
                      )}
                      {rec.medical_certificate_url && (
                        <a
                          href={rec.medical_certificate_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] font-bold text-emerald-700 hover:underline flex items-center gap-1 mt-1"
                        >
                          <FileCheck className="w-3 h-3" />
                          <span>View Certificate</span>
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
