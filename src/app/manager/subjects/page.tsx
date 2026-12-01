'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { isSupabaseConfigured, supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { Course, Department, Profile, ProgramDocument } from '@/types';
import {
  ArrowLeft,
  Plus,
  BookOpen,
  Edit3,
  Trash2,
  UserCheck,
  Search,
  Layers,
  FileText,
  UploadCloud,
  Download,
  Eye,
  FileCheck,
  X,
  AlertCircle,
  AlertTriangle,
  Sparkles
} from 'lucide-react';
import SyllabusUploader from '@/components/SyllabusUploader';
import AcademicYearSemFilter from '@/components/AcademicYearSemFilter';
import {
  ACADEMIC_YEAR_LEVELS,
  DEFAULT_ACADEMIC_BATCHES,
  collectAcademicBatches,
  formatCourseSemesterWithAcademicYear,
  getAcademicYearLevelFromSemester,
  getSemestersForAcademicYearLevel,
  getYearLabelFromLevel,
  parseSemesterNumber,
} from '@/lib/semesterUtils';

type ImportedSubject = {
  code: string;
  name: string;
  semester: number;
  electiveGroup?: string;
  electiveOptions?: string[];
  included: boolean;
};

export default function ManagerSubjectsPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [facultyList, setFacultyList] = useState<Profile[]>([]);
  const [programDocs, setProgramDocs] = useState<ProgramDocument[]>([]);
  const [isCurriculumActive, setIsCurriculumActive] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState('all');
  const [selectedYearLevel, setSelectedYearLevel] = useState<1 | 2 | 3 | 4>(2);
  const [selectedSemester, setSelectedSemester] = useState<number>(3);
  const [selectedBatchFilter, setSelectedBatchFilter] = useState<string>('all');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showImportReview, setShowImportReview] = useState(false);
  const [showAutoFill, setShowAutoFill] = useState(false);

  // Subject Form states
  const [courseCode, setCourseCode] = useState('');
  const [courseName, setCourseName] = useState('');
  const [deptId, setDeptId] = useState('');
  const [semesterInput, setSemesterInput] = useState<number>(3);
  const [courseAcademicYearInput, setCourseAcademicYearInput] = useState<string>('2025-26');
  const [credits, setCredits] = useState(4);
  const [assignedFacultyId, setAssignedFacultyId] = useState('');

  // Quick Assign Teacher Modal
  const [assigningCourse, setAssigningCourse] = useState<Course | null>(null);
  const [quickTeacherId, setQuickTeacherId] = useState('');

  // PDF Upload states
  const [docTitle, setDocTitle] = useState('B.Tech CSE & AIML Scheme of Teaching & Syllabus');
  const [docProgram, setDocProgram] = useState<'ALL' | 'CSE' | 'AIML'>('CSE');
  const [docAcademicYear, setDocAcademicYear] = useState('2025-26');
  const [docDescription, setDocDescription] = useState('Official approved 8-semester curriculum roadmap and course structures.');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [pageError, setPageError] = useState('');
  const [draftSubjects, setDraftSubjects] = useState<ImportedSubject[]>([]);
  const [extractionMethod, setExtractionMethod] = useState<'text' | 'ocr'>('text');

  useEffect(() => {
    void loadData();
    const handleSync = () => {
      const c = db.getCourses();
      setCourses(c);
      const d = db.getDepartments();
      setDepartments(d);
      const fac = db.getProfiles().filter(p => p.role === 'faculty' || p.role === 'hod' || p.role === 'sub_admin' || p.role === 'program_manager');
      setFacultyList(fac);
      setIsCurriculumActive(db.isCurriculumActive());
      const docs = db.getProgramDocuments();
      setProgramDocs(docs);
    };
    window.addEventListener('classtrack_data_synced', handleSync);
    return () => window.removeEventListener('classtrack_data_synced', handleSync);
  }, []);

  const loadData = async () => {
    setPageError('');
    await db.syncWithDatabase();

    const c = db.getCourses();
    setCourses(c);
    const d = db.getDepartments();
    setDepartments(d);
    if (d.length > 0 && !deptId) setDeptId(d[0].id);
    const fac = db.getProfiles().filter(p => p.role === 'faculty' || p.role === 'hod' || p.role === 'sub_admin' || p.role === 'program_manager');
    setFacultyList(fac);
    setIsCurriculumActive(db.isCurriculumActive());
    const docs = db.getProgramDocuments();
    setProgramDocs(docs);
  };

  const handleOpenAdd = () => {
    setEditingCourse(null);
    setCourseCode('');
    setCourseName('');
    setSemesterInput(selectedSemester);
    setCourseAcademicYearInput(
      selectedBatchFilter !== 'all'
        ? selectedBatchFilter
        : db.getCurriculumSettings().academic_year || '2025-26'
    );
    setCredits(4);
    setAssignedFacultyId('');
    if (departments.length > 0) setDeptId(departments[0].id);
    setShowAddModal(true);
  };

  const handleOpenEdit = (c: Course) => {
    setEditingCourse(c);
    setCourseCode(c.code);
    setCourseName(c.name);
    setDeptId(c.department_id || '');
    setSemesterInput(parseSemesterNumber(c.semester, c.code));
    setCourseAcademicYearInput(
      c.academic_year || db.getCurriculumSettings().academic_year || '2025-26'
    );
    setCredits(c.credits);
    setAssignedFacultyId(c.assigned_faculty_id || '');
    setShowAddModal(true);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseCode || !courseName) return;

    const effectiveAy = courseAcademicYearInput.trim() || '2025-26';
    const semFormatted = formatCourseSemesterWithAcademicYear(Number(semesterInput), effectiveAy);

    if (editingCourse) {
      db.updateCourse(editingCourse.id, {
        code: courseCode.toUpperCase(),
        name: courseName,
        department_id: deptId || undefined,
        semester: Number(semesterInput),
        academic_year: effectiveAy,
        credits: Number(credits),
        assigned_faculty_id: assignedFacultyId || undefined,
      });

      try {
        await fetch('/api/db/mutate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'update',
            table: 'courses',
            data: {
              code: courseCode.toUpperCase(),
              name: courseName,
              department_id: deptId || null,
              semester: semFormatted,
              credits: Number(credits),
              assigned_faculty_id: assignedFacultyId || null,
            },
            id: editingCourse.id,
          }),
        });
      } catch (err) {
        console.error('Remote course update error:', err);
      }

      setEditingCourse(null);
      setShowAddModal(false);
    } else {
      const newCourse = db.addCourse(
        courseCode.toUpperCase(),
        courseName,
        deptId || undefined,
        Number(credits),
        assignedFacultyId || undefined,
        Number(semesterInput),
        effectiveAy
      );

      try {
        await fetch('/api/db/mutate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'insert',
            table: 'courses',
            data: {
              id: newCourse.id,
              code: newCourse.code,
              name: newCourse.name,
              department_id: newCourse.department_id || null,
              semester: semFormatted,
              credits: newCourse.credits || 3,
              assigned_faculty_id: newCourse.assigned_faculty_id || null,
            },
          }),
        });
      } catch (err) {
        console.error('Remote course insert error:', err);
      }

      setShowAddModal(false);
    }

    await loadData();
  };

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete subject "${name}"?`)) {
      db.deleteCourse(id);
      try {
        await fetch('/api/db/mutate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'delete',
            table: 'courses',
            id,
          }),
        });
      } catch (err) {
        console.error('Remote course delete error:', err);
      }
      await loadData();
    }
  };

  const handleQuickAssignTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningCourse) return;

    const teacherId = quickTeacherId || null;
    db.assignFacultyToCourse(assigningCourse.id, teacherId || undefined);

    try {
      await fetch('/api/db/mutate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update',
          table: 'courses',
          data: { assigned_faculty_id: teacherId },
          id: assigningCourse.id,
        }),
      });
    } catch (err) {
      console.error('Remote course assign faculty error:', err);
    }

    setAssigningCourse(null);
    setQuickTeacherId('');
    await loadData();
  };

  // PDF Document Handling
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.name.toLowerCase().endsWith('.pdf')) {
        setUploadError('Only PDF files (.pdf) are permitted.');
        setSelectedFile(null);
        return;
      }
      setSelectedFile(file);
      setUploadError('');
    }
  };

  const handleUploadDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError('Please select an official Program Structure PDF file to upload.');
      return;
    }

    setIsUploading(true);
    setUploadError('');

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('title', docTitle.trim() || selectedFile.name.replace('.pdf', ''));
      formData.append('program', docProgram);
      formData.append('academicYear', docAcademicYear);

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
          uploaded_by_name: 'Mr. Yashwin V Shettighar (Program Manager)',
          description: docDescription.trim(),
        });
        loadData();
        setShowUploadModal(false);
        setSelectedFile(null);
      } else {
        throw new Error(data.error || 'Upload error');
      }
    } catch {
      // Fallback: Read as base64 Data URL for persistent browser execution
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
          academic_year: docAcademicYear,
          file_name: selectedFile.name,
          file_size: fileSizeFormatted,
          file_url: base64Url,
          uploaded_by_name: 'Mr. Yashwin V Shettighar (Program Manager)',
          description: docDescription.trim(),
        });
        loadData();
        setShowUploadModal(false);
        setSelectedFile(null);
      };
      reader.readAsDataURL(selectedFile);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteDoc = (id: string, title: string) => {
    if (confirm(`Are you sure you want to remove the program structure document: "${title}"?`)) {
      db.deleteProgramDocument(id);
      loadData();
    }
  };

  const batchOptions = collectAcademicBatches(
    programDocs.map((d) => d.academic_year),
    courses.map((c) => c.academic_year),
    [db.getCurriculumSettings().academic_year]
  );

  const visibleProgramDocs = programDocs.filter(
    (doc) => selectedBatchFilter === 'all' || doc.academic_year === selectedBatchFilter
  );

  const coursesMatchingSearchAndBatch = courses.filter((c) => {
    const assignedTeacher = facultyList.find(f => f.id === c.assigned_faculty_id);
    const facultyName = c.assigned_faculty_name || assignedTeacher?.full_name || '';

    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      facultyName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDept = selectedDeptFilter === 'all' || c.department_id === selectedDeptFilter;
    const matchesBatch = selectedBatchFilter === 'all' || c.academic_year === selectedBatchFilter;
    return matchesSearch && matchesDept && matchesBatch;
  });

  const filteredCourses = coursesMatchingSearchAndBatch.filter((c) => {
    const semNum = parseSemesterNumber(c.semester, c.code);
    return semNum === selectedSemester;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/manager"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#1e3a8a] transition-colors mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Manager Hub</span>
          </Link>
          <h1 className="text-2xl font-black text-[#1e3a8a] tracking-tight">
            Curriculum Subjects &amp; Program Structure
          </h1>
          <p className="text-xs text-gray-500">
            Upload official PDF program roadmaps, manage subjects, and designate faculty instructors across B.Tech CSE and B.Tech AIML.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setShowAutoFill(!showAutoFill)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-700 text-white font-bold text-xs hover:opacity-95 transition-all shadow-md"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>{showAutoFill ? 'Hide Syllabus Auto-Fill' : 'Gemini PDF Auto-Fill'}</span>
          </button>

          <button
            onClick={() => {
              setUploadError('');
              setSelectedFile(null);
              setShowUploadModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1e3a8a] text-white font-bold text-xs hover:bg-blue-900 transition-all shadow-md"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Upload Program Structure (PDF)</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#92d40e] text-black font-extrabold text-xs hover:bg-[#85c20c] transition-all shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Subject</span>
          </button>
        </div>
      </div>

      {/* Gemini Syllabus Auto-Fill Section */}
      {showAutoFill && (
        <SyllabusUploader
          defaultBatch={selectedBatchFilter !== 'all' ? selectedBatchFilter : undefined}
          onSaved={() => {
            void loadData();
          }}
        />
      )}

      {/* Official Program Structure & Curriculum Schemes (PDF) Section */}
      <div className="bg-white rounded-2xl border border-[var(--border-grey)] p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 text-[#1e3a8a] rounded-xl border border-blue-100">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-gray-900">
                  Official Program Structure &amp; Scheme of Teaching (PDF)
                </h2>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {programDocs.length} Active {programDocs.length === 1 ? 'Curriculum' : 'Curriculums'}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Official curriculum roadmaps for academic cohorts. You can add and manage multiple curriculums.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              setUploadError('');
              setSelectedFile(null);
              setDocTitle('');
              setShowUploadModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold transition-all shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add New Curriculum</span>
          </button>
        </div>

        {/* Document Cards or Empty State */}
        {visibleProgramDocs.length === 0 ? (
          <div className="mt-4 p-8 text-center text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-200">
            <FileText className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            <p className="font-bold text-xs text-gray-600">
              {selectedBatchFilter === 'all'
                ? 'No active program structure scheme'
                : `No curriculum PDF uploaded for Batch AY ${selectedBatchFilter}`}
            </p>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Each uploaded curriculum PDF applies specifically to its tagged Academic Year batch.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4 mt-4">
            {visibleProgramDocs.map((doc) => (
              <div
                key={doc.id}
                className="p-4 rounded-xl border border-gray-200 hover:border-[#1e3a8a] bg-gradient-to-br from-white to-gray-50/50 transition-all shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-blue-100 text-[#1e3a8a]">
                        {doc.program === 'ALL' ? 'CSE & AIML' : `B.Tech ${doc.program}`}
                      </span>
                      <span className="text-[10px] font-bold text-gray-500">
                        AY {doc.academic_year}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-gray-400 bg-white px-2 py-0.5 rounded border border-gray-100">
                      {doc.file_size}
                    </span>
                  </div>

                  <h3 className="text-xs font-bold text-gray-900 mt-2 line-clamp-1">
                    {doc.title}
                  </h3>
                  {doc.description && (
                    <p className="text-[11px] text-gray-500 mt-1 line-clamp-2 leading-relaxed">
                      {doc.description}
                    </p>
                  )}

                  <div className="mt-3 flex items-center gap-1.5 text-[11px] text-gray-600 bg-blue-50/40 p-2 rounded-lg border border-blue-50">
                    <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-mono text-[10px] truncate">{doc.file_name}</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                  <div className="text-[10px] text-gray-400">
                    By {doc.uploaded_by_name}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(() => {
                      const viewUrl = doc.file_url && !doc.file_url.includes('supabase.co/storage')
                        ? doc.file_url
                        : `/api/documents/serve?file=${encodeURIComponent(doc.file_name || 'CSE_Program_Structure_25-26.pdf')}`;
                      const downloadUrl = viewUrl.includes('?') ? `${viewUrl}&download=true` : `${viewUrl}?download=true`;
                      return (
                        <>
                          <a
                            href={viewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-[#1e3a8a] hover:bg-blue-100 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View PDF</span>
                          </a>
                          <a
                            href={downloadUrl}
                            download={doc.file_name}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </a>
                        </>
                      );
                    })()}
                    <button
                      onClick={() => handleDeleteDoc(doc.id, doc.title)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                      title="Delete this curriculum scheme"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filter and Search Bar for Subjects */}
      <div className="bg-white p-4 rounded-xl border border-[var(--border-grey)] flex flex-col sm:flex-row gap-3 items-center justify-between shadow-xs">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by code, subject name, or teacher..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 focus:outline-hidden focus:border-[#1e3a8a]"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <span className="text-xs text-gray-500">Program:</span>
          <select
            value={selectedDeptFilter}
            onChange={(e) => setSelectedDeptFilter(e.target.value)}
            className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-hidden"
          >
            <option value="all">All Departments / Programs</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code} - {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4 Academic Years (2 Semesters per Year) + Academic Year Batch Filter */}
      <AcademicYearSemFilter
        selectedYearLevel={selectedYearLevel}
        selectedSemester={selectedSemester}
        onSelectYearLevel={setSelectedYearLevel}
        onSelectSemester={setSelectedSemester}
        selectedBatch={selectedBatchFilter}
        batchOptions={batchOptions}
        onBatchChange={setSelectedBatchFilter}
        getYearCount={(lvl) => {
          const [s1, s2] = getSemestersForAcademicYearLevel(lvl);
          return coursesMatchingSearchAndBatch.filter((c) => {
            const sem = parseSemesterNumber(c.semester, c.code);
            return sem === s1 || sem === s2;
          }).length;
        }}
        getSemCount={(sem) =>
          coursesMatchingSearchAndBatch.filter(
            (c) => parseSemesterNumber(c.semester, c.code) === sem
          ).length
        }
      />

      {/* Courses Table */}
      <div className="bg-white rounded-xl border border-[var(--border-grey)] overflow-hidden shadow-xs">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#1e3a8a]" />
            <h2 className="text-sm font-bold text-gray-900">
              Curriculum Subjects Roster ({filteredCourses.length})
            </h2>
          </div>
          <span className="text-[11px] text-gray-500">
            Roadmap 25-26 Scheme (Proxima &amp; YSET)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-100 text-gray-600 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Subject Name</th>
                <th className="py-3 px-4">Program &amp; Sem</th>
                <th className="py-3 px-4 text-center">Credits</th>
                <th className="py-3 px-4">Lead Teacher / Faculty</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredCourses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-500">
                    <BookOpen className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <p className="font-semibold text-gray-700">No subjects currently registered</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Use the &quot;Add New Subject&quot; button above to create real curriculum courses.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredCourses.map((c) => {
                  const dept = departments.find(d => d.id === c.department_id);
                  const assignedTeacher = facultyList.find(f => f.id === c.assigned_faculty_id);
                  const teacherName = c.assigned_faculty_name || assignedTeacher?.full_name;
                  const isAssigned = Boolean(c.assigned_faculty_id && teacherName);
                  const parsedSem = parseSemesterNumber(c.semester, c.code);
                  return (
                    <tr key={c.id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-[#1e3a8a]">
                        {c.code}
                      </td>
                      <td className="py-3 px-4 font-semibold text-gray-900">
                        {c.name}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#1e3a8a]">
                            {dept?.code || 'CSE'} • {getYearLabelFromLevel(getAcademicYearLevelFromSemester(parsedSem || c.semester))} (Sem {parsedSem || c.semester || '-'})
                          </span>
                          {c.academic_year && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              AY {c.academic_year}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-gray-700">
                        {c.credits}
                      </td>
                      <td className="py-3 px-4">
                        {isAssigned ? (
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                            <span className="font-bold text-gray-900 text-xs">{teacherName}</span>
                            <button
                              onClick={() => {
                                setAssigningCourse(c);
                                setQuickTeacherId(c.assigned_faculty_id || '');
                              }}
                              className="text-[10px] text-gray-400 hover:text-[#1e3a8a] underline ml-1"
                              title="Change Assigned Faculty"
                            >
                              Change
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setAssigningCourse(c);
                              setQuickTeacherId('');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors"
                          >
                            <UserCheck className="w-3 h-3" />
                            <span>+ Assign Teacher</span>
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setAssigningCourse(c);
                              setQuickTeacherId(c.assigned_faculty_id || '');
                            }}
                            className="p-1.5 text-gray-500 hover:text-[#1e3a8a] rounded-md hover:bg-gray-100 transition-colors"
                            title="Assign / Reassign Teacher"
                          >
                            <UserCheck className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(c)}
                            className="p-1.5 text-gray-500 hover:text-[#1e3a8a] rounded-md hover:bg-gray-100 transition-colors"
                            title="Edit Subject"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(c.id, c.name)}
                            className="p-1.5 text-gray-400 hover:text-red-600 rounded-md hover:bg-gray-100 transition-colors"
                            title="Delete Subject"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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

      {/* Upload Program Structure PDF Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-gray-200">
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
                    Publish the official academic roadmap to the portal
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowUploadModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadDoc} className="space-y-4 mt-4">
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
                  placeholder="e.g. CSE & AIML Program Structure 25-26"
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Academic Program
                  </label>
                  <select
                    value={docProgram}
                    onChange={(e) => setDocProgram(e.target.value as 'ALL' | 'CSE' | 'AIML')}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  >
                    <option value="ALL">Both CSE &amp; AIML (Common)</option>
                    <option value="CSE">B.Tech Computer Science (CSE)</option>
                    <option value="AIML">B.Tech AI &amp; Machine Learning (AIML)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Applicable Batch / Academic Year
                  </label>
                  <select
                    value={DEFAULT_ACADEMIC_BATCHES.includes(docAcademicYear) ? docAcademicYear : '__custom__'}
                    onChange={(e) => {
                      if (e.target.value !== '__custom__') setDocAcademicYear(e.target.value);
                    }}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a] mb-1.5"
                  >
                    {DEFAULT_ACADEMIC_BATCHES.map((ay) => (
                      <option key={ay} value={ay}>
                        Batch AY {ay} (Only this batch)
                      </option>
                    ))}
                    <option value="__custom__">Custom Academic Year...</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={docAcademicYear}
                    onChange={(e) => setDocAcademicYear(e.target.value)}
                    placeholder="e.g. 2025-26"
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Description / Scheme Notes
                </label>
                <textarea
                  rows={2}
                  value={docDescription}
                  onChange={(e) => setDocDescription(e.target.value)}
                  placeholder="e.g. 8-semester curriculum roadmap and course credits for Proxima cohorts."
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              {/* PDF File Picker */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Select Program Structure File (.PDF)
                </label>
                <div className="mt-1 flex justify-center px-4 pt-4 pb-4 border-2 border-dashed border-gray-300 hover:border-[#1e3a8a] rounded-xl transition-colors bg-gray-50/50">
                  <div className="space-y-1 text-center">
                    <FileText className="mx-auto h-8 w-8 text-[#1e3a8a]" />
                    <div className="flex text-xs text-gray-600 justify-center">
                      <label className="relative cursor-pointer font-bold text-[#1e3a8a] hover:underline">
                        <span>Choose a PDF file</span>
                        <input
                          type="file"
                          accept=".pdf,application/pdf"
                          onChange={handleFileChange}
                          className="sr-only"
                        />
                      </label>
                      <p className="pl-1">or drag and drop</p>
                    </div>
                    <p className="text-[10px] text-gray-400">PDF up to 25MB</p>
                  </div>
                </div>

                {selectedFile && (
                  <div className="mt-2.5 p-2.5 bg-emerald-50 rounded-lg border border-emerald-200 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-emerald-800 font-semibold truncate">
                      <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="truncate">{selectedFile.name}</span>
                      <span className="text-[10px] text-emerald-600 font-mono">
                        ({Math.round(selectedFile.size / 1024)} KB)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedFile(null)}
                      className="text-gray-400 hover:text-gray-600 ml-2"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading || !selectedFile}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-xs flex items-center gap-2 disabled:opacity-50"
                >
                  {isUploading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Uploading PDF...</span>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="w-4 h-4" />
                      <span>Publish PDF to Portal</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Subject Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-200">
            <h3 className="text-base font-bold text-gray-900 mb-1">
              {editingCourse ? 'Edit Subject' : 'Add New Subject'}
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              Configure curriculum course details and assign teaching faculty.
            </p>

            <form onSubmit={handleSaveCourse} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Subject Code
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. BCS301"
                  value={courseCode}
                  onChange={(e) => setCourseCode(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Subject Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Data Structures and Applications"
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Program
                  </label>
                  <select
                    value={deptId}
                    onChange={(e) => setDeptId(e.target.value)}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  >
                    <option value="">-- No Department / General --</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>{d.code} - {d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Applicable Batch (Academic Year)
                  </label>
                  <select
                    value={courseAcademicYearInput}
                    onChange={(e) => setCourseAcademicYearInput(e.target.value)}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  >
                    {batchOptions.map((ay) => (
                      <option key={ay} value={ay}>AY {ay}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Academic Year (4 Years)
                  </label>
                  <select
                    value={getAcademicYearLevelFromSemester(semesterInput)}
                    onChange={(e) => {
                      const [firstSem] = getSemestersForAcademicYearLevel(Number(e.target.value));
                      setSemesterInput(firstSem);
                    }}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  >
                    {ACADEMIC_YEAR_LEVELS.map((y) => (
                      <option key={y.year} value={y.year}>
                        {y.label} (Sem {y.semesters[0]} &amp; {y.semesters[1]})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Semester (2 per Year)
                  </label>
                  <select
                    value={semesterInput}
                    onChange={(e) => setSemesterInput(Number(e.target.value))}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  >
                    {getSemestersForAcademicYearLevel(
                      getAcademicYearLevelFromSemester(semesterInput)
                    ).map((s) => (
                      <option key={s} value={s}>
                        Semester {s}
                      </option>
                    ))}
                  </select>
                </div>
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
                  value={credits}
                  onChange={(e) => setCredits(Number(e.target.value))}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Assign Lead Faculty
                </label>
                <select
                  value={assignedFacultyId}
                  onChange={(e) => setAssignedFacultyId(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                >
                  <option value="">-- No Teacher Assigned Yet --</option>
                  {facultyList.map((f) => (
                    <option key={f.id} value={f.id}>{f.full_name} ({f.usn_faculty_id})</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingCourse(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-xs"
                >
                  {editingCourse ? 'Save Changes' : 'Create Subject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Teacher Assignment Modal */}
      {assigningCourse && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-gray-200">
            <h3 className="text-base font-bold text-gray-900 mb-1">
              Assign Teacher to Subject
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              Subject: <strong>{assigningCourse.code} - {assigningCourse.name}</strong>
            </p>

            <form onSubmit={handleQuickAssignTeacher} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Select Lead Teacher
                </label>
                <select
                  value={quickTeacherId}
                  onChange={(e) => setQuickTeacherId(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                >
                  <option value="">-- No Teacher Assigned (Unassigned) --</option>
                  {facultyList.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.full_name} {f.usn_faculty_id ? `(${f.usn_faculty_id})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAssigningCourse(null)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-xs"
                >
                  Confirm Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
