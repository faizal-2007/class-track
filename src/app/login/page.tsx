'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/db';
import { doPhoneNumbersMatch } from '@/lib/phoneUtils';
import {
  Lock,
  Mail,
  Phone,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  X,
  KeyRound,
  AlertCircle,
} from 'lucide-react';

function LoginContent() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [loginRoleMode, setLoginRoleMode] = useState<'student' | 'faculty'>('faculty');
  const [emailOrUsn, setEmailOrUsn] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [resetNotice, setResetNotice] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Forgot Password / Redirect to /reset-password state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotRoleMode, setForgotRoleMode] = useState<'faculty' | 'student'>('faculty');
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotPhone, setForgotPhone] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [isCheckingReset, setIsCheckingReset] = useState(false);

  useEffect(() => {
    const resetStatus = searchParams.get('reset');
    const prefillId = searchParams.get('id');
    const mode = searchParams.get('mode');
    if (resetStatus === 'success') {
      setResetNotice('Password updated successfully. Sign in using your new password.');
      if (mode === 'student' || mode === 'faculty') {
        setLoginRoleMode(mode);
      }
      if (prefillId) {
        setEmailOrUsn(prefillId);
      }
    }
  }, [searchParams]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const result = await login(emailOrUsn, password);
      if (!result.success) {
        setError(result.error || 'Authentication failed. Please verify your credentials.');
        setIsLoading(false);
      }
    } catch {
      setError('An unexpected error occurred during login. Please try again.');
      setIsLoading(false);
    }
  };

  const handleOpenForgotModal = () => {
    setForgotRoleMode(loginRoleMode);
    setForgotIdentifier(emailOrUsn);
    setForgotPhone('');
    setForgotError('');
    setShowForgotModal(true);
  };

  const handleStartReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    const clean = forgotIdentifier.trim();
    const cleanPhone = forgotPhone.trim();
    if (!clean) {
      setForgotError(
        forgotRoleMode === 'student'
          ? 'Please enter your Campus ID or Email ID.'
          : 'Please enter your Email ID.'
      );
      return;
    }
    if (!cleanPhone) {
      setForgotError('Please enter your registered phone number to continue.');
      return;
    }

    setIsCheckingReset(true);
    let serverErrorStatus = 0;
    let serverErrorMsg = '';
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'lookup',
          identifier: clean,
          phone: cleanPhone,
          roleMode: forgotRoleMode,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.token) {
        setShowForgotModal(false);
        setIsCheckingReset(false);
        router.push(
          `/reset-password?token=${encodeURIComponent(data.token)}&mode=${forgotRoleMode}&identifier=${encodeURIComponent(clean)}`
        );
        return;
      }
      serverErrorStatus = res.status;
      serverErrorMsg = data.error || '';
      // If account exists remotely but phone failed (401/400), stop immediately
      if (data.configured !== false && res.status !== 404) {
        setForgotError(serverErrorMsg || 'Account or phone number verification failed.');
        setIsCheckingReset(false);
        return;
      }
    } catch {
      // Fallback to local profile lookup if offline or server unreachable
    }

    // Check browser local store (handles newly added / locally synced profiles like CSV imports not yet in Supabase)
    const cleanLower = clean.toLowerCase();
    const cleanUpper = clean.toUpperCase();
    const findLocal = () =>
      db.getProfiles().find((p) => {
        if (forgotRoleMode === 'faculty') {
          return p.role !== 'student' && p.email.toLowerCase() === cleanLower;
        }
        return (
          p.role === 'student' &&
          (p.email.toLowerCase() === cleanLower ||
            (p.campus_id && p.campus_id.toUpperCase() === cleanUpper) ||
            (p.usn_faculty_id && p.usn_faculty_id.toUpperCase() === cleanUpper))
        );
      });

    let localProfile = findLocal();
    if (!localProfile && serverErrorStatus !== 404) {
      await db.syncWithDatabase().catch(() => {});
      localProfile = findLocal();
    }

    if (!localProfile) {
      setIsCheckingReset(false);
      setForgotError(
        serverErrorMsg ||
          (forgotRoleMode === 'student'
            ? 'No student account found matching that Campus ID or Email ID.'
            : 'No faculty account found matching that Email ID.')
      );
      return;
    }

    if (!doPhoneNumbersMatch(localProfile.phone, cleanPhone)) {
      setIsCheckingReset(false);
      setForgotError('Phone number does not match the registered number for this account.');
      return;
    }

    // Provision local profile into Supabase and retry signed reset lookup
    await db.syncSingleProfileToRemote(localProfile);
    try {
      const retryRes = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'lookup',
          identifier: clean,
          phone: cleanPhone,
          roleMode: forgotRoleMode,
        }),
      });
      const retryData = await retryRes.json();
      if (retryRes.ok && retryData.success && retryData.token) {
        setShowForgotModal(false);
        setIsCheckingReset(false);
        router.push(
          `/reset-password?token=${encodeURIComponent(retryData.token)}&mode=${forgotRoleMode}&identifier=${encodeURIComponent(clean)}`
        );
        return;
      }
    } catch {
      // Proceed with local verified redirect fallback below
    }

    setIsCheckingReset(false);
    setShowForgotModal(false);
    router.push(
      `/reset-password?mode=${forgotRoleMode}&identifier=${encodeURIComponent(clean)}&verified=1`
    );
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center py-8 px-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 gap-8 bg-white border border-[var(--border-grey)] rounded-2xl shadow-sm p-6 sm:p-10">
        
        {/* Left column: Institutional Identity */}
        <div className="flex flex-col justify-center border-b md:border-b-0 md:border-r border-gray-100 pb-6 md:pb-0 md:pr-8">
          <div>
            <div className="mb-5">
              <Image
                src="/logo.png"
                alt="Yenepoya School of Engineering & Technology"
                width={171}
                height={53}
                className="h-14 sm:h-16 w-auto object-contain object-left"
                priority
              />
            </div>
            
            <h1 className="text-3xl font-black text-[#1e3a8a] tracking-tight">
              Class Track
            </h1>
            <div className="mt-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#92d40e]/15 text-[#4e7900] border border-[#92d40e]/30">
                <CheckCircle2 className="w-3.5 h-3.5" /> Official Attendance Portal
              </span>
            </div>
          </div>
        </div>

        {/* Right column: Real Institutional Authentication Form */}
        <div className="flex flex-col justify-center">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-gray-900 tracking-tight">Institutional Sign In</h2>
            <p className="text-xs text-gray-500 mt-1">
              Select your academic portal role to sign in to Yenepoya Class Track.
            </p>
          </div>

          {resetNotice && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{resetNotice}</span>
            </div>
          )}

          {/* Role Mode Tabs: Faculty/Staff vs Student */}
          <div className="flex items-center p-1 bg-gray-100 rounded-xl mb-4 border border-gray-200">
            <button
              type="button"
              onClick={() => {
                setLoginRoleMode('faculty');
                setError('');
              }}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all text-center ${
                loginRoleMode === 'faculty'
                  ? 'bg-white text-[#1e3a8a] shadow-xs'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Faculty &amp; Staff Login
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginRoleMode('student');
                setError('');
              }}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all text-center ${
                loginRoleMode === 'student'
                  ? 'bg-[#1e3a8a] text-white shadow-xs'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Student Login (Campus ID)
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {/* Identifier Field (Email or Campus ID) */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                {loginRoleMode === 'student' ? 'Campus ID' : 'Institutional Email ID'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={emailOrUsn}
                  onChange={(e) => setEmailOrUsn(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-lg border border-[var(--border-grey)] focus:outline-hidden focus:border-[#1e3a8a] focus:ring-1 focus:ring-[#1e3a8a]"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-gray-700">
                  Password
                </label>
                <button
                  type="button"
                  onClick={handleOpenForgotModal}
                  className="text-[11px] font-semibold text-[#1e3a8a] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-10 py-2.5 text-xs rounded-lg border border-[var(--border-grey)] focus:outline-hidden focus:border-[#1e3a8a] focus:ring-1 focus:ring-[#1e3a8a]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-gray-300 text-[#1e3a8a] focus:ring-[#1e3a8a]"
                />
                <span className="text-xs text-gray-600">Remember on this device</span>
              </label>
            </div>

            {/* Error Message */}
            {error && (
              <div className="text-xs text-red-600 bg-red-50 p-3 rounded-lg border border-red-200 leading-relaxed">
                {error}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 rounded-lg bg-[#1e3a8a] text-white text-xs font-bold hover:bg-blue-900 transition-colors shadow-xs flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>Authenticate &amp; Sign In ({loginRoleMode === 'student' ? 'Student' : 'Faculty / Staff'})</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

      </div>

      {/* Forgot Password Modal -> Verifies ID/Email and redirects to /reset-password */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-amber-50 text-amber-700">
                  <KeyRound className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-gray-900">Reset Account Password</h3>
              </div>
              <button
                onClick={() => setShowForgotModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <p className="text-xs text-gray-600">
                Enter your account details below to proceed to the password reset page.
              </p>

              {/* Role Switcher */}
              <div className="flex items-center p-1 bg-gray-100 rounded-xl border border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setForgotRoleMode('faculty');
                    setForgotError('');
                  }}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all text-center ${
                    forgotRoleMode === 'faculty'
                      ? 'bg-white text-[#1e3a8a] shadow-xs'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  Faculty &amp; Staff
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setForgotRoleMode('student');
                    setForgotError('');
                  }}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all text-center ${
                    forgotRoleMode === 'student'
                      ? 'bg-[#1e3a8a] text-white shadow-xs'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  Student
                </button>
              </div>

              <form onSubmit={handleStartReset} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {forgotRoleMode === 'student' ? 'Campus ID or Email ID' : 'Email ID'}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={forgotIdentifier}
                      onChange={(e) => setForgotIdentifier(e.target.value)}
                      className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-lg border border-gray-300 focus:outline-hidden focus:border-[#1e3a8a] focus:ring-1 focus:ring-[#1e3a8a]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Registered Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    <input
                      type="tel"
                      required
                      value={forgotPhone}
                      onChange={(e) => setForgotPhone(e.target.value)}
                      className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-lg border border-gray-300 focus:outline-hidden focus:border-[#1e3a8a] focus:ring-1 focus:ring-[#1e3a8a]"
                    />
                  </div>
                </div>

                {forgotError && (
                  <div className="text-xs text-red-600 bg-red-50 p-3 rounded-lg border border-red-200 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{forgotError}</span>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCheckingReset}
                    className="px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-xs flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isCheckingReset ? (
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <span>Reset Password</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-[82vh] flex items-center justify-center text-xs text-gray-500">Loading...</div>}>
      <LoginContent />
    </Suspense>
  );
}
