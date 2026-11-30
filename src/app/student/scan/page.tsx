'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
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
  UserCheck
} from 'lucide-react';

function StudentScanContent() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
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
      // If student is not logged in yet, prompt them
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

  // Auto-detect token or code in URL parameters (e.g. from mobile camera tap)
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
        <span className="text-[11px] font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md">
          {user?.usn_faculty_id || 'Student Portal'}
        </span>
      </div>

      {/* Main card */}
      <div className="bg-white rounded-2xl border border-[var(--border-grey)] p-6 sm:p-8 shadow-sm">
        <div className="text-center mb-6">
          <div className="inline-flex p-3 rounded-2xl bg-blue-50 text-[#1e3a8a] mb-2">
            <Smartphone className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-black text-gray-900 tracking-tight">
            Mark Class Attendance
          </h1>
          <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
            Scan the live faculty QR code or enter the 6-digit session pin below.
          </p>
        </div>

        {/* Success or Error Alert */}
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

        {/* 1. Camera & Photo QR Scanner */}
        <div className="mb-6">
          <QRScanner
            onScanSuccess={(decodedText) => {
              void submitAttendanceTokenOrCode(decodedText);
            }}
          />
        </div>

        {/* Divider */}
        <div className="relative flex py-2 items-center my-4">
          <div className="grow border-t border-gray-200"></div>
          <span className="shrink mx-3 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
            OR Fallback Pin
          </span>
          <div className="grow border-t border-gray-200"></div>
        </div>

        {/* 2. Fallback 6-digit code entry */}
        <form onSubmit={handleManualSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Enter 6-Digit Faculty Session Pin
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
                <span>Verify Pin &amp; Mark Present</span>
              </>
            )}
          </button>
        </form>

        {/* Security Notice */}
        <div className="mt-6 pt-4 border-t border-gray-100 text-center text-[10px] text-gray-400 leading-normal">
          <p>
            Attendance is cryptographically timestamped and verified with class enrollment records.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function StudentScanPage() {
  return (
    <Suspense fallback={<div className="max-w-xl mx-auto p-8 text-center text-xs text-gray-500">Loading attendance scanner...</div>}>
      <StudentScanContent />
    </Suspense>
  );
}
