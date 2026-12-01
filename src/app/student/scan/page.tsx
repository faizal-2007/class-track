'use client';

import React, { useState, useEffect, Suspense, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/db';
import { Course } from '@/types';
import { parseSemesterNumber } from '@/lib/semesterUtils';
import QRScanner from '@/components/QRScanner';
import confetti from 'canvas-confetti';
import { 
  CheckCircle2, 
  AlertCircle, 
  ArrowLeft, 
  KeyRound, 
  Clock, 
  Smartphone,
  ShieldCheck,
  Sparkles,
  QrCode,
  Award,
  FileText,
  Upload,
  Check,
  X,
  FileCheck
} from 'lucide-react';

function StudentScanContent() {
  const { user } = useAuth();
  const searchParams = useSearchParams();

  // Active Tab
  const [activeTab, setActiveTab] = useState<'qr' | 'od' | 'medical'>('qr');

  // QR & Pin State
  const [manualCode, setManualCode] = useState('');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    title: string;
    description: string;
    details?: {
      time: string;
      status: string;
      method: string;
    };
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasAutoSubmitted, setHasAutoSubmitted] = useState(false);

  // Student Courses
  const [availableCourses, setAvailableCourses] = useState<Course[]>([]);

  // OD Form State
  const [odCourseId, setOdCourseId] = useState('');
  const [odEventName, setOdEventName] = useState('');
  const [odReason, setOdReason] = useState('');

  // Medical Form State
  const [medCourseId, setMedCourseId] = useState('');
  const [medReason, setMedReason] = useState('');
  const [medFile, setMedFile] = useState<{ name: string; url: string; size: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user) {
      const allCourses = db.getCourses();
      const studentSem = user.semester ? parseSemesterNumber(user.semester) : null;
      const filtered = studentSem 
        ? allCourses.filter(c => parseSemesterNumber(c.semester, c.code) === studentSem)
        : allCourses;
      setAvailableCourses(filtered.length > 0 ? filtered : allCourses);
      if (filtered.length > 0) {
        setOdCourseId(filtered[0].id);
        setMedCourseId(filtered[0].id);
      }
    }
  }, [user]);

  const triggerCelebration = () => {
    try {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#92d40e', '#1e3a8a', '#1b9aaa', '#ffd700'],
      });
    } catch {
      // ignore
    }
  };

  const submitAttendanceTokenOrCode = async (tokenOrCode: string) => {
    if (!user) {
      setStatusMessage({
        type: 'error',
        title: 'Sign In Required',
        description: 'Please sign in to your student account to record attendance.',
      });
      return;
    }

    const trimmed = tokenOrCode.trim();
    if (!trimmed) return;

    setIsSubmitting(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/attendance/mark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tokenOrCode: trimmed,
          studentId: user.id,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setStatusMessage({
          type: 'error',
          title: 'Attendance Failed',
          description: data.error || 'Invalid attendance token or expired session.',
        });
      } else {
        triggerCelebration();
        setStatusMessage({
          type: 'success',
          title: 'Attendance Recorded!',
          description: data.message || 'Successfully recorded attendance as PRESENT.',
          details: {
            time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            status: data.record?.status?.toUpperCase() || 'PRESENT',
            method: data.record?.verification_method === 'numeric_code' ? '6-Digit Fallback Pin' : 'Dynamic QR Scan',
          },
        });
        setManualCode('');
      }
    } catch {
      setStatusMessage({
        type: 'error',
        title: 'Network Communication Error',
        description: 'Failed to communicate with attendance server. Please retry.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit OD Request
  const handleSubmitOD = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!odEventName.trim() || !odReason.trim()) {
      setStatusMessage({
        type: 'error',
        title: 'Incomplete OD Details',
        description: 'Please provide both the Event Name and the Reason for On Duty.',
      });
      return;
    }

    setIsSubmitting(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/attendance/mark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestType: 'od',
          studentId: user.id,
          courseId: odCourseId,
          odEventName: odEventName.trim(),
          odReason: odReason.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        triggerCelebration();
        setStatusMessage({
          type: 'success',
          title: 'On Duty (OD) Application Submitted!',
          description: 'Your OD request has been submitted. It is now awaiting approval from your Subject Faculty or Program Manager.',
          details: {
            time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
            status: 'PENDING OD',
            method: 'On Duty Application',
          },
        });
        setOdEventName('');
        setOdReason('');
      } else {
        setStatusMessage({
          type: 'error',
          title: 'OD Submission Failed',
          description: data.error || 'Failed to submit OD application.',
        });
      }
    } catch {
      setStatusMessage({
        type: 'error',
        title: 'Network Error',
        description: 'Could not connect to attendance server. Please retry.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Medical Certificate Upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      alert('Certificate file size must be less than 10MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64Url = reader.result as string;
      const sizeKb = Math.round(file.size / 1024) + ' KB';
      setMedFile({
        name: file.name,
        url: base64Url,
        size: sizeKb,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitMedical = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!medFile) {
      setStatusMessage({
        type: 'error',
        title: 'Missing Medical Certificate',
        description: 'Please upload a medical certificate document (PDF, JPG, or PNG).',
      });
      return;
    }
    if (!medReason.trim()) {
      setStatusMessage({
        type: 'error',
        title: 'Missing Reason',
        description: 'Please describe your medical reason or illness.',
      });
      return;
    }

    setIsSubmitting(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/attendance/mark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestType: 'medical',
          studentId: user.id,
          courseId: medCourseId,
          medicalReason: medReason.trim(),
          medicalCertificateUrl: medFile.url,
          medicalCertificateName: medFile.name,
        }),
      });
      const data = await res.json();
      if (data.success) {
        triggerCelebration();
        setStatusMessage({
          type: 'success',
          title: 'Medical Certificate Submitted!',
          description: 'Your medical certificate has been submitted for review. The Program Manager will review and approve your attendance exemption.',
          details: {
            time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
            status: 'PENDING MEDICAL',
            method: 'Medical Certificate Upload',
          },
        });
        setMedReason('');
        setMedFile(null);
      } else {
        setStatusMessage({
          type: 'error',
          title: 'Submission Failed',
          description: data.error || 'Failed to submit medical certificate.',
        });
      }
    } catch {
      setStatusMessage({
        type: 'error',
        title: 'Network Error',
        description: 'Could not connect to attendance server. Please retry.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Auto-detect token or code in URL parameters
  useEffect(() => {
    if (hasAutoSubmitted || !user) return;

    const urlToken = searchParams.get('token');
    const urlCode = searchParams.get('code');

    if (urlToken || urlCode) {
      setHasAutoSubmitted(true);
      if (urlCode && !urlToken) {
        setManualCode(urlCode);
      }
      void submitAttendanceTokenOrCode(urlToken || urlCode || '');
    }
  }, [searchParams, user, hasAutoSubmitted]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualCode.trim().length < 6) return;
    void submitAttendanceTokenOrCode(manualCode.trim());
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      {/* Header back button */}
      <div className="flex items-center justify-between">
        <Link
          href="/student"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#1e3a8a] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Student Dashboard</span>
        </Link>
        <span className="text-[11px] font-mono text-gray-500 bg-gray-100 px-2.5 py-0.5 rounded-md">
          {user?.usn_faculty_id || 'Student Portal'}
        </span>
      </div>

      {/* Main card */}
      <div className="bg-white rounded-2xl border border-[var(--border-grey)] p-6 sm:p-8 shadow-sm">
        
        {/* Navigation Tabs */}
        <div className="grid grid-cols-3 gap-1 bg-gray-100 p-1.5 rounded-xl mb-6">
          <button
            onClick={() => { setActiveTab('qr'); setStatusMessage(null); }}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'qr'
                ? 'bg-white text-[#1e3a8a] shadow-xs'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span className="hidden sm:inline">QR Scan &amp; PIN</span>
            <span className="sm:hidden">QR Scan</span>
          </button>

          <button
            onClick={() => { setActiveTab('od'); setStatusMessage(null); }}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'od'
                ? 'bg-white text-purple-700 shadow-xs'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <Award className="w-4 h-4" />
            <span className="hidden sm:inline">Apply On Duty (OD)</span>
            <span className="sm:hidden">On Duty</span>
          </button>

          <button
            onClick={() => { setActiveTab('medical'); setStatusMessage(null); }}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'medical'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span className="hidden sm:inline">Medical Certificate</span>
            <span className="sm:hidden">Medical</span>
          </button>
        </div>

        {/* Status Message Alert */}
        {statusMessage && (
          <div className={`p-4 rounded-xl mb-6 border transition-all ${
            statusMessage.type === 'success' 
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
              : 'bg-red-50 border-red-200 text-red-900'
          }`}>
            <div className="flex items-start gap-3">
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <h4 className="text-xs font-bold">{statusMessage.title}</h4>
                <p className="text-xs mt-0.5 opacity-90">{statusMessage.description}</p>
                {statusMessage.details && (
                  <div className="mt-3 pt-2.5 border-t border-emerald-200/60 grid grid-cols-3 gap-2 text-[10px]">
                    <div>
                      <span className="text-gray-500 block">Status:</span>
                      <strong className="text-emerald-800 font-extrabold">{statusMessage.details.status}</strong>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Timestamp:</span>
                      <strong className="font-mono">{statusMessage.details.time}</strong>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Method:</span>
                      <strong className="text-blue-900">{statusMessage.details.method}</strong>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: QR & Pin */}
        {activeTab === 'qr' && (
          <div className="space-y-6">
            <div className="text-center">
              <div className="inline-flex p-3 rounded-2xl bg-blue-50 text-[#1e3a8a] mb-2">
                <Smartphone className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-black text-gray-900 tracking-tight">
                Scan Class QR Code
              </h1>
              <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                Point your camera at the faculty&apos;s live projector screen or enter the 6-digit session pin.
              </p>
            </div>

            {/* 1. Camera & Photo QR Scanner */}
            <QRScanner
              onScanSuccess={(decodedText) => {
                void submitAttendanceTokenOrCode(decodedText);
              }}
            />

            {/* Divider */}
            <div className="relative flex py-2 items-center my-4">
              <div className="grow border-t border-gray-200"></div>
              <span className="shrink mx-3 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                OR Enter 6-Digit PIN
              </span>
              <div className="grow border-t border-gray-200"></div>
            </div>

            {/* 2. Fallback 6-digit code entry */}
            <form onSubmit={handleManualSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Enter Faculty Session PIN
                </label>
                <div className="relative">
                  <input
                    type="text"
                    maxLength={6}
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="e.g. 849201"
                    className="w-full text-center tracking-widest font-mono text-2xl font-black py-2.5 px-4 rounded-xl border border-gray-300 focus:outline-hidden focus:border-[#1e3a8a] focus:ring-1 focus:ring-[#1e3a8a]"
                  />
                  <KeyRound className="absolute right-3 top-3.5 w-5 h-5 text-gray-400 pointer-events-none" />
                </div>
              </div>

              <button
                type="submit"
                disabled={manualCode.length !== 6 || isSubmitting}
                className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                  manualCode.length === 6 && !isSubmitting
                    ? 'bg-[#1e3a8a] text-white hover:bg-blue-900 shadow-md'
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }`}
              >
                {isSubmitting ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Submit 6-Digit PIN</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* TAB 2: On Duty (OD) Request */}
        {activeTab === 'od' && (
          <form onSubmit={handleSubmitOD} className="space-y-4">
            <div className="text-center mb-2">
              <div className="inline-flex p-3 rounded-2xl bg-purple-50 text-purple-700 mb-2">
                <Award className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-black text-gray-900 tracking-tight">
                Apply for On Duty (OD) Leave
              </h2>
              <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                Official attendance credit for participating in university events, hackathons, sports, or academic duties.
              </p>
            </div>

            <div className="bg-purple-50 border border-purple-200 rounded-xl p-3 text-xs text-purple-900 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-purple-700" />
                Dual Approval Workflow:
              </p>
              <p className="text-[11px] text-purple-800">
                Your OD application is reviewed by your Subject Faculty or the Program Manager. Upon approval, attendance is marked as <strong>Excused (Attended)</strong>.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Select Subject / Course *
              </label>
              <select
                value={odCourseId}
                onChange={(e) => setOdCourseId(e.target.value)}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                required
              >
                {availableCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name} (Sem {c.semester || 1})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Event / Competition Name *
              </label>
              <input
                type="text"
                value={odEventName}
                onChange={(e) => setOdEventName(e.target.value)}
                placeholder="e.g. Smart India Hackathon / VTU Athletic Meet"
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Reason / Detailed Description *
              </label>
              <textarea
                rows={3}
                value={odReason}
                onChange={(e) => setOdReason(e.target.value)}
                placeholder="Specify your role, duty details, or letter reference..."
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !odEventName.trim() || !odReason.trim()}
              className="w-full py-3 rounded-xl bg-purple-700 text-white font-extrabold text-xs hover:bg-purple-800 transition-colors shadow-md flex items-center justify-center gap-2 disabled:bg-gray-200 disabled:text-gray-400"
            >
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Award className="w-4 h-4" />
                  <span>Submit OD Request</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* TAB 3: Medical Certificate Upload */}
        {activeTab === 'medical' && (
          <form onSubmit={handleSubmitMedical} className="space-y-4">
            <div className="text-center mb-2">
              <div className="inline-flex p-3 rounded-2xl bg-emerald-50 text-emerald-700 mb-2">
                <FileText className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-black text-gray-900 tracking-tight">
                Submit Medical Certificate
              </h2>
              <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                Upload your registered doctor&apos;s medical certificate for sick leave attendance condonation.
              </p>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-900 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                Program Manager Approval Required:
              </p>
              <p className="text-[11px] text-emerald-800">
                Uploaded medical certificates are sent directly to the <strong>Program Manager</strong> for verification. Approved absences are credited towards your minimum attendance requirement.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Select Subject / Course *
              </label>
              <select
                value={medCourseId}
                onChange={(e) => setMedCourseId(e.target.value)}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                required
              >
                {availableCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Medical Reason / Illness Description *
              </label>
              <textarea
                rows={2}
                value={medReason}
                onChange={(e) => setMedReason(e.target.value)}
                placeholder="e.g. Acute viral fever with prescribed medical rest..."
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Upload Doctor&apos;s Certificate (PDF / JPG / PNG) *
              </label>
              <input
                type="file"
                ref={fileInputRef}
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={handleFileChange}
                className="hidden"
              />

              {!medFile ? (
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-gray-300 hover:border-emerald-500 rounded-2xl p-6 text-center cursor-pointer transition-colors bg-gray-50/50 hover:bg-emerald-50/30"
                >
                  <Upload className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                  <p className="text-xs font-bold text-gray-800">
                    Click to select or drag &amp; drop certificate
                  </p>
                  <p className="text-[11px] text-gray-400 mt-1">
                    Supports PDF, PNG, JPG (Max 10MB)
                  </p>
                </div>
              ) : (
                <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileCheck className="w-6 h-6 text-emerald-700 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-emerald-950 truncate max-w-[200px] sm:max-w-[280px]">
                        {medFile.name}
                      </p>
                      <p className="text-[10px] text-emerald-700 font-mono">
                        {medFile.size} • Ready for submission
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMedFile(null)}
                    className="p-1 rounded-md text-emerald-700 hover:bg-emerald-100"
                    title="Remove file"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !medFile || !medReason.trim()}
              className="w-full py-3 rounded-xl bg-emerald-600 text-white font-extrabold text-xs hover:bg-emerald-700 transition-colors shadow-md flex items-center justify-center gap-2 disabled:bg-gray-200 disabled:text-gray-400"
            >
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <FileText className="w-4 h-4" />
                  <span>Submit Medical Certificate</span>
                </>
              )}
            </button>
          </form>
        )}

      </div>
    </div>
  );
}

export default function StudentScanPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-gray-500">Loading student attendance portal...</div>}>
      <StudentScanContent />
    </Suspense>
  );
}
