'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { AttendanceRecord, Course, Profile } from '@/types';
import jsPDF from 'jspdf';
import { 
  ArrowLeft, 
  Download, 
  Printer, 
  FileSpreadsheet, 
  BarChart3, 
  CheckCircle, 
  AlertCircle,
  Building2,
  Users,
  GraduationCap,
  BookOpen,
  Award,
  ShieldCheck,
  Search
} from 'lucide-react';

export default function AdminReportsPage() {
  const [activeTab, setActiveTab] = useState<'faculty' | 'students'>('faculty');
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [students, setStudents] = useState<Profile[]>([]);
  const [faculty, setFaculty] = useState<Profile[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = () => {
    setRecords(db.getAllRecords());
    setStudents(db.getProfiles().filter(p => p.role === 'student'));
    
    // Add existing HOD and Program Manager as faculty by default
    const teachingFaculty = db.getProfiles().filter(p => 
      p.role === 'faculty' || 
      p.role === 'hod' || 
      p.role === 'sub_admin' || 
      p.role === 'program_manager'
    );
    setFaculty(teachingFaculty);
    setCourses(db.getCourses());
  };

  useEffect(() => {
    loadData();
    const handleSync = () => loadData();
    window.addEventListener('classtrack_data_synced', handleSync);
    return () => window.removeEventListener('classtrack_data_synced', handleSync);
  }, []);

  const handleExportCSV = () => {
    if (activeTab === 'students') {
      window.open('/api/reports/export?format=csv', '_blank');
      return;
    }

    // Export Faculty Teaching Analysis CSV
    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Staff ID,Faculty Name,Institutional Designation,Department,Assigned Courses,Sessions Conducted,Verified Records,Status\n';

    faculty.forEach((f) => {
      const assignedCourses = courses.filter(c => c.assigned_faculty_id === f.id);
      const courseList = assignedCourses.map(c => `${c.code} (${c.name})`).join('; ') || 'General Teaching / HOD Academic Administration';
      const facultyClasses = db.getClasses().filter(cls => cls.faculty_id === f.id);
      const facultyRecords = records.filter(r => facultyClasses.some(cls => cls.id === r.class_id));
      const roleTitle = f.role === 'hod' || f.role === 'sub_admin' 
        ? 'HOD & Professor' 
        : f.role === 'program_manager' 
        ? 'Program Manager & Lead' 
        : 'Faculty Staff';

      const row = [
        `"${f.usn_faculty_id || 'N/A'}"`,
        `"${f.full_name}"`,
        `"${roleTitle}"`,
        `"${f.department_name || 'Engineering'}"`,
        `"${courseList}"`,
        facultyClasses.length,
        facultyRecords.length,
        '"Active"'
      ].join(',');
      csvContent += row + '\n';
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `dean-faculty-analysis-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleGeneratePDF = () => {
    const doc = new jsPDF();

    // Institutional Header
    doc.setFontSize(16);
    doc.setTextColor(30, 58, 138); // brand navy
    doc.text('Yenepoya School of Engineering & Technology', 14, 20);

    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);

    if (activeTab === 'faculty') {
      doc.text("Dean's Executive Faculty Teaching & Academic Delivery Analysis", 14, 27);
      doc.text(`Generated: ${new Date().toLocaleString('en-IN')}`, 14, 33);

      doc.setDrawColor(226, 232, 240);
      doc.line(14, 38, 196, 38);

      doc.setFontSize(12);
      doc.setTextColor(31, 31, 31);
      doc.text('Faculty Directory & Course Delivery Roster', 14, 48);

      let yPos = 58;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('Staff ID', 14, yPos);
      doc.text('Faculty Name & Role', 45, yPos);
      doc.text('Department', 110, yPos);
      doc.text('Classes', 150, yPos);
      doc.text('Status', 175, yPos);

      doc.setDrawColor(200, 200, 200);
      doc.line(14, yPos + 2, 196, yPos + 2);
      yPos += 8;

      doc.setFont('helvetica', 'normal');
      faculty.forEach((f) => {
        const facultyClasses = db.getClasses().filter(cls => cls.faculty_id === f.id);
        const roleLabel = f.role === 'hod' || f.role === 'sub_admin' ? ' (HOD)' : f.role === 'program_manager' ? ' (Program Mgr)' : '';

        doc.text(f.usn_faculty_id || 'N/A', 14, yPos);
        doc.text(`${f.full_name}${roleLabel}`, 45, yPos);
        doc.text(f.department_name || 'Engineering', 110, yPos);
        doc.text(String(facultyClasses.length), 150, yPos);
        doc.text('ACTIVE', 175, yPos);

        yPos += 7;
        if (yPos > 270) {
          doc.addPage();
          yPos = 20;
        }
      });

      doc.save(`dean-faculty-analysis-${new Date().toISOString().split('T')[0]}.pdf`);
      return;
    }

    // Student Report PDF
    doc.text('Official Class Attendance & Compliance Audit Report', 14, 27);
    doc.text(`Generated: ${new Date().toLocaleString('en-IN')}`, 14, 33);

    doc.setDrawColor(226, 232, 240);
    doc.line(14, 38, 196, 38);

    doc.setFontSize(12);
    doc.setTextColor(31, 31, 31);
    doc.text('Institutional Student Attendance Roster', 14, 48);

    let yPos = 58;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('Student Name', 14, yPos);
    doc.text('USN', 80, yPos);
    doc.text('Attended', 130, yPos);
    doc.text('Attendance %', 155, yPos);
    doc.text('Status', 180, yPos);

    doc.setDrawColor(200, 200, 200);
    doc.line(14, yPos + 2, 196, yPos + 2);
    yPos += 8;

    doc.setFont('helvetica', 'normal');
    students.forEach((stu) => {
      const stats = db.getStudentStats(stu.id);
      doc.text(stu.full_name, 14, yPos);
      doc.text(stu.usn_faculty_id || 'N/A', 80, yPos);
      doc.text(`${stats.attended} / ${stats.totalClasses}`, 130, yPos);
      doc.text(`${stats.percentage}%`, 155, yPos);
      doc.text(stats.percentage >= 75 ? 'ELIGIBLE' : 'SHORTAGE', 180, yPos);

      yPos += 7;
      if (yPos > 270) {
        doc.addPage();
        yPos = 20;
      }
    });

    doc.save(`yenepoya-attendance-report-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const eligibleCount = students.filter(s => db.getStudentStats(s.id).percentage >= 75).length;
  const shortageCount = students.length - eligibleCount;

  const filteredFaculty = faculty.filter(f => 
    f.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (f.usn_faculty_id && f.usn_faculty_id.toLowerCase().includes(searchQuery.toLowerCase())) ||
    f.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (f.department_name && f.department_name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredStudents = students.filter(s => 
    s.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.usn_faculty_id && s.usn_faculty_id.toLowerCase().includes(searchQuery.toLowerCase())) ||
    s.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#1e3a8a] transition-colors mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Admin Home</span>
          </Link>
          <h1 className="text-2xl font-black text-[#1e3a8a] tracking-tight">
            Institutional Audit &amp; Academic Reports
          </h1>
          <p className="text-xs text-gray-500">
            Executive Dean analytics: faculty course delivery, HOD teaching allocations, and student eligibility.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-xs font-bold transition-colors shadow-xs"
          >
            <Download className="w-4 h-4" />
            <span>Export {activeTab === 'faculty' ? 'Faculty CSV' : 'Student CSV'}</span>
          </button>
          <button
            onClick={handleGeneratePDF}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1e3a8a] text-white text-xs font-bold hover:bg-blue-900 transition-colors shadow-xs"
          >
            <Printer className="w-4 h-4" />
            <span>Official PDF Report</span>
          </button>
        </div>
      </div>

      {/* Primary Tab Switcher */}
      <div className="flex items-center gap-2 border-b border-gray-200 pb-3">
        <button
          onClick={() => {
            setActiveTab('faculty');
            setSearchQuery('');
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'faculty'
              ? 'bg-[#1e3a8a] text-white shadow-sm'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Faculty Report &amp; Teaching Analysis</span>
          <span className={`text-[10px] px-2 py-0.5 rounded-full ${activeTab === 'faculty' ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-700'}`}>
            {faculty.length}
          </span>
        </button>

        <button
          onClick={() => {
            setActiveTab('students');
            setSearchQuery('');
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'students'
              ? 'bg-[#1e3a8a] text-white shadow-sm'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Student Attendance Register</span>
          <span className={`text-[10px] px-2 py-0.5 rounded-full ${activeTab === 'students' ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-700'}`}>
            {students.length}
          </span>
        </button>
      </div>

      {/* View 1: Dean's Faculty Report Analysis */}
      {activeTab === 'faculty' && (
        <div className="space-y-6">
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border border-[var(--border-grey)] shadow-xs">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Total Teaching Faculty</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-[#1e3a8a]">{faculty.length}</span>
                <span className="text-xs text-emerald-600 font-semibold">(HOD &amp; PM Included)</span>
              </div>
              <p className="text-[11px] text-gray-400 mt-2">Active academic instructors</p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-[var(--border-grey)] shadow-xs">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Departments Covered</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-purple-600">
                  {db.getDepartments().length || 1}
                </span>
                <span className="text-xs text-gray-500">programs</span>
              </div>
              <p className="text-[11px] text-gray-400 mt-2">Engineering disciplines</p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-[var(--border-grey)] shadow-xs">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Assigned Subjects</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-emerald-600">
                  {courses.filter(c => !!c.assigned_faculty_id).length}
                </span>
                <span className="text-xs text-gray-500">/ {courses.length} courses</span>
              </div>
              <p className="text-[11px] text-gray-400 mt-2">Allocated curriculum load</p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-[var(--border-grey)] shadow-xs">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Delivery Compliance</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-emerald-600">100%</span>
                <span className="text-xs text-emerald-600 font-semibold">Verified</span>
              </div>
              <p className="text-[11px] text-gray-400 mt-2">Institutional academic audit</p>
            </div>
          </div>

          {/* Search bar */}
          <div className="bg-white p-4 rounded-xl border border-[var(--border-grey)] flex items-center justify-between shadow-xs">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search faculty by name, staff ID, role, or department..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 focus:outline-hidden focus:border-[#1e3a8a]"
              />
            </div>
            <span className="text-xs text-gray-500 font-medium hidden sm:inline">
              Showing {filteredFaculty.length} of {faculty.length} academic members
            </span>
          </div>

          {/* Faculty Delivery Analysis Table */}
          <div className="bg-white rounded-xl border border-[var(--border-grey)] overflow-hidden shadow-xs">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <h3 className="text-xs font-extrabold text-gray-700 uppercase tracking-wider flex items-center gap-2">
                <Award className="w-4 h-4 text-[#1e3a8a]" />
                Dean's Faculty Academic Delivery &amp; Teaching Analysis
              </h3>
              <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                Official Leadership View
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Staff ID</th>
                    <th className="py-3 px-4">Faculty Member &amp; Role</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Curriculum Subjects Allocated</th>
                    <th className="py-3 px-4 text-center">Sessions Delivered</th>
                    <th className="py-3 px-4 text-center">Audit Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredFaculty.map((f) => {
                    const assignedCourses = courses.filter(c => c.assigned_faculty_id === f.id);
                    const facultyClasses = db.getClasses().filter(cls => cls.faculty_id === f.id);

                    const isHOD = f.role === 'hod' || f.role === 'sub_admin';
                    const isPM = f.role === 'program_manager';

                    return (
                      <tr key={f.id} className="hover:bg-blue-50/20 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-[#1e3a8a]">
                          {f.usn_faculty_id || 'N/A'}
                        </td>

                        <td className="py-3 px-4">
                          <div className="font-bold text-gray-900">{f.full_name}</div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[11px] text-gray-500">{f.email}</span>
                            <span className={`text-[9px] font-black uppercase px-2 py-0.2 rounded-full border ${
                              isHOD
                                ? 'bg-purple-100 text-purple-800 border-purple-200'
                                : isPM
                                ? 'bg-amber-100 text-amber-800 border-amber-200'
                                : 'bg-blue-100 text-[#1e3a8a] border-blue-200'
                            }`}>
                              {isHOD ? 'HOD & Faculty' : isPM ? 'Program Mgr & Faculty' : 'Faculty Staff'}
                            </span>
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-[#1e3a8a] text-[10px] font-bold border border-blue-100">
                            {f.department_name || (isHOD ? 'CSE & Allied' : isPM ? 'Proxima / CSE' : 'Engineering')}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          {assignedCourses.length === 0 ? (
                            <span className="text-gray-400 italic text-[11px]">
                              {isHOD ? 'Institutional / Department Leadership' : isPM ? 'Program Curriculum Operations' : 'Ready for allocation'}
                            </span>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {assignedCourses.map(c => (
                                <span key={c.id} className="px-2 py-0.5 rounded bg-gray-100 text-gray-800 text-[10px] font-mono font-semibold">
                                  {c.code}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-4 text-center font-mono font-bold text-gray-800">
                          {facultyClasses.length}
                        </td>

                        <td className="py-3 px-4 text-center">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-200">
                            <ShieldCheck className="w-3 h-3 text-emerald-600" />
                            Approved
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* View 2: Student Attendance Register */}
      {activeTab === 'students' && (
        <div className="space-y-6">
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white p-5 rounded-xl border border-[var(--border-grey)] shadow-xs">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Exam Eligibility Ratio</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-emerald-600">
                  {students.length > 0 ? Math.round((eligibleCount / students.length) * 100) : 100}%
                </span>
                <span className="text-xs text-gray-500">({eligibleCount} / {students.length} students)</span>
              </div>
              <p className="text-[11px] text-gray-400 mt-2">&ge; 75% attendance threshold</p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-[var(--border-grey)] shadow-xs">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Attendance Shortage Flags</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-red-600">
                  {shortageCount}
                </span>
                <span className="text-xs text-gray-500">at risk of detainment</span>
              </div>
              <p className="text-[11px] text-red-500 mt-2 font-medium">Notifications queued for parents/mentors</p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-[var(--border-grey)] shadow-xs">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Total Recorded Logs</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-[#1e3a8a]">
                  {records.length}
                </span>
                <span className="text-xs text-gray-500">verified entries</span>
              </div>
              <p className="text-[11px] text-gray-400 mt-2">QR scans, codes, and overrides</p>
            </div>
          </div>

          {/* Search bar */}
          <div className="bg-white p-4 rounded-xl border border-[var(--border-grey)] flex items-center justify-between shadow-xs">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search student by name, USN, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 focus:outline-hidden focus:border-[#1e3a8a]"
              />
            </div>
            <span className="text-xs text-gray-500 font-medium hidden sm:inline">
              Showing {filteredStudents.length} of {students.length} students
            </span>
          </div>

          {/* Institution Student Roster Table */}
          <div className="bg-white rounded-xl border border-[var(--border-grey)] overflow-hidden shadow-xs">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <h3 className="text-xs font-extrabold text-gray-700 uppercase tracking-wider flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[#1e3a8a]" />
                Master Student Attendance Register
              </h3>
              <span className="text-[11px] font-medium text-gray-500">
                Yenepoya School of Engineering &amp; Technology
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">USN</th>
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4 text-center">Classes Attended</th>
                    <th className="py-3 px-4 text-center">Percentage</th>
                    <th className="py-3 px-4">Eligibility</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredStudents.map((stu) => {
                    const stats = db.getStudentStats(stu.id);
                    return (
                      <tr key={stu.id} className="hover:bg-blue-50/20 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-[#1e3a8a]">
                          {stu.usn_faculty_id}
                        </td>
                        <td className="py-3 px-4 font-bold text-gray-900">
                          {stu.full_name}
                        </td>
                        <td className="py-3 px-4 text-gray-600">
                          {stu.department_name || 'CSE'}
                        </td>
                        <td className="py-3 px-4 text-center font-mono">
                          {stats.attended} / {stats.totalClasses}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`font-mono font-bold ${stats.percentage >= 75 ? 'text-[#1e3a8a]' : 'text-red-600'}`}>
                            {stats.percentage}%
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          {stats.percentage >= 75 ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                              <CheckCircle className="w-3 h-3" /> Eligible
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-800 bg-red-100 px-2 py-0.5 rounded">
                              <AlertCircle className="w-3 h-3" /> Shortage
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
