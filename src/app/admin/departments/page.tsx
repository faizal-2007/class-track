'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { Department, Course, Section, CurriculumSettings, ProgramDocument } from '@/types';
import { 
  ArrowLeft, 
  Building2, 
  BookOpen, 
  Layers, 
  Plus, 
  Trash2,
  Edit3,
  Calendar,
  Settings,
  UploadCloud,
  FileText,
  Eye,
  Download,
  X,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  RotateCcw
} from 'lucide-react';

export default function AdminDepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [programDocs, setProgramDocs] = useState<ProgramDocument[]>([]);
  const [curriculumSettings, setCurriculumSettings] = useState<CurriculumSettings>({
    partner_name: 'Proxima',
    offerings_description: 'B.Tech CSE and B.Tech AIML',
    academic_year: '2025-26',
  });

  // Curriculum Settings Modal (Dean control)
  const [showCurriculumModal, setShowCurriculumModal] = useState(false);
  const [editPartnerName, setEditPartnerName] = useState('');
  const [editOfferingsDesc, setEditOfferingsDesc] = useState('');
  const [editAcademicYear, setEditAcademicYear] = useState('');

  // Delete Curriculum Modal (Dean control)
  const [showDeleteCurriculumModal, setShowDeleteCurriculumModal] = useState(false);
  const [purgeDocsOnDelete, setPurgeDocsOnDelete] = useState(true);
  const [purgeCoursesOnDelete, setPurgeCoursesOnDelete] = useState(false);

  // Department modal (Add / Edit)
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [deptCode, setDeptCode] = useState('');
  const [deptName, setDeptName] = useState('');

  // Course modal (Add / Edit)
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [courseCode, setCourseCode] = useState('');
  const [courseName, setCourseName] = useState('');
  const [courseDeptId, setCourseDeptId] = useState('');
  const [courseCredits, setCourseCredits] = useState(4);
  const [courseSemester, setCourseSemester] = useState(3);

  // Section modal (Add / Edit)
  const [showSectionModal, setShowSectionModal] = useState(false);
  const [editingSection, setEditingSection] = useState<Section | null>(null);
  const [secCourseId, setSecCourseId] = useState('');
  const [secName, setSecName] = useState('Section A');
  const [secSem, setSecSem] = useState(3);
  const [secYear, setSecYear] = useState('2025-2026');

  // PDF Upload modal for Dean
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [docTitle, setDocTitle] = useState('Official Program Curriculum & Scheme of Teaching');
  const [docProgram, setDocProgram] = useState<'ALL' | 'CSE' | 'AIML'>('ALL');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = () => {
    const d = db.getDepartments();
    const c = db.getCourses();
    const s = db.getSections();
    const settings = db.getCurriculumSettings();
    const docs = db.getProgramDocuments();
    setDepartments(d);
    setCourses(c);
    setSections(s);
    setCurriculumSettings(settings);
    setProgramDocs(docs);

    if (d.length > 0 && !courseDeptId) setCourseDeptId(d[0].id);
    if (c.length > 0 && !secCourseId) setSecCourseId(c[0].id);
  };

  // --- Curriculum Settings (Dean Authority) ---
  const handleOpenCurriculumModal = () => {
    setEditPartnerName(curriculumSettings.partner_name || 'Proxima');
    setEditOfferingsDesc(
      curriculumSettings.offerings_description || 
      (departments.length > 0 ? departments.map(d => d.code).join(' and ') : 'B.Tech Programs')
    );
    setEditAcademicYear(curriculumSettings.academic_year || '2025-26');
    setShowCurriculumModal(true);
  };

  const handleSaveCurriculumSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = db.restoreCurriculum({
      partner_name: editPartnerName.trim() || 'Institutional',
      offerings_description: editOfferingsDesc.trim() || (departments.map(d => d.code).join(' and ') || 'B.Tech Programs'),
      academic_year: editAcademicYear.trim() || '2025-26',
    });
    setCurriculumSettings(updated);
    setShowCurriculumModal(false);
  };

  const handleConfirmDeleteCurriculum = () => {
    const updated = db.deleteCurriculum({
      purgeDocuments: purgeDocsOnDelete,
      purgeCourses: purgeCoursesOnDelete,
    });
    setCurriculumSettings(updated);
    loadAllData();
    setShowDeleteCurriculumModal(false);
  };

  const handleRestoreCurriculum = () => {
    const updated = db.restoreCurriculum();
    setCurriculumSettings(updated);
    loadAllData();
  };

  // --- Department Handlers ---
  const handleOpenAddDept = () => {
    setEditingDept(null);
    setDeptCode('');
    setDeptName('');
    setShowDeptModal(true);
  };

  const handleOpenEditDept = (dept: Department) => {
    setEditingDept(dept);
    setDeptCode(dept.code);
    setDeptName(dept.name);
    setShowDeptModal(true);
  };

  const handleSaveDept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptCode || !deptName) return;

    if (editingDept) {
      db.updateDepartment(editingDept.id, {
        code: deptCode.toUpperCase(),
        name: deptName,
      });
    } else {
      db.addDepartment(deptCode, deptName);
    }
    loadAllData();
    setShowDeptModal(false);
    setDeptCode('');
    setDeptName('');
    setEditingDept(null);
  };

  const handleDeleteDept = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete department "${name}"? This action cannot be undone.`)) {
      db.deleteDepartment(id);
      loadAllData();
    }
  };

  // --- Course Handlers ---
  const handleOpenAddCourse = () => {
    setEditingCourse(null);
    setCourseCode('');
    setCourseName('');
    setCourseCredits(4);
    setCourseSemester(3);
    if (departments.length > 0) setCourseDeptId(departments[0].id);
    setShowCourseModal(true);
  };

  const handleOpenEditCourse = (c: Course) => {
    setEditingCourse(c);
    setCourseCode(c.code);
    setCourseName(c.name);
    setCourseDeptId(c.department_id || '');
    setCourseCredits(c.credits);
    setCourseSemester(c.semester || 3);
    setShowCourseModal(true);
  };

  const handleSaveCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseCode || !courseName) return;

    if (editingCourse) {
      db.updateCourse(editingCourse.id, {
        code: courseCode.toUpperCase(),
        name: courseName,
        department_id: courseDeptId || undefined,
        credits: courseCredits,
        semester: courseSemester,
      });
    } else {
      db.addCourse(courseCode, courseName, courseDeptId || undefined, courseCredits, undefined, courseSemester);
    }
    loadAllData();
    setShowCourseModal(false);
    setCourseCode('');
    setCourseName('');
    setEditingCourse(null);
  };

  const handleDeleteCourse = (id: string, name: string) => {
    if (confirm(`Are you sure you want to remove course "${name}"?`)) {
      db.deleteCourse(id);
      loadAllData();
    }
  };

  // --- Section Handlers ---
  const handleOpenAddSection = () => {
    setEditingSection(null);
    setSecName('Section A');
    setSecSem(3);
    setSecYear(curriculumSettings.academic_year || '2025-2026');
    if (courses.length > 0) setSecCourseId(courses[0].id);
    setShowSectionModal(true);
  };

  const handleOpenEditSection = (s: Section) => {
    setEditingSection(s);
    setSecCourseId(s.course_id);
    setSecName(s.name);
    setSecSem(s.semester);
    setSecYear(s.academic_year);
    setShowSectionModal(true);
  };

  const handleSaveSection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!secCourseId || !secName) return;

    if (editingSection) {
      db.updateSection(editingSection.id, {
        course_id: secCourseId,
        name: secName,
        semester: secSem,
        academic_year: secYear,
      });
    } else {
      db.addSection(secCourseId, secName, secSem, secYear);
    }
    loadAllData();
    setShowSectionModal(false);
    setEditingSection(null);
  };

  const handleDeleteSection = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete section "${name}"?`)) {
      db.deleteSection(id);
      loadAllData();
    }
  };

  // --- Dean PDF Upload Handlers ---
  const handleUploadPdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError('Please select a PDF document.');
      return;
    }
    setIsUploading(true);
    setUploadError('');

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('title', docTitle.trim() || selectedFile.name.replace('.pdf', ''));
      formData.append('program', docProgram);
      formData.append('academicYear', curriculumSettings.academic_year || '2025-26');

      const res = await fetch('/api/manager/upload-document', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (data.success && data.document) {
        db.addProgramDocument({
          title: data.document.title,
          program: data.document.program as 'ALL' | 'CSE' | 'AIML',
          academic_year: data.document.academic_year,
          file_name: data.document.file_name,
          file_size: data.document.file_size,
          file_url: data.document.file_url,
          uploaded_by_name: 'Dr. R. G. D\'Souza (Dean)',
          description: `Official program curriculum scheme approved by Dean (AY ${data.document.academic_year})`,
        });
        loadAllData();
        setShowPdfModal(false);
        setSelectedFile(null);
      } else {
        throw new Error(data.error || 'Upload error');
      }
    } catch {
      // Fallback to client Data URL
      const reader = new FileReader();
      reader.onload = () => {
        const base64Url = reader.result as string;
        const fileSizeKb = Math.max(1, Math.round(selectedFile.size / 1024));
        const fileSizeFormatted = fileSizeKb > 1024 
          ? `${(fileSizeKb / 1024).toFixed(1)} MB` 
          : `${fileSizeKb} KB`;

        db.addProgramDocument({
          title: docTitle.trim() || selectedFile.name.replace('.pdf', ''),
          program: docProgram,
          academic_year: curriculumSettings.academic_year || '2025-26',
          file_name: selectedFile.name,
          file_size: fileSizeFormatted,
          file_url: base64Url,
          uploaded_by_name: 'Dr. R. G. D\'Souza (Dean)',
          description: `Official program curriculum scheme approved by Dean`,
        });
        loadAllData();
        setShowPdfModal(false);
        setSelectedFile(null);
      };
      reader.readAsDataURL(selectedFile);
    } finally {
      setIsUploading(false);
    }
  };

  // Determine dynamic offerings text
  const dynamicOfferingsText = departments.length > 0
    ? departments.map(d => d.code).join(' and ')
    : curriculumSettings.offerings_description || 'Custom Curriculum Programs';

  return (
    <div className="space-y-6">
      {/* Dynamic Institutional Curriculum Banner (Editable & Deletable by Dean) */}
      {curriculumSettings.is_deleted ? (
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-red-50 via-amber-50/60 to-white border border-red-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2.5 rounded-xl bg-red-100 text-red-700 shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-red-600 text-white shadow-xs">
                  Curriculum Status: Inactive / Deleted
                </span>
                <span className="text-xs font-semibold text-gray-500">
                  Removed from Everyone&apos;s View
                </span>
              </div>
              <p className="text-xs text-gray-700 mt-1">
                The institutional curriculum scheme, partner branding, and program structure roadmaps are currently hidden from faculty, students, and program managers.
              </p>
              {curriculumSettings.deleted_at && (
                <p className="text-[10px] text-gray-400 mt-0.5">
                  Deleted by {curriculumSettings.deleted_by || 'Dean Dr. R. G. D\'Souza'} on {new Date(curriculumSettings.deleted_at).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleRestoreCurriculum}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1e3a8a] text-white hover:bg-blue-900 text-xs font-bold transition-all shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore / Re-publish Curriculum</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-white border border-blue-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="px-3 py-1 rounded-lg text-xs font-black bg-[#1e3a8a] text-white shadow-xs">
              EduTech Partner: {curriculumSettings.partner_name}
            </span>
            <p className="text-xs text-gray-700">
              Curriculum Offerings: <strong>{dynamicOfferingsText}</strong>
            </p>
            <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-200">
              {departments.length} Active {departments.length === 1 ? 'Program' : 'Programs'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleOpenCurriculumModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-[#1e3a8a] border border-blue-200 hover:bg-blue-50 text-xs font-bold transition-all shadow-xs"
              title="Edit curriculum settings and partner details"
            >
              <Settings className="w-3.5 h-3.5 text-[#1e3a8a]" />
              <span>Edit Curriculum</span>
            </button>

            <button
              onClick={() => {
                setUploadError('');
                setSelectedFile(null);
                setShowPdfModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1e3a8a] text-white hover:bg-blue-900 text-xs font-bold transition-all shadow-xs"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Upload Scheme PDF</span>
            </button>

            <Link
              href="/manager/subjects"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#92d40e] text-black hover:bg-[#85c20c] text-xs font-extrabold transition-all shadow-xs"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Curriculum Manager</span>
            </Link>

            <button
              onClick={() => setShowDeleteCurriculumModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-red-600 border border-red-200 hover:bg-red-50 text-xs font-bold transition-all shadow-xs"
              title="Delete curriculum offerings from everyone's view"
            >
              <Trash2 className="w-3.5 h-3.5 text-red-600" />
              <span>Delete Curriculum</span>
            </button>
          </div>
        </div>
      )}

      {/* Program Structure PDF Summary Bar if active */}
      {programDocs.length > 0 && (
        <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs flex items-center justify-between text-xs">
          <div className="flex items-center gap-2.5 truncate">
            <FileText className="w-4 h-4 text-[#1e3a8a] shrink-0" />
            <span className="font-bold text-gray-900 truncate">
              {programDocs[0].title}
            </span>
            <span className="text-[11px] text-gray-400 font-mono hidden sm:inline">
              ({programDocs[0].file_size})
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={programDocs[0].file_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-[#1e3a8a] hover:bg-blue-100"
            >
              <Eye className="w-3 h-3" />
              <span>View</span>
            </a>
            <a
              href={programDocs[0].file_url}
              download={programDocs[0].file_name}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
            >
              <Download className="w-3 h-3" />
              <span>Download</span>
            </a>
          </div>
        </div>
      )}

      {/* Top Header & Fast Action Buttons */}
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
            Curriculum &amp; Hierarchy Management
          </h1>
          <p className="text-xs text-gray-500">
            Executive Dean controls: Add, modify, or remove departments, academic subjects, and semester section allocations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleOpenAddDept}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-100 text-xs font-bold border border-purple-200 transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>New Dept</span>
          </button>
          <button
            onClick={handleOpenAddCourse}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 text-[#1e3a8a] hover:bg-blue-100 text-xs font-bold border border-blue-200 transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>New Course</span>
          </button>
          <button
            onClick={handleOpenAddSection}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#92d40e] text-black font-extrabold text-xs hover:bg-[#85c20c] transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>New Section</span>
          </button>
        </div>
      </div>

      {/* 3-Column Hierarchy Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* 1. Departments */}
        <div className="bg-white rounded-xl border border-[var(--border-grey)] p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <h2 className="text-xs font-extrabold text-[#1e3a8a] uppercase tracking-wider flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              Departments ({departments.length})
            </h2>
            <button
              onClick={handleOpenAddDept}
              className="text-[11px] font-bold text-[#1e3a8a] hover:underline flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>Add</span>
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {departments.length === 0 ? (
              <div className="py-8 text-center text-gray-400">
                <Building2 className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="font-semibold text-gray-600 text-xs">No departments registered</p>
                <p className="text-[10px] text-gray-400 mt-0.5">Click &quot;New Dept&quot; above to create a department.</p>
              </div>
            ) : (
              departments.map((d) => (
                <div key={d.id} className="p-3 rounded-lg border border-gray-100 bg-gray-50/60 hover:border-gray-300 transition-all flex items-center justify-between">
                  <div>
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-800">
                      {d.code}
                    </span>
                    <p className="text-xs font-bold text-gray-900 mt-1">{d.name}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditDept(d)}
                      className="p-1.5 text-gray-400 hover:text-[#1e3a8a] rounded-md transition-colors"
                      title="Edit Department"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteDept(d.id, d.name)}
                      className="p-1.5 text-gray-400 hover:text-red-600 rounded-md transition-colors"
                      title="Delete Department"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 2. Courses */}
        <div className="bg-white rounded-xl border border-[var(--border-grey)] p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <h2 className="text-xs font-extrabold text-[#1e3a8a] uppercase tracking-wider flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              Active Courses ({courses.length})
            </h2>
            <button
              onClick={handleOpenAddCourse}
              className="text-[11px] font-bold text-[#1e3a8a] hover:underline flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>Add</span>
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {courses.length === 0 ? (
              <div className="py-8 text-center text-gray-400">
                <BookOpen className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="font-semibold text-gray-600 text-xs">No courses registered</p>
                <p className="text-[10px] text-gray-400 mt-0.5">Click &quot;New Course&quot; to create a subject.</p>
              </div>
            ) : (
              courses.map((c) => (
                <div key={c.id} className="p-3 rounded-lg border border-gray-100 bg-gray-50/60 hover:border-gray-300 transition-all flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-[#1e3a8a]">
                        {c.code}
                      </span>
                      <span className="text-[10px] text-gray-400 font-medium">{c.credits} Credits • Sem {c.semester || '-'}</span>
                    </div>
                    <p className="text-xs font-bold text-gray-900 mt-1">{c.name}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditCourse(c)}
                      className="p-1.5 text-gray-400 hover:text-[#1e3a8a] rounded-md transition-colors"
                      title="Edit Course"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteCourse(c.id, c.name)}
                      className="p-1.5 text-gray-400 hover:text-red-600 rounded-md transition-colors"
                      title="Delete Course"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 3. Sections */}
        <div className="bg-white rounded-xl border border-[var(--border-grey)] p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <h2 className="text-xs font-extrabold text-[#1e3a8a] uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4" />
              Sections / Cohorts ({sections.length})
            </h2>
            <button
              onClick={handleOpenAddSection}
              className="text-[11px] font-bold text-[#1e3a8a] hover:underline flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>Add</span>
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {sections.length === 0 ? (
              <div className="py-8 text-center text-gray-400">
                <Layers className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="font-semibold text-gray-600 text-xs">No sections registered</p>
                <p className="text-[10px] text-gray-400 mt-0.5">Click &quot;New Section&quot; to allocate cohorts.</p>
              </div>
            ) : (
              sections.map((s) => (
                <div key={s.id} className="p-3 rounded-lg border border-gray-100 bg-gray-50/60 hover:border-gray-300 transition-all flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-gray-900">{s.name}</span>
                      <span className="text-[10px] font-mono text-gray-500 bg-gray-200 px-1.5 py-0.5 rounded">
                        Sem {s.semester}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1">Course: {s.course_code || 'General'}</p>
                    <p className="text-[10px] text-gray-400">AY: {s.academic_year}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditSection(s)}
                      className="p-1.5 text-gray-400 hover:text-[#1e3a8a] rounded-md transition-colors"
                      title="Edit Section"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteSection(s.id, s.name)}
                      className="p-1.5 text-gray-400 hover:text-red-600 rounded-md transition-colors"
                      title="Delete Section"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Edit Curriculum Settings Modal (Dean Supreme Authority) */}
      {showCurriculumModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-50 text-[#1e3a8a] rounded-lg">
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">
                    Edit Curriculum &amp; Offerings
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Executive Dean configuration for institutional offerings
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCurriculumModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCurriculumSettings} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  EduTech Partner Name
                </label>
                <input
                  type="text"
                  required
                  value={editPartnerName}
                  onChange={(e) => setEditPartnerName(e.target.value)}
                  placeholder="e.g. Proxima or YSET Autonomous"
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Curriculum Offerings Description
                </label>
                <input
                  type="text"
                  required
                  value={editOfferingsDesc}
                  onChange={(e) => setEditOfferingsDesc(e.target.value)}
                  placeholder="e.g. B.Tech CSE and B.Tech AIML"
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Academic Year
                </label>
                <input
                  type="text"
                  required
                  value={editAcademicYear}
                  onChange={(e) => setEditAcademicYear(e.target.value)}
                  placeholder="e.g. 2025-26"
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowCurriculumModal(false);
                    setShowDeleteCurriculumModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-700 py-2 px-1"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-600" />
                  <span>Delete Curriculum</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCurriculumModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-xs"
                  >
                    Save &amp; Publish Changes
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Curriculum Confirmation Modal (Dean Supreme Authority) */}
      {showDeleteCurriculumModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-red-200">
            <div className="flex items-start gap-3 pb-3 border-b border-gray-100">
              <div className="p-2.5 bg-red-100 text-red-600 rounded-xl shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  Delete Institutional Curriculum?
                </h3>
                <p className="text-[11px] text-gray-500">
                  Dean Executive Decision
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <p className="text-xs text-gray-700 leading-relaxed">
                Deleting the curriculum will <strong>immediately remove it from everyone&apos;s view</strong>. Faculty, students, and program managers will no longer see the partner branding, curriculum offerings, or program structure scheme PDFs.
              </p>

              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-2 text-xs">
                <label className="flex items-center gap-2 cursor-pointer font-medium text-gray-800">
                  <input
                    type="checkbox"
                    checked={purgeDocsOnDelete}
                    onChange={(e) => setPurgeDocsOnDelete(e.target.checked)}
                    className="rounded border-gray-300 text-red-600 focus:ring-red-500"
                  />
                  <span>Delete uploaded Program Structure PDF documents</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer font-medium text-gray-800">
                  <input
                    type="checkbox"
                    checked={purgeCoursesOnDelete}
                    onChange={(e) => setPurgeCoursesOnDelete(e.target.checked)}
                    className="rounded border-gray-300 text-red-600 focus:ring-red-500"
                  />
                  <span>Also purge all registered courses and subjects</span>
                </label>
              </div>

              <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-200 text-[11px] text-gray-500">
                💡 <strong>Restore at any time:</strong> You can re-enable, reconfigure, or publish a new curriculum at any time with a single click from this Dean console.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 mt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setShowDeleteCurriculumModal(false)}
                className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCurriculum}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-xs flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Yes, Delete Curriculum</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upload Program Structure PDF Modal (Dean) */}
      {showPdfModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-50 text-[#1e3a8a] rounded-lg">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">
                    Upload Program Structure (PDF)
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Dean approval &amp; publishing of curriculum scheme
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowPdfModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadPdf} className="space-y-4 mt-4">
              {uploadError && (
                <div className="p-3 bg-red-50 text-red-700 text-xs rounded-lg border border-red-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Document Title
                </label>
                <input
                  type="text"
                  required
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="e.g. Approved B.Tech Curriculum Roadmap"
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Target Program
                </label>
                <select
                  value={docProgram}
                  onChange={(e) => setDocProgram(e.target.value as 'ALL' | 'CSE' | 'AIML')}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                >
                  <option value="ALL">All Programs (Common Scheme)</option>
                  <option value="CSE">B.Tech Computer Science (CSE)</option>
                  <option value="AIML">B.Tech Artificial Intelligence (AIML)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Select PDF File
                </label>
                <input
                  type="file"
                  required
                  accept=".pdf,application/pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setSelectedFile(f);
                  }}
                  className="w-full text-xs text-gray-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-[#1e3a8a] hover:file:bg-blue-100"
                />
                {selectedFile && (
                  <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                    Selected: {selectedFile.name} ({Math.round(selectedFile.size / 1024)} KB)
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowPdfModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading || !selectedFile}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-xs flex items-center gap-2 disabled:opacity-50"
                >
                  {isUploading ? 'Uploading...' : 'Publish PDF Scheme'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Department Modal (Add / Edit) */}
      {showDeptModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-gray-200">
            <h3 className="text-base font-bold text-gray-900 mb-4">
              {editingDept ? 'Edit Department' : 'Create New Department'}
            </h3>

            <form onSubmit={handleSaveDept} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Department Code
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. B.Tech CSE"
                  value={deptCode}
                  onChange={(e) => setDeptCode(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 font-mono uppercase focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Full Department Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Computer Science & Engineering"
                  value={deptName}
                  onChange={(e) => setDeptName(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeptModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-xs"
                >
                  {editingDept ? 'Save Changes' : 'Create Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Course Modal (Add / Edit) */}
      {showCourseModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-gray-200">
            <h3 className="text-base font-bold text-gray-900 mb-4">
              {editingCourse ? 'Edit Course' : 'Create New Course'}
            </h3>

            <form onSubmit={handleSaveCourse} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Course Code
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. BPCC3001"
                  value={courseCode}
                  onChange={(e) => setCourseCode(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 font-mono uppercase focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Course Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Database Management Systems"
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Department
                </label>
                <select
                  value={courseDeptId}
                  onChange={(e) => setCourseDeptId(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                >
                  <option value="">-- No Department Assigned --</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.code} - {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Semester
                  </label>
                  <select
                    value={courseSemester}
                    onChange={(e) => setCourseSemester(Number(e.target.value))}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                      <option key={s} value={s}>Semester {s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Credits
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    required
                    value={courseCredits}
                    onChange={(e) => setCourseCredits(Number(e.target.value))}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCourseModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-xs"
                >
                  {editingCourse ? 'Save Changes' : 'Create Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Section Modal (Add / Edit) */}
      {showSectionModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-gray-200">
            <h3 className="text-base font-bold text-gray-900 mb-4">
              {editingSection ? 'Edit Section' : 'Create New Section'}
            </h3>

            <form onSubmit={handleSaveSection} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Course
                </label>
                <select
                  value={secCourseId}
                  onChange={(e) => setSecCourseId(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  required
                >
                  <option value="">-- Choose Course --</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} - {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Section Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Section A"
                  value={secName}
                  onChange={(e) => setSecName(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Semester
                  </label>
                  <select
                    value={secSem}
                    onChange={(e) => setSecSem(Number(e.target.value))}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                      <option key={s} value={s}>Sem {s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Academic Year
                  </label>
                  <input
                    type="text"
                    required
                    value={secYear}
                    onChange={(e) => setSecYear(e.target.value)}
                    placeholder="2025-2026"
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSectionModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-xs"
                >
                  {editingSection ? 'Save Changes' : 'Create Section'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
