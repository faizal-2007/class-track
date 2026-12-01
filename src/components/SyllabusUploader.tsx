'use client';

import React, { useState, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { db } from '@/lib/db';
import {
  DEFAULT_ACADEMIC_BATCHES,
  formatCourseSemesterWithAcademicYear,
  parseSemesterNumber,
} from '@/lib/semesterUtils';
import {
  UploadCloud,
  FileText,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Save,
  Sparkles,
  RefreshCw,
  BookOpen,
  CalendarRange
} from 'lucide-react';

export interface SyllabusCourseRow {
  id?: string | number;
  semester: string;
  course: string;
  course_title: string;
}

interface SyllabusUploaderProps {
  onSaved?: (savedCourses: SyllabusCourseRow[]) => void;
  defaultBatch?: string;
  className?: string;
}

export default function SyllabusUploader({
  onSaved,
  defaultBatch,
  className = '',
}: SyllabusUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [batchAcademicYear, setBatchAcademicYear] = useState<string>(
    () => defaultBatch || db.getCurriculumSettings().academic_year || '2025-26'
  );
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [parseStatus, setParseStatus] = useState<string>('');
  const [courses, setCourses] = useState<SyllabusCourseRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileSelect = (selectedFile: File) => {
    if (!selectedFile.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a valid PDF curriculum document (.pdf).');
      return;
    }
    setFile(selectedFile);
    setError(null);
    setSuccessMessage(null);
    void parsePdf(selectedFile);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const parsePdf = async (targetFile: File) => {
    setIsParsing(true);
    setError(null);
    setSuccessMessage(null);
    setParseStatus('Extracting semesters, course codes, and titles...');

    const formData = new FormData();
    formData.append('file', targetFile);

    try {
      const res = await fetch('/api/syllabus/parse', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.courses) && json.courses.length > 0) {
        setCourses(json.courses);
        setSuccessMessage(`Successfully extracted ${json.courses.length} courses! Review and edit them below before saving.`);
      } else {
        throw new Error(json.error || 'Could not extract course rows from this document. You can add courses manually below.');
      }
    } catch (err: unknown) {
      let msg = err instanceof Error ? err.message : 'Failed to analyze syllabus document.';
      if (msg.toLowerCase().includes('gemini') || msg.toLowerCase().includes('api_key')) {
        msg = 'Could not extract course rows from this document. You can add courses manually below using "+ Add Course".';
      }
      setError(msg);
    } finally {
      setIsParsing(false);
      setParseStatus('');
    }
  };

  const handleRowChange = (index: number, field: keyof SyllabusCourseRow, value: string) => {
    setCourses((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleAddRow = () => {
    const lastSemester = courses.length > 0 ? courses[courses.length - 1].semester : 'I SEMESTER';
    setCourses((prev) => [
      ...prev,
      {
        semester: lastSemester,
        course: '',
        course_title: '',
      },
    ]);
  };

  const handleDeleteRow = (index: number) => {
    setCourses((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveToSupabase = async () => {
    if (courses.length === 0) {
      setError('There are no courses to save.');
      return;
    }

    for (let i = 0; i < courses.length; i++) {
      const c = courses[i];
      if (!c.course.trim() || !c.course_title.trim()) {
        setError(`Row #${i + 1} has an empty Course Code or Course Title.`);
        return;
      }
    }

    setIsSaving(true);
    setError(null);
    setSuccessMessage(null);

    const cleanBatch = batchAcademicYear.trim() || '2025-26';
    const payload = courses.map((c) => {
      const semNum = parseSemesterNumber(c.semester, c.course);
      return {
        semester: formatCourseSemesterWithAcademicYear(semNum, cleanBatch),
        course: c.course.trim().toUpperCase(),
        course_title: c.course_title.trim(),
      };
    });

    try {
      let saved = false;

      // Method 1: Direct Supabase Client insert
      if (supabase) {
        const { error: insertError } = await supabase.from('courses').insert(payload);
        if (!insertError) {
          saved = true;
        }
      }

      // Method 2: Server mutation API fallback
      if (!saved) {
        const res = await fetch('/api/db/mutate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'insert',
            table: 'courses',
            data: payload,
          }),
        });
        const resJson = await res.json();
        if (resJson.success) {
          saved = true;
        } else {
          throw new Error(resJson.error || 'Failed to save to Supabase.');
        }
      }

      setSuccessMessage(`Successfully saved ${courses.length} courses to the Supabase database!`);
      if (onSaved) {
        onSaved(courses);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Database insert error.';
      setError(`Failed to save to Supabase: ${msg}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className={`bg-white rounded-2xl border border-[var(--border-grey)] p-6 shadow-sm space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-blue-50 text-[#1e3a8a]">
              <Sparkles className="w-5 h-5 text-indigo-600" />
            </span>
            <div>
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <span>PDF Syllabus Auto-Fill</span>
                <span className="text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-2 py-0.5 rounded-full">
                  Auto Extraction
                </span>
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Upload university syllabus PDFs to automatically extract semesters, course codes, and titles into Supabase.
              </p>
            </div>
          </div>
        </div>

        {courses.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setCourses([]);
                setError(null);
                setSuccessMessage(null);
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        )}
      </div>

      {/* Notifications */}
      <div className="p-3.5 rounded-xl border border-blue-200 bg-blue-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <CalendarRange className="w-4 h-4 text-[#1e3a8a] shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold text-gray-900">
              Target Academic Year Batch
            </p>
            <p className="text-[11px] text-gray-600">
              Subjects extracted from this curriculum will apply <strong>only to Batch AY {batchAcademicYear || '2025-26'}</strong> — not to other cohorts.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <select
            value={DEFAULT_ACADEMIC_BATCHES.includes(batchAcademicYear) ? batchAcademicYear : '__custom__'}
            onChange={(e) => {
              if (e.target.value !== '__custom__') setBatchAcademicYear(e.target.value);
            }}
            className="text-xs font-bold px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white text-[#1e3a8a]"
          >
            {DEFAULT_ACADEMIC_BATCHES.map((ay) => (
              <option key={ay} value={ay}>
                AY {ay}
              </option>
            ))}
            <option value="__custom__">Custom Batch...</option>
          </select>
          <input
            type="text"
            value={batchAcademicYear}
            onChange={(e) => setBatchAcademicYear(e.target.value)}
            placeholder="e.g. 2025-26"
            className="w-24 text-xs font-mono font-bold px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white text-gray-800"
          />
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1 font-medium leading-relaxed">{error}</div>
        </div>
      )}

      {successMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1 font-medium leading-relaxed">{successMessage}</div>
        </div>
      )}

      {/* Dropzone Area */}
      {courses.length === 0 && (
        <div
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
            isParsing
              ? 'border-indigo-300 bg-indigo-50/30 cursor-wait'
              : 'border-gray-300 hover:border-[#1e3a8a] hover:bg-blue-50/20'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0]) handleFileSelect(e.target.files[0]);
            }}
          />

          {isParsing ? (
            <div className="flex flex-col items-center justify-center py-4">
              <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mb-3" />
              <p className="text-sm font-bold text-gray-800">Extracting Syllabus Courses from PDF...</p>
              <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">{parseStatus}</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#1e3a8a] flex items-center justify-center mb-3">
                <UploadCloud className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-gray-800">
                Click to upload or drag &amp; drop university syllabus PDF
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Multi-page scheme of teaching, course structure, and syllabus documents (PDF)
              </p>
              {file && (
                <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 text-xs font-mono">
                  <FileText className="w-4 h-4 text-red-500" />
                  <span>{file.name}</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Editable Extracted Courses Table */}
      {courses.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#1e3a8a]" />
              <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                Extracted Courses ({courses.length})
              </span>
              <span className="text-[11px] text-gray-400">
                • Review and edit before saving to Supabase
              </span>
            </div>

            <button
              type="button"
              onClick={handleAddRow}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-[#1e3a8a] hover:bg-blue-100 text-xs font-bold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Course Row</span>
            </button>
          </div>

          {/* Table Container */}
          <div className="overflow-x-auto border border-gray-200 rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-2.5 px-3 w-12 text-center">#</th>
                  <th className="py-2.5 px-3 w-36">Semester</th>
                  <th className="py-2.5 px-3 w-40">Course Code</th>
                  <th className="py-2.5 px-3">Course Title / Name</th>
                  <th className="py-2.5 px-3 w-16 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {courses.map((row, idx) => (
                  <tr key={idx} className="hover:bg-blue-50/20 transition-colors">
                    <td className="py-2 px-3 text-center text-gray-400 font-mono text-[11px]">
                      {idx + 1}
                    </td>
                    <td className="py-2 px-3">
                      <input
                        type="text"
                        value={row.semester}
                        onChange={(e) => handleRowChange(idx, 'semester', e.target.value)}
                        placeholder="I SEMESTER"
                        className="w-full text-xs p-1.5 border border-gray-200 rounded-lg focus:outline-hidden focus:border-[#1e3a8a] font-semibold text-gray-700"
                      />
                    </td>
                    <td className="py-2 px-3">
                      <input
                        type="text"
                        value={row.course}
                        onChange={(e) => handleRowChange(idx, 'course', e.target.value)}
                        placeholder="21CS31"
                        className="w-full text-xs font-mono font-bold p-1.5 border border-gray-200 rounded-lg focus:outline-hidden focus:border-[#1e3a8a] text-[#1e3a8a]"
                      />
                    </td>
                    <td className="py-2 px-3">
                      <input
                        type="text"
                        value={row.course_title}
                        onChange={(e) => handleRowChange(idx, 'course_title', e.target.value)}
                        placeholder="Full course title..."
                        className="w-full text-xs p-1.5 border border-gray-200 rounded-lg focus:outline-hidden focus:border-[#1e3a8a] text-gray-900"
                      />
                    </td>
                    <td className="py-2 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleDeleteRow(idx)}
                        className="p-1 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Delete course row"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Action Row */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3">
            <p className="text-[11px] text-gray-500">
              Verify course codes and titles. Click Save to commit them to the Supabase <code>courses</code> table.
            </p>

            <button
              type="button"
              onClick={handleSaveToSupabase}
              disabled={isSaving}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white font-extrabold text-xs shadow-md transition-all disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Committing to Supabase...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save to Supabase</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
