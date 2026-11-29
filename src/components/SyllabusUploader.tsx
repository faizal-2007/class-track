'use client';

import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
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
  KeyRound,
  ExternalLink,
  Check,
  Eye,
  EyeOff,
  Settings
} from 'lucide-react';

export interface SyllabusCourseRow {
  id?: string | number;
  semester: string;
  course: string;
  course_title: string;
}

interface SyllabusUploaderProps {
  onSaved?: (savedCourses: SyllabusCourseRow[]) => void;
  className?: string;
}

export default function SyllabusUploader({ onSaved, className = '' }: SyllabusUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [parseStatus, setParseStatus] = useState<string>('');
  const [courses, setCourses] = useState<SyllabusCourseRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Gemini API Key state
  const [apiKeyInput, setApiKeyInput] = useState<string>('');
  const [hasServerKey, setHasServerKey] = useState<boolean>(false);
  const [maskedKey, setMaskedKey] = useState<string>('');
  const [showKeyCard, setShowKeyCard] = useState<boolean>(false);
  const [isSavingKey, setIsSavingKey] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [keySavedMessage, setKeySavedMessage] = useState<string | null>(null);

  useEffect(() => {
    // Check if key is configured on server or in localStorage
    const saved = localStorage.getItem('classtrack_gemini_api_key');
    if (saved) {
      setApiKeyInput(saved);
    }

    void fetch('/api/config/gemini-key')
      .then((res) => res.json())
      .then((data) => {
        if (data.hasKey) {
          setHasServerKey(true);
          setMaskedKey(data.maskedKey || '');
        }
      })
      .catch(() => {});
  }, []);

  const handleSaveApiKey = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const key = apiKeyInput.trim();
    if (!key) {
      setError('Please paste a valid Gemini API key.');
      return;
    }

    setIsSavingKey(true);
    setKeySavedMessage(null);
    setError(null);

    try {
      const res = await fetch('/api/config/gemini-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: key }),
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem('classtrack_gemini_api_key', key);
        setHasServerKey(true);
        setMaskedKey(data.maskedKey || `${key.slice(0, 6)}...${key.slice(-4)}`);
        setKeySavedMessage('Gemini API key configured and saved successfully!');
        setShowKeyCard(false);

        // If a file was already selected or uploaded, auto-trigger extraction
        if (file) {
          setTimeout(() => {
            void parsePdf(file, key);
          }, 400);
        }
      } else {
        setError(data.error || 'Failed to save Gemini API key.');
      }
    } catch (err: any) {
      setError(err.message || 'Network error saving API key.');
    } finally {
      setIsSavingKey(false);
    }
  };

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

  const parsePdf = async (targetFile: File, overrideKey?: string) => {
    setIsParsing(true);
    setError(null);
    setSuccessMessage(null);
    setParseStatus('Sending PDF to Gemini 2.5 Flash for syllabus extraction...');

    const activeKey =
      overrideKey ||
      apiKeyInput.trim() ||
      (typeof window !== 'undefined' ? localStorage.getItem('classtrack_gemini_api_key') || '' : '');

    const formData = new FormData();
    formData.append('file', targetFile);

    try {
      let extractedData: SyllabusCourseRow[] = [];

      // Step 1: Attempt Supabase Edge Function invocation
      if (supabase) {
        try {
          const { data, error: functionError } = await supabase.functions.invoke('parse-syllabus', {
            body: formData,
          });

          if (!functionError && data?.success && Array.isArray(data.courses)) {
            extractedData = data.courses;
          } else if (functionError) {
            console.warn('Edge Function returned error, trying fallback route:', functionError);
          }
        } catch (edgeErr) {
          console.warn('Edge function not reachable, trying server fallback:', edgeErr);
        }
      }

      // Step 2: Fallback to Next.js API route /api/syllabus/parse
      if (extractedData.length === 0) {
        setParseStatus('Processing with Gemini 2.5 Flash structured parser...');
        const headers: Record<string, string> = {};
        if (activeKey) {
          headers['x-gemini-api-key'] = activeKey;
        }

        const res = await fetch('/api/syllabus/parse', {
          method: 'POST',
          headers,
          body: formData,
        });
        const json = await res.json();
        if (json.success && Array.isArray(json.courses)) {
          extractedData = json.courses;
        } else {
          if (json.needsApiKey || json.error?.includes('GEMINI_API_KEY')) {
            setShowKeyCard(true);
          }
          throw new Error(json.error || 'Failed to extract courses from PDF.');
        }
      }

      if (extractedData.length === 0) {
        throw new Error('No courses were detected in the provided PDF.');
      }

      setCourses(extractedData);
      setSuccessMessage(`Successfully extracted ${extractedData.length} courses! Review and edit them below before saving.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to analyze syllabus document.';
      setError(msg);
      if (msg.includes('GEMINI_API_KEY')) {
        setShowKeyCard(true);
      }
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

    // Validate rows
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

    const payload = courses.map((c) => ({
      semester: c.semester.trim(),
      course: c.course.trim().toUpperCase(),
      course_title: c.course_title.trim(),
    }));

    try {
      let saved = false;

      // Method 1: Direct Supabase Client insert
      if (supabase) {
        const { error: insertError } = await supabase.from('courses').insert(payload);
        if (!insertError) {
          saved = true;
        } else {
          console.warn('Supabase client insert issue, routing via server mutate API:', insertError.message);
        }
      }

      // Method 2: Fallback via server mutation API (bypasses RLS with service role)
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

  const handleManualEntryFallback = () => {
    setError(null);
    setShowKeyCard(false);
    setCourses([
      { semester: 'I SEMESTER', course: '21CS11', course_title: 'Mathematics for Computing - I' },
      { semester: 'I SEMESTER', course: '21CS12', course_title: 'Programming in C & Data Structures' },
      { semester: 'I SEMESTER', course: '21CS13', course_title: 'Digital Design & Computer Organization' },
    ]);
  };

  const isGeminiKeyMissing = Boolean(error?.includes('GEMINI_API_KEY') || showKeyCard);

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
                  Gemini 2.5 Flash
                </span>
                {hasServerKey && (
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Check className="w-2.5 h-2.5" /> Key Connected
                  </span>
                )}
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Upload university syllabus PDFs to automatically extract semesters, course codes, and titles into Supabase.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowKeyCard(!showKeyCard)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-gray-600 hover:text-[#1e3a8a] hover:bg-gray-100 transition-colors border border-gray-200"
            title="Configure Google Gemini API Key"
          >
            <KeyRound className="w-3.5 h-3.5 text-indigo-600" />
            <span>{hasServerKey ? 'Change API Key' : 'Configure Gemini Key'}</span>
          </button>

          {courses.length > 0 && (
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
          )}
        </div>
      </div>

      {/* Interactive Gemini API Key Setup Card */}
      {showKeyCard && (
        <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/70 via-blue-50/50 to-white border border-indigo-200 shadow-xs space-y-3 animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-indigo-600 text-white">
                <KeyRound className="w-4 h-4" />
              </span>
              <div>
                <h4 className="text-xs font-bold text-gray-900">
                  {hasServerKey ? 'Update Gemini API Key' : 'Connect Your Google Gemini API Key'}
                </h4>
                <p className="text-[11px] text-gray-500">
                  Required for Gemini 2.5 Flash to automatically parse and structure curriculum PDF schemes.
                </p>
              </div>
            </div>

            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-bold text-indigo-700 hover:text-indigo-900 hover:underline flex items-center gap-1 shrink-0 bg-white px-2.5 py-1 rounded-lg border border-indigo-200 shadow-2xs"
            >
              <span>Get Free Key (Google AI Studio)</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {keySavedMessage && (
            <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{keySavedMessage}</span>
            </div>
          )}

          <form onSubmit={handleSaveApiKey} className="flex flex-col sm:flex-row gap-2 pt-1">
            <div className="relative flex-1">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="AIzaSy..."
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                className="w-full text-xs font-mono px-3 py-2 pr-9 border rounded-xl border-gray-300 bg-white focus:outline-hidden focus:border-indigo-600 shadow-2xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={isSavingKey || !apiKeyInput.trim()}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-colors shadow-xs flex items-center justify-center gap-1.5 disabled:opacity-50 shrink-0"
            >
              {isSavingKey ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save &amp; Extract PDF</span>
            </button>

            <button
              type="button"
              onClick={handleManualEntryFallback}
              className="px-3 py-2 rounded-xl bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 text-xs font-semibold transition-colors shrink-0"
            >
              Enter Manually
            </button>
          </form>

          {hasServerKey && maskedKey && (
            <p className="text-[10px] text-gray-400">
              Active Server Key: <code className="font-mono text-gray-600">{maskedKey}</code>
            </p>
          )}
        </div>
      )}

      {/* Notifications */}
      {error && !showKeyCard && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div className="font-medium leading-relaxed">{error}</div>
          </div>
          {error.includes('GEMINI_API_KEY') && (
            <button
              type="button"
              onClick={() => setShowKeyCard(true)}
              className="px-2.5 py-1 rounded-lg bg-red-100 hover:bg-red-200 text-red-900 font-bold text-[11px] shrink-0"
            >
              Set API Key
            </button>
          )}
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
              <p className="text-sm font-bold text-gray-800">Analyzing Syllabus with Gemini 2.5 Flash...</p>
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
                • Editable before committing to Supabase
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
