'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { Department, Profile, Section } from '@/types';
import {
  ACADEMIC_YEAR_LEVELS,
  DEFAULT_ACADEMIC_BATCHES,
  getAcademicYearLevelFromSemester,
  getSemestersForAcademicYearLevel,
} from '@/lib/semesterUtils';
import { 
  ArrowLeft, 
  Search, 
  Upload, 
  CheckCircle, 
  Check,
  Download, 
  Edit3, 
  X, 
  Save, 
  User, 
  Mail, 
  Phone, 
  Building2, 
  GraduationCap,
  Trash2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Plus,
  Layers,
  Sparkles
} from 'lucide-react';

interface StudentManagerViewProps {
  portalRole: 'admin' | 'manager' | 'faculty';
}

function getYearFromSemester(sem: number): string {
  if (sem <= 2) return '1st Year';
  if (sem <= 4) return '2nd Year';
  if (sem <= 6) return '3rd Year';
  return '4th Year';
}

export default function StudentManagerView({ portalRole }: StudentManagerViewProps) {
  const [students, setStudents] = useState<Profile[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('all');
  const [selectedSemesterFilter, setSelectedSemesterFilter] = useState('all');
  const [selectedYearFilter, setSelectedYearFilter] = useState('all');
  const [selectedSectionFilter, setSelectedSectionFilter] = useState('all');
  const [sortField, setSortField] = useState<'full_name' | 'usn_faculty_id' | 'campus_id' | 'department_name' | 'phone' | 'semester'>('full_name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  // Add Student Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [addName, setAddName] = useState('');
  const [addUsn, setAddUsn] = useState('');
  const [addCampusId, setAddCampusId] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addPhone, setAddPhone] = useState('');
  const [addDeptId, setAddDeptId] = useState('');
  const [addYear, setAddYear] = useState('2nd Year');
  const [addAcademicYearBatch, setAddAcademicYearBatch] = useState('2025-26');
  const [addSemester, setAddSemester] = useState(3);
  const [addSection, setAddSection] = useState('Section A');
  const [addCustomSection, setAddCustomSection] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [addSuccess, setAddSuccess] = useState<string | null>(null);
  const [isSubmittingAdd, setIsSubmittingAdd] = useState(false);

  // Edit Student Modal state
  const [editingStudent, setEditingStudent] = useState<Profile | null>(null);
  const [editUsn, setEditUsn] = useState('');
  const [editCampusId, setEditCampusId] = useState('');
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editDeptId, setEditDeptId] = useState('');
  const [editYear, setEditYear] = useState('2nd Year');
  const [editAcademicYearBatch, setEditAcademicYearBatch] = useState('2025-26');
  const [editSemester, setEditSemester] = useState(3);
  const [editSection, setEditSection] = useState('Section A');
  const [editCustomSection, setEditCustomSection] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalSuccess, setModalSuccess] = useState<string | null>(null);

  // CSV Bulk Import Modal
  const [showImportModal, setShowImportModal] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [importSummary, setImportSummary] = useState<string | null>(null);

  // Multi-select and Bulk Delete state
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const refreshData = () => {
    setStudents(db.getProfiles().filter((p) => p.role === 'student'));
    const depts = db.getDepartments();
    setDepartments(depts);
    setSections(db.getSections());
    if (depts.length > 0 && !addDeptId) {
      setAddDeptId(depts[0].id);
    }
  };

  useEffect(() => {
    refreshData();
    void db.syncWithDatabase().then(refreshData).catch(() => {});
    window.addEventListener('classtrack_data_synced', refreshData);
    return () => window.removeEventListener('classtrack_data_synced', refreshData);
  }, []);

  // Handle USN change in Add form to auto-derive campus ID & email
  const handleAddUsnChange = (val: string) => {
    const usn = val.toUpperCase();
    setAddUsn(usn);
    const clean = usn.replace(/[^A-Z0-9]/g, '');
    if (!addCampusId || addCampusId.startsWith('YEN-')) {
      setAddCampusId(clean ? `YEN-${clean.slice(-6)}` : '');
    }
    if (!addEmail || addEmail.endsWith('@yenepoya.edu.in')) {
      setAddEmail(clean ? `${clean.toLowerCase()}@yenepoya.edu.in` : '');
    }
  };

  const handleOpenAdd = () => {
    setAddName('');
    setAddUsn('');
    setAddCampusId('');
    setAddEmail('');
    setAddPhone('');
    setAddDeptId(departments[0]?.id || '');
    setAddSemester(3);
    setAddYear(getYearFromSemester(3));
    setAddAcademicYearBatch(db.getCurriculumSettings().academic_year || '2025-26');
    setAddSection('Section A');
    setAddCustomSection('');
    setAddError(null);
    setAddSuccess(null);
    setShowAddModal(true);
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addName.trim() || !addUsn.trim()) {
      setAddError('Student Full Name and USN are mandatory.');
      return;
    }

    setAddError(null);
    setIsSubmittingAdd(true);

    try {
      const finalSection = addSection === '__custom__' ? addCustomSection.trim() : (addSection === '__none__' ? '' : addSection);
      const matchedSection = sections.find(
        (s) => s.name.toLowerCase() === finalSection.toLowerCase() && s.semester === addSemester
      );

      const newStudent = db.addStudent({
        full_name: addName.trim(),
        usn_faculty_id: addUsn.trim().toUpperCase(),
        campus_id: addCampusId.trim().toUpperCase() || undefined,
        email: addEmail.trim().toLowerCase() || undefined,
        phone: addPhone.trim() || undefined,
        department_id: addDeptId || departments[0]?.id,
        year: addYear,
        academic_year: addAcademicYearBatch,
        semester: addSemester,
        section_name: finalSection || undefined,
        section_id: matchedSection?.id,
      });

      setAddSuccess(`Student ${newStudent.full_name} (${newStudent.usn_faculty_id}) enrolled successfully!`);
      refreshData();
      setTimeout(() => {
        setShowAddModal(false);
        setAddSuccess(null);
      }, 700);
    } catch (err: any) {
      setAddError(err?.message || 'Failed to enroll student.');
    } finally {
      setIsSubmittingAdd(false);
    }
  };

  const handleOpenEdit = (student: Profile) => {
    setEditingStudent(student);
    setEditUsn(student.usn_faculty_id || '');
    setEditCampusId(
      student.campus_id ||
        `YEN-${student.usn_faculty_id ? student.usn_faculty_id.replace(/[^a-zA-Z0-9]/g, '').slice(-6) : student.id.slice(0, 6).toUpperCase()}`
    );
    setEditName(student.full_name);
    setEditEmail(student.email);
    setEditPhone(student.phone || '');
    setEditDeptId(student.department_id || (departments[0]?.id || ''));

    const sem = student.semester || 3;
    setEditSemester(sem);
    setEditYear(student.year || getYearFromSemester(sem));
    setEditAcademicYearBatch(
      student.academic_year || db.getCurriculumSettings().academic_year || '2025-26'
    );
    
    const standardSections = ['Section A', 'Section B', 'Section C', 'Section D'];
    const currentSec = student.section_name || '';
    if (!currentSec) {
      setEditSection('__none__');
      setEditCustomSection('');
    } else if (standardSections.includes(currentSec) || sections.some(s => s.name === currentSec)) {
      setEditSection(currentSec);
      setEditCustomSection('');
    } else {
      setEditSection('__custom__');
      setEditCustomSection(currentSec);
    }

    setModalError(null);
    setModalSuccess(null);
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;

    if (!editName.trim() || !editUsn.trim()) {
      setModalError('Student Name and USN are required.');
      return;
    }

    const dept = departments.find((d) => d.id === editDeptId);
    const finalSection = editSection === '__custom__' ? editCustomSection.trim() : (editSection === '__none__' ? '' : editSection);
    const matchedSection = sections.find(
      (s) => s.name.toLowerCase() === finalSection.toLowerCase() && s.semester === editSemester
    );

    const updated = db.updateProfile(editingStudent.id, {
      full_name: editName.trim(),
      usn_faculty_id: editUsn.trim().toUpperCase(),
      campus_id: editCampusId.trim().toUpperCase(),
      email: editEmail.trim().toLowerCase(),
      phone: editPhone.trim(),
      department_id: editDeptId || undefined,
      department_name: dept?.name || 'Computer Science & Engineering',
      year: editYear,
      academic_year: editAcademicYearBatch,
      semester: editSemester,
      section_name: finalSection || undefined,
      section_id: matchedSection?.id,
    });

    if (updated) {
      setModalSuccess('Student information updated successfully!');
      refreshData();
      setTimeout(() => {
        setEditingStudent(null);
        setModalSuccess(null);
      }, 700);
    } else {
      setModalError('Failed to update student profile.');
    }
  };

  const handleDeleteStudent = (id: string, name: string) => {
    if (confirm(`Are you sure you want to remove student "${name}"?`)) {
      db.deleteProfile(id);
      setSelectedIds((prev) => prev.filter((item) => item !== id));
      refreshData();
      if (editingStudent?.id === id) setEditingStudent(null);
      setFeedbackMsg({ type: 'success', text: `Student "${name}" has been removed.` });
      setTimeout(() => setFeedbackMsg(null), 3500);
    }
  };

  const handleToggleSelectAll = () => {
    if (selectedIds.length === filteredStudents.length && filteredStudents.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredStudents.map((s) => s.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    const count = selectedIds.length;
    if (
      confirm(
        `Are you sure you want to permanently delete these ${count} selected student(s)? This will remove their student profiles and attendance records.`
      )
    ) {
      db.deleteProfiles(selectedIds);
      setSelectedIds([]);
      refreshData();
      setFeedbackMsg({
        type: 'success',
        text: `Successfully deleted ${count} student(s) from the system.`,
      });
      setTimeout(() => setFeedbackMsg(null), 4000);
    }
  };

  const handleDeleteAll = () => {
    const targetStudents = filteredStudents.length > 0 ? filteredStudents : students;
    const count = targetStudents.length;
    if (count === 0) {
      alert('There are no students to delete.');
      return;
    }
    const isFiltered = filteredStudents.length !== students.length;
    const promptMessage = isFiltered
      ? `CRITICAL CONFIRMATION: Are you sure you want to delete ALL ${count} students currently filtered? This will permanently delete their student profiles and attendance history.`
      : `CRITICAL CONFIRMATION: Are you sure you want to delete ALL ${count} students in the entire system? This action cannot be undone.`;

    if (confirm(promptMessage)) {
      const ids = targetStudents.map((s) => s.id);
      db.deleteProfiles(ids);
      setSelectedIds([]);
      refreshData();
      setFeedbackMsg({
        type: 'success',
        text: `Successfully deleted all ${count} student records from the database.`,
      });
      setTimeout(() => setFeedbackMsg(null), 4000);
    }
  };

  const handleBulkImport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvText.trim()) return;

    const lines = csvText.trim().split('\n');
    const parsedStudents: Array<{
      full_name: string;
      email?: string;
      usn_faculty_id: string;
      campus_id?: string;
      department_id?: string;
      phone?: string;
      year?: string;
      semester?: number;
      section_id?: string;
      section_name?: string;
    }> = [];

    const defaultDept = departments[0]?.id;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const lower = line.toLowerCase();
      if (i === 0 && (lower.includes('usn') || lower.includes('name') || lower.includes('campus'))) {
        continue;
      }
      const parts = line.split(',').map((p) => p.replace(/"/g, '').trim());
      if (parts.length < 2) continue;

      let usn = '';
      let campusId = '';
      let name = '';
      let phone = '';
      let deptNameOrCode = '';
      let year = '';
      let semester = 3;
      let sectionName = 'Section A';
      let email = '';

      if (parts.length >= 8) {
        usn = parts[0];
        campusId = parts[1];
        name = parts[2];
        phone = parts[3];
        deptNameOrCode = parts[4];
        year = parts[5];
        const parsedSem = parseInt(parts[6].replace(/[^0-9]/g, ''), 10);
        if (!isNaN(parsedSem)) semester = parsedSem;
        sectionName = parts[7];
      } else if (parts.length >= 7) {
        usn = parts[0];
        campusId = parts[1];
        name = parts[2];
        phone = parts[3];
        deptNameOrCode = parts[4];
        year = parts[5];
        const parsedSem = parseInt(parts[6].replace(/[^0-9]/g, ''), 10);
        if (!isNaN(parsedSem)) semester = parsedSem;
      } else if (parts.length >= 5) {
        usn = parts[0];
        campusId = parts[1];
        name = parts[2];
        phone = parts[3];
        deptNameOrCode = parts[4];
      } else if (parts.length === 4) {
        if (parts[0].match(/^[0-9]/) || parts[0].toLowerCase().startsWith('4ye') || parts[0].toLowerCase().startsWith('yu')) {
          usn = parts[0];
          campusId = parts[1];
          name = parts[2];
          phone = parts[3];
        } else {
          name = parts[0];
          usn = parts[1];
          email = parts[2];
          phone = parts[3];
        }
      } else if (parts.length === 3) {
        name = parts[0];
        usn = parts[1];
        email = parts[2];
      }

      let deptId = defaultDept;
      if (deptNameOrCode) {
        const matched = departments.find(
          (d) =>
            d.code.toLowerCase() === deptNameOrCode.toLowerCase() ||
            d.name.toLowerCase().includes(deptNameOrCode.toLowerCase())
        );
        if (matched) deptId = matched.id;
      }

      if (!year) year = getYearFromSemester(semester);
      if (!campusId && usn) {
        campusId = `YEN-${usn.replace(/[^a-zA-Z0-9]/g, '').slice(-6)}`;
      }
      if (!email) {
        email = `${usn ? usn.toLowerCase().replace(/[^a-z0-9]/g, '') : name.toLowerCase().replace(/\s+/g, '.')}@yenepoya.edu.in`;
      }

      const matchedSection = sections.find(
        (s) => s.name.toLowerCase() === sectionName.toLowerCase() && s.semester === semester
      );

      parsedStudents.push({
        full_name: name || usn,
        usn_faculty_id: usn,
        campus_id: campusId,
        email,
        phone,
        department_id: deptId,
        year,
        semester,
        section_name: sectionName,
        section_id: matchedSection?.id,
      });
    }

    const added = db.bulkAddStudents(parsedStudents);
    refreshData();
    setImportSummary(`Successfully enrolled ${added.length} students with academic year, semester, and section records.`);
    setCsvText('');
  };

  const sampleCsvTemplate = `USN,Campus ID,Name,Phone number,Department,Year,Semester,Section
4YE21CS099,YEN21CS099,Zaid Ahmed,+91 9845011111,CSE,2nd Year,3,Section A
4YE21CS100,YEN21CS100,Mariam Khan,+91 9845022222,CSE,2nd Year,3,Section B
4YE21CS101,YEN21CS101,Tanvi Shetty,+91 9845033333,AIML,1st Year,1,Section A`;

  const downloadSampleTemplate = () => {
    const blob = new Blob([sampleCsvTemplate], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students-import-sample.csv';
    a.click();
  };

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const SortIcon = ({ field }: { field: typeof sortField }) => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3 text-gray-400 inline ml-1" />;
    return sortDir === 'asc'
      ? <ArrowUp className="w-3 h-3 text-[#1e3a8a] inline ml-1" />
      : <ArrowDown className="w-3 h-3 text-[#1e3a8a] inline ml-1" />;
  };

  const filteredStudents = students
    .filter((s) => {
      const campusId =
        s.campus_id ||
        `YEN-${s.usn_faculty_id ? s.usn_faculty_id.replace(/[^a-zA-Z0-9]/g, '').slice(-6) : ''}`;
      const matchesSearch =
        s.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.usn_faculty_id && s.usn_faculty_id.toLowerCase().includes(searchQuery.toLowerCase())) ||
        campusId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.phone && s.phone.includes(searchQuery)) ||
        s.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.section_name && s.section_name.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesDept = selectedDept === 'all' || s.department_id === selectedDept;
      const matchesSem = selectedSemesterFilter === 'all' || (s.semester !== undefined && String(s.semester) === selectedSemesterFilter);
      const matchesYear = selectedYearFilter === 'all' || s.year === selectedYearFilter;
      const matchesSec = selectedSectionFilter === 'all' || s.section_name === selectedSectionFilter;

      return matchesSearch && matchesDept && matchesSem && matchesYear && matchesSec;
    })
    .sort((a, b) => {
      let aVal = '';
      let bVal = '';
      if (sortField === 'full_name') { aVal = a.full_name; bVal = b.full_name; }
      else if (sortField === 'usn_faculty_id') { aVal = a.usn_faculty_id || ''; bVal = b.usn_faculty_id || ''; }
      else if (sortField === 'campus_id') {
        aVal = a.campus_id || `YEN-${(a.usn_faculty_id || '').replace(/[^a-zA-Z0-9]/g, '').slice(-6)}`;
        bVal = b.campus_id || `YEN-${(b.usn_faculty_id || '').replace(/[^a-zA-Z0-9]/g, '').slice(-6)}`;
      }
      else if (sortField === 'department_name') { aVal = a.department_name || ''; bVal = b.department_name || ''; }
      else if (sortField === 'phone') { aVal = a.phone || ''; bVal = b.phone || ''; }
      else if (sortField === 'semester') {
        const aSem = a.semester || 0;
        const bSem = b.semester || 0;
        return sortDir === 'asc' ? aSem - bSem : bSem - aSem;
      }
      const cmp = aVal.localeCompare(bVal, undefined, { numeric: true });
      return sortDir === 'asc' ? cmp : -cmp;
    });

  const getBackLink = () => {
    if (portalRole === 'admin') return { href: '/admin', label: 'Admin Home' };
    if (portalRole === 'manager') return { href: '/manager', label: 'Manager Hub' };
    return { href: '/faculty', label: 'Faculty Portal' };
  };

  const backLink = getBackLink();

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href={backLink.href}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#1e3a8a] transition-colors mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backLink.label}</span>
          </Link>
          <h1 className="text-2xl font-black text-[#1e3a8a] tracking-tight flex items-center gap-2">
            <span>Student Roster &amp; Cohort Information</span>
            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-100 text-[#1e3a8a]">
              {portalRole === 'admin' ? 'Dean & HOD Authority' : portalRole === 'manager' ? 'Program Manager' : 'Faculty Access'}
            </span>
          </h1>
          <p className="text-xs text-gray-500">
            Enroll students with Year, Semester, and Section allocations across Computer Science &amp; Allied Engineering programs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isEditMode && selectedIds.length > 0 && (
            <button
              onClick={handleBulkDelete}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-600 text-white font-extrabold text-xs hover:bg-red-700 transition-all shadow-md animate-in fade-in"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Selected ({selectedIds.length})</span>
            </button>
          )}

          {isEditMode && students.length > 0 && (
            <button
              onClick={handleDeleteAll}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 font-extrabold text-xs transition-all shadow-xs"
              title="Delete all students matching current view"
            >
              <Trash2 className="w-4 h-4 text-red-600" />
              <span>Delete All Students</span>
            </button>
          )}

          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1e3a8a] text-white font-extrabold text-xs hover:bg-blue-900 transition-all shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Student</span>
          </button>

          <button
            onClick={() => {
              setShowImportModal(true);
              setImportSummary(null);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#92d40e] text-black font-extrabold text-xs hover:bg-[#85c20c] transition-all shadow-md"
          >
            <Upload className="w-4 h-4" />
            <span>Bulk Import via CSV</span>
          </button>
        </div>
      </div>

      {/* Filter, Sort and Search bar */}
      <div className="bg-white rounded-xl border border-[var(--border-grey)] shadow-xs p-3 space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2.5 items-center">
          {/* Search */}
          <div className="relative flex-1 min-w-0 w-full sm:w-auto">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by USN, Campus ID, name, section or phone…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 focus:outline-hidden focus:border-[#1e3a8a]"
            />
          </div>

          {/* Department filter */}
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-hidden w-full sm:w-auto min-w-[140px]"
          >
            <option value="all">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.code} – {d.name}</option>
            ))}
          </select>

          {/* Semester quick filter */}
          <select
            value={selectedSemesterFilter}
            onChange={(e) => setSelectedSemesterFilter(e.target.value)}
            className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-hidden w-full sm:w-auto"
          >
            <option value="all">All Semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={String(s)}>Sem {s}</option>
            ))}
          </select>

          {/* Year filter */}
          <select
            value={selectedYearFilter}
            onChange={(e) => setSelectedYearFilter(e.target.value)}
            className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-hidden w-full sm:w-auto"
          >
            <option value="all">All Years</option>
            <option value="1st Year">1st Year</option>
            <option value="2nd Year">2nd Year</option>
            <option value="3rd Year">3rd Year</option>
            <option value="4th Year">4th Year</option>
          </select>

          {/* Section filter */}
          <select
            value={selectedSectionFilter}
            onChange={(e) => setSelectedSectionFilter(e.target.value)}
            className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-hidden w-full sm:w-auto"
          >
            <option value="all">All Sections</option>
            <option value="Section A">Section A</option>
            <option value="Section B">Section B</option>
            <option value="Section C">Section C</option>
            <option value="Section D">Section D</option>
            {sections
              .filter((sec) => !['section a', 'section b', 'section c', 'section d'].includes(sec.name.toLowerCase()))
              .map((sec) => (
                <option key={sec.id} value={sec.name}>{sec.name}</option>
              ))}
          </select>

          {/* Sort quick-select */}
          <div className="flex items-center gap-1.5 shrink-0">
            <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
            <select
              value={sortField}
              onChange={(e) => setSortField(e.target.value as typeof sortField)}
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-hidden"
            >
              <option value="full_name">Sort: Name</option>
              <option value="usn_faculty_id">Sort: USN</option>
              <option value="semester">Sort: Semester</option>
              <option value="campus_id">Sort: Campus ID</option>
              <option value="department_name">Sort: Department</option>
              <option value="phone">Sort: Phone</option>
            </select>
            <button
              type="button"
              onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
              className={`p-1.5 rounded-lg border transition-colors text-xs font-bold ${
                sortDir === 'asc'
                  ? 'border-blue-200 bg-blue-50 text-[#1e3a8a]'
                  : 'border-orange-200 bg-orange-50 text-orange-700'
              }`}
              title={sortDir === 'asc' ? 'Ascending – click to reverse' : 'Descending – click to reverse'}
            >
              {sortDir === 'asc' ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />}
            </button>

            {/* Edit / Manage Mode Toggle while sorting */}
            <button
              type="button"
              onClick={() => {
                setIsEditMode((prev) => {
                  if (prev) setSelectedIds([]);
                  return !prev;
                });
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs ${
                isEditMode
                  ? 'bg-red-600 text-white border-red-700 hover:bg-red-700 ring-2 ring-red-200'
                  : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-[#1e3a8a]'
              }`}
              title={isEditMode ? 'Exit edit mode and return to normal viewing' : 'Enable edit mode to select or delete students'}
            >
              {isEditMode ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Done Editing</span>
                </>
              ) : (
                <>
                  <Edit3 className="w-3.5 h-3.5 text-[#1e3a8a]" />
                  <span>Edit / Delete Roster</span>
                </>
              )}
            </button>
          </div>

          {/* Results count */}
          <span className="text-[11px] text-gray-400 shrink-0 hidden sm:block">
            {filteredStudents.length} / {students.length} students
          </span>
        </div>

        {/* Active filter chips */}
        {(selectedDept !== 'all' || selectedSemesterFilter !== 'all' || selectedYearFilter !== 'all' || selectedSectionFilter !== 'all' || searchQuery) && (
          <div className="pt-1 flex flex-wrap gap-1.5">
            {searchQuery && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-blue-50 text-[#1e3a8a] border border-blue-200 rounded-full px-2 py-0.5">
                Search: &ldquo;{searchQuery}&rdquo;
                <button onClick={() => setSearchQuery('')} className="ml-0.5 hover:text-red-500"><X className="w-3 h-3" /></button>
              </span>
            )}
            {selectedDept !== 'all' && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200 rounded-full px-2 py-0.5">
                Dept: {departments.find(d => d.id === selectedDept)?.code}
                <button onClick={() => setSelectedDept('all')} className="ml-0.5 hover:text-red-500"><X className="w-3 h-3" /></button>
              </span>
            )}
            {selectedSemesterFilter !== 'all' && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-2 py-0.5">
                Semester: {selectedSemesterFilter}
                <button onClick={() => setSelectedSemesterFilter('all')} className="ml-0.5 hover:text-red-500"><X className="w-3 h-3" /></button>
              </span>
            )}
            {selectedYearFilter !== 'all' && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full px-2 py-0.5">
                Year: {selectedYearFilter}
                <button onClick={() => setSelectedYearFilter('all')} className="ml-0.5 hover:text-red-500"><X className="w-3 h-3" /></button>
              </span>
            )}
            {selectedSectionFilter !== 'all' && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full px-2 py-0.5">
                Section: {selectedSectionFilter}
                <button onClick={() => setSelectedSectionFilter('all')} className="ml-0.5 hover:text-red-500"><X className="w-3 h-3" /></button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Operation Feedback Message */}
      {feedbackMsg && (
        <div className={`p-3.5 rounded-xl text-xs font-semibold flex items-center justify-between ${
          feedbackMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            <span>{feedbackMsg.text}</span>
          </div>
          <button onClick={() => setFeedbackMsg(null)} className="text-gray-400 hover:text-gray-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Selection & Batch Actions Bar (Only visible when Edit / Delete mode is toggled) */}
      {isEditMode && (
        <div className={`rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs transition-all border ${
          selectedIds.length > 0
            ? 'bg-red-50/95 border-2 border-red-300'
            : 'bg-white border-[var(--border-grey)]'
        }`}>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={filteredStudents.length > 0 && selectedIds.length === filteredStudents.length}
                onChange={handleToggleSelectAll}
                className="w-4 h-4 rounded border-gray-300 text-[#1e3a8a] focus:ring-[#1e3a8a] cursor-pointer"
              />
              <span className="text-xs font-bold text-gray-900">
                {selectedIds.length === filteredStudents.length && filteredStudents.length > 0
                  ? `All ${filteredStudents.length} Students Selected`
                  : selectedIds.length > 0
                  ? `${selectedIds.length} of ${filteredStudents.length} Students Selected`
                  : `Select All Students (${filteredStudents.length})`}
              </span>
            </label>

            {selectedIds.length > 0 && (
              <button
                onClick={handleClearSelection}
                className="text-xs font-semibold text-gray-500 hover:text-gray-900 underline"
              >
                Clear Selection
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {selectedIds.length > 0 ? (
              <button
                onClick={handleBulkDelete}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Selected Students ({selectedIds.length})</span>
              </button>
            ) : (
              <button
                onClick={handleDeleteAll}
                className="px-4 py-2 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-extrabold flex items-center gap-1.5 transition-colors shadow-xs"
                title="Delete all students matching current view"
              >
                <Trash2 className="w-4 h-4 text-red-600" />
                <span>Delete All Students ({filteredStudents.length})</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Student List Table */}
      <div className="bg-white rounded-xl border border-[var(--border-grey)] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold uppercase tracking-wider text-[10px]">
                {isEditMode && (
                  <th className="py-3 px-3 text-center w-14 select-none">
                    <div className="flex items-center justify-center gap-1">
                      <input
                        type="checkbox"
                        checked={filteredStudents.length > 0 && selectedIds.length === filteredStudents.length}
                        onChange={handleToggleSelectAll}
                        className="rounded border-gray-300 text-[#1e3a8a] focus:ring-[#1e3a8a] w-4 h-4 cursor-pointer"
                        title={selectedIds.length === filteredStudents.length ? 'Deselect all' : 'Select all filtered students'}
                      />
                      <span className="text-[10px] font-bold text-gray-500 uppercase">All</span>
                    </div>
                  </th>
                )}
                <th
                  className="py-3 px-4 cursor-pointer hover:text-[#1e3a8a] select-none whitespace-nowrap"
                  onClick={() => toggleSort('usn_faculty_id')}
                >
                  USN <SortIcon field="usn_faculty_id" />
                </th>
                <th
                  className="py-3 px-4 cursor-pointer hover:text-[#1e3a8a] select-none whitespace-nowrap"
                  onClick={() => toggleSort('campus_id')}
                >
                  Campus ID <SortIcon field="campus_id" />
                </th>
                <th
                  className="py-3 px-4 cursor-pointer hover:text-[#1e3a8a] select-none whitespace-nowrap"
                  onClick={() => toggleSort('full_name')}
                >
                  Student Name <SortIcon field="full_name" />
                </th>
                <th
                  className="py-3 px-4 cursor-pointer hover:text-[#1e3a8a] select-none whitespace-nowrap"
                  onClick={() => toggleSort('semester')}
                >
                  Year &amp; Sem <SortIcon field="semester" />
                </th>
                <th className="py-3 px-4 select-none whitespace-nowrap">
                  Section
                </th>
                <th
                  className="py-3 px-4 cursor-pointer hover:text-[#1e3a8a] select-none whitespace-nowrap"
                  onClick={() => toggleSort('phone')}
                >
                  Phone <SortIcon field="phone" />
                </th>
                <th
                  className="py-3 px-4 cursor-pointer hover:text-[#1e3a8a] select-none whitespace-nowrap"
                  onClick={() => toggleSort('department_name')}
                >
                  Department <SortIcon field="department_name" />
                </th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={isEditMode ? 9 : 8} className="py-8 text-center text-gray-400">
                    No student records matching current filters. Click &quot;Add New Student&quot; or &quot;Bulk Import via CSV&quot; above to enroll students.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((s) => {
                  const isSelected = selectedIds.includes(s.id);
                  const campusId =
                    s.campus_id ||
                    `YEN-${s.usn_faculty_id ? s.usn_faculty_id.replace(/[^a-zA-Z0-9]/g, '').slice(-6) : s.id.slice(0, 6).toUpperCase()}`;
                  const deptName =
                    s.department_name ||
                    departments.find((d) => d.id === s.department_id)?.code ||
                    departments.find((d) => d.id === s.department_id)?.name ||
                    'CSE';

                  const semDisplay = s.semester ? `Sem ${s.semester}` : 'Sem 3';
                  const yearDisplay = s.year || getYearFromSemester(s.semester || 3);
                  const secDisplay = s.section_name || 'Section A';

                  return (
                    <tr key={s.id} className={`transition-colors ${isEditMode && isSelected ? 'bg-red-50/60 hover:bg-red-50/80' : 'hover:bg-blue-50/20'}`}>
                      {isEditMode && (
                        <td className="py-3 px-3 text-center w-14">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelect(s.id)}
                            className="rounded border-gray-300 text-red-600 focus:ring-red-500 w-4 h-4 cursor-pointer"
                            title={`Select ${s.full_name}`}
                          />
                        </td>
                      )}
                      <td className="py-3 px-4 font-mono font-bold text-[#1e3a8a]">
                        {s.usn_faculty_id || 'N/A'}
                      </td>
                      <td className="py-3 px-4 font-mono">
                        <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-800 text-[11px] font-semibold border border-gray-200">
                          {campusId}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-gray-900">{s.full_name}</div>
                        <div className="text-[11px] text-gray-400">{s.email}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#1e3a8a] border border-blue-100">
                          <span>{yearDisplay}</span>
                          <span>•</span>
                          <span>{semDisplay}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-100">
                          {secDisplay}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-600 font-mono text-[11px]">
                        {s.phone || 'N/A'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-0.5 rounded bg-gray-50 text-gray-700 text-[10px] font-bold border border-gray-200">
                          {deptName}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(s)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-[#1e3a8a] hover:bg-blue-100 transition-colors"
                            title="Edit student details"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          {isEditMode && (
                            <button
                              type="button"
                              onClick={() => handleDeleteStudent(s.id, s.full_name)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-lg text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors border border-transparent hover:border-red-200"
                              title="Delete student"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Delete</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add New Student Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-gray-200 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-blue-50 text-[#1e3a8a]">
                  <GraduationCap className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-gray-900">Add New Student</h3>
                  <p className="text-[11px] text-gray-500">
                    Enroll a student with academic year, semester, and section records
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {addError && (
              <div className="mt-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {addError}
              </div>
            )}

            {addSuccess && (
              <div className="mt-3 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
                {addSuccess}
              </div>
            )}

            <form onSubmit={handleAddStudent} className="space-y-3.5 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Student Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mohammed Faizan"
                    value={addName}
                    onChange={(e) => setAddName(e.target.value)}
                    className="w-full text-xs p-2.5 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  />
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    University Seat No. (USN) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 4YE21CS099"
                    value={addUsn}
                    onChange={(e) => handleAddUsnChange(e.target.value)}
                    className="w-full text-xs font-mono font-bold p-2.5 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a] text-[#1e3a8a]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Campus ID
                  </label>
                  <input
                    type="text"
                    placeholder="Auto-generated e.g. YEN-21CS99"
                    value={addCampusId}
                    onChange={(e) => setAddCampusId(e.target.value.toUpperCase())}
                    className="w-full text-xs font-mono p-2.5 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    placeholder="+91 98450..."
                    value={addPhone}
                    onChange={(e) => setAddPhone(e.target.value)}
                    className="w-full text-xs font-mono p-2.5 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Institutional Email (@yenepoya.edu.in)
                </label>
                <input
                  type="email"
                  placeholder="e.g. 4ye21cs099@yenepoya.edu.in"
                  value={addEmail}
                  onChange={(e) => setAddEmail(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Department / Academic Program <span className="text-red-500">*</span>
                </label>
                <select
                  value={addDeptId}
                  onChange={(e) => setAddDeptId(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a] bg-white"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.code} - {d.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Year, Semester & Section Row */}
              <div className="p-3.5 bg-blue-50/50 rounded-xl border border-blue-100 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1e3a8a]">
                  <Layers className="w-4 h-4" />
                  <span>Academic Cohort, Semester &amp; Section</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {/* Academic Batch */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Batch AY <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={addAcademicYearBatch}
                      onChange={(e) => setAddAcademicYearBatch(e.target.value)}
                      className="w-full text-xs p-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a] bg-white font-semibold"
                    >
                      {DEFAULT_ACADEMIC_BATCHES.map((ay) => (
                        <option key={ay} value={ay}>AY {ay}</option>
                      ))}
                    </select>
                  </div>

                  {/* Year (4 Years) */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Program Year <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={getAcademicYearLevelFromSemester(addSemester)}
                      onChange={(e) => {
                        const lvl = Number(e.target.value);
                        const [firstSem] = getSemestersForAcademicYearLevel(lvl);
                        setAddSemester(firstSem);
                        setAddYear(getYearFromSemester(firstSem));
                      }}
                      className="w-full text-xs p-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a] bg-white font-semibold"
                    >
                      {ACADEMIC_YEAR_LEVELS.map((y) => (
                        <option key={y.year} value={y.year}>{y.label}</option>
                      ))}
                    </select>
                  </div>

                  {/* Semester (2 per Year) */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Semester <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={addSemester}
                      onChange={(e) => {
                        const sem = Number(e.target.value);
                        setAddSemester(sem);
                        setAddYear(getYearFromSemester(sem));
                      }}
                      className="w-full text-xs p-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a] bg-white font-semibold"
                    >
                      {getSemestersForAcademicYearLevel(
                        getAcademicYearLevelFromSemester(addSemester)
                      ).map((s) => (
                        <option key={s} value={s}>
                          Semester {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Section */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Section
                    </label>
                    <select
                      value={addSection}
                      onChange={(e) => setAddSection(e.target.value)}
                      className="w-full text-xs p-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a] bg-white font-semibold"
                    >
                      <option value="Section A">Section A</option>
                      <option value="Section B">Section B</option>
                      <option value="Section C">Section C</option>
                      <option value="Section D">Section D</option>
                      {sections
                        .filter((s) => !['section a', 'section b', 'section c', 'section d'].includes(s.name.toLowerCase()))
                        .map((s) => (
                          <option key={s.id} value={s.name}>{s.name}</option>
                        ))}
                      <option value="__none__">-- No Section / Common --</option>
                      <option value="__custom__">+ Custom Section...</option>
                    </select>
                  </div>
                </div>

                {addSection === '__custom__' && (
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Enter Custom Section Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Section E, Batch Alpha, etc."
                      value={addCustomSection}
                      onChange={(e) => setAddCustomSection(e.target.value)}
                      className="w-full text-xs p-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a] bg-white"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAdd}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-sm transition-all disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isSubmittingAdd ? 'Enrolling...' : 'Enroll Student'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Student Modal */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-gray-200 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-blue-50 text-[#1e3a8a]">
                  <GraduationCap className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Edit Student Information</h3>
                  <p className="text-[11px] text-gray-400">Update verified academic, cohort, and section records</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalError && (
              <div className="mt-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {modalError}
              </div>
            )}

            {modalSuccess && (
              <div className="mt-3 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
                {modalSuccess}
              </div>
            )}

            <form onSubmit={handleSaveStudent} className="space-y-3.5 mt-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    USN <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editUsn}
                    onChange={(e) => setEditUsn(e.target.value.toUpperCase())}
                    className="w-full text-xs font-mono font-bold p-2.5 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a] text-[#1e3a8a]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Campus ID
                  </label>
                  <input
                    type="text"
                    value={editCampusId}
                    onChange={(e) => setEditCampusId(e.target.value.toUpperCase())}
                    className="w-full text-xs font-mono p-2.5 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Institutional Email (@yenepoya.edu.in)
                </label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="+91 98450..."
                    className="w-full text-xs font-mono p-2.5 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Department
                  </label>
                  <select
                    value={editDeptId}
                    onChange={(e) => setEditDeptId(e.target.value)}
                    className="w-full text-xs p-2.5 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a] bg-white"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code} - {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Year, Semester & Section Row in Edit */}
              <div className="p-3.5 bg-blue-50/50 rounded-xl border border-blue-100 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1e3a8a]">
                  <Layers className="w-4 h-4" />
                  <span>Academic Cohort, Semester &amp; Section</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {/* Batch AY */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Batch AY <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={editAcademicYearBatch}
                      onChange={(e) => setEditAcademicYearBatch(e.target.value)}
                      className="w-full text-xs p-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a] bg-white font-semibold"
                    >
                      {DEFAULT_ACADEMIC_BATCHES.map((ay) => (
                        <option key={ay} value={ay}>AY {ay}</option>
                      ))}
                    </select>
                  </div>

                  {/* Year (4 Years) */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Program Year <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={getAcademicYearLevelFromSemester(editSemester)}
                      onChange={(e) => {
                        const lvl = Number(e.target.value);
                        const [firstSem] = getSemestersForAcademicYearLevel(lvl);
                        setEditSemester(firstSem);
                        setEditYear(getYearFromSemester(firstSem));
                      }}
                      className="w-full text-xs p-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a] bg-white font-semibold"
                    >
                      {ACADEMIC_YEAR_LEVELS.map((y) => (
                        <option key={y.year} value={y.year}>{y.label}</option>
                      ))}
                    </select>
                  </div>

                  {/* Semester (2 per Year) */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Semester <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={editSemester}
                      onChange={(e) => {
                        const sem = Number(e.target.value);
                        setEditSemester(sem);
                        setEditYear(getYearFromSemester(sem));
                      }}
                      className="w-full text-xs p-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a] bg-white font-semibold"
                    >
                      {getSemestersForAcademicYearLevel(
                        getAcademicYearLevelFromSemester(editSemester)
                      ).map((s) => (
                        <option key={s} value={s}>
                          Semester {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Section */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Section
                    </label>
                    <select
                      value={editSection}
                      onChange={(e) => setEditSection(e.target.value)}
                      className="w-full text-xs p-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a] bg-white font-semibold"
                    >
                      <option value="Section A">Section A</option>
                      <option value="Section B">Section B</option>
                      <option value="Section C">Section C</option>
                      <option value="Section D">Section D</option>
                      {sections
                        .filter((s) => !['section a', 'section b', 'section c', 'section d'].includes(s.name.toLowerCase()))
                        .map((s) => (
                          <option key={s.id} value={s.name}>{s.name}</option>
                        ))}
                      <option value="__none__">-- No Section / Common --</option>
                      <option value="__custom__">+ Custom Section...</option>
                    </select>
                  </div>
                </div>

                {editSection === '__custom__' && (
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Enter Custom Section Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Section E, Batch Alpha, etc."
                      value={editCustomSection}
                      onChange={(e) => setEditCustomSection(e.target.value)}
                      className="w-full text-xs p-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a] bg-white"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => handleDeleteStudent(editingStudent.id, editingStudent.full_name)}
                  className="text-xs font-semibold text-red-600 hover:text-red-700 hover:underline flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Student</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingStudent(null)}
                    className="px-3.5 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-sm transition-all"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Changes</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV Bulk Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-base font-bold text-gray-900">Bulk Import Students via CSV</h3>
              <button
                onClick={downloadSampleTemplate}
                className="text-xs font-semibold text-[#1e3a8a] hover:underline flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Sample Template</span>
              </button>
            </div>
            <p className="text-xs text-gray-500 mb-4">
              Paste comma-separated student rows (USN, Campus ID, Name, Phone number, Department, Year, Semester, Section).
            </p>

            {importSummary && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs mb-4 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{importSummary}</span>
              </div>
            )}

            <form onSubmit={handleBulkImport} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">CSV Data Rows</label>
                <textarea
                  rows={6}
                  required
                  placeholder={`4YE21CS099, YEN21CS099, Zaid Ahmed, +91 9845011111, CSE, 2nd Year, 3, Section A\n4YE21CS100, YEN21CS100, Mariam Khan, +91 9845022222, CSE, 2nd Year, 3, Section B\n4YE21CS101, YEN21CS101, Tanvi Shetty, +91 9845033333, AIML, 1st Year, 1, Section A`}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  className="w-full text-xs font-mono p-3 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-xs"
                >
                  Process &amp; Enroll Cohort
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
