'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { db } from '@/lib/db';
import { doPhoneNumbersMatch } from '@/lib/phoneUtils';
import {
  Lock,
  Mail,
  Phone,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  UserCheck,
  AlertCircle,
} from 'lucide-react';

interface VerifiedAccount {
  id: string;
  full_name: string;
  email: string;
  role: string;
  campus_id?: string;
  usn_faculty_id?: string;
}

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const tokenParam = searchParams.get('token') || '';
  const identifierParam = searchParams.get('identifier') || searchParams.get('email') || '';
  const modeParam = searchParams.get('mode') === 'student' ? 'student' : 'faculty';

  const [roleMode, setRoleMode] = useState<'faculty' | 'student'>(modeParam);
  const [identifier, setIdentifier] = useState(identifierParam);
  const [phone, setPhone] = useState('');
  const [resetToken, setResetToken] = useState(tokenParam);
  const [verifiedAccount, setVerifiedAccount] = useState<VerifiedAccount | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Auto-verify only if user arrived with a valid phone-verified signed token
  useEffect(() => {
    const verifyArrival = async () => {
      if (!tokenParam) return;
      setIsVerifying(true);
      setError('');

      try {
        const res = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'verify_token', token: tokenParam }),
        });
        const data = await res.json();
        if (res.ok && data.success && data.profile) {
          setVerifiedAccount(data.profile);
          setResetToken(tokenParam);
          setRoleMode(data.profile.role === 'student' ? 'student' : 'faculty');
        } else if (data.error) {
          setError(data.error);
        }
      } catch {
        setError('Unable to verify reset session. Please verify your ID and phone number below.');
      } finally {
        setIsVerifying(false);
      }
    };

    void verifyArrival();
  }, [tokenParam]);

  const handleLookupAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const clean = identifier.trim();
    const cleanPhone = phone.trim();
    if (!clean) {
      setError(
        roleMode === 'student'
          ? 'Please enter your Campus ID or Email ID.'
          : 'Please enter your Email ID.'
      );
      return;
    }
    if (!cleanPhone) {
      setError('Please enter your registered phone number.');
      return;
    }

    setIsVerifying(true);
    let serverErrorStatus = 0;
    let serverErrorMsg = '';
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'lookup', identifier: clean, phone: cleanPhone, roleMode }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.profile) {
        setVerifiedAccount(data.profile);
        setResetToken(data.token || '');
        setIsVerifying(false);
        return;
      }
      serverErrorStatus = res.status;
      serverErrorMsg = data.error || '';
      if (data.configured !== false && res.status !== 404) {
        setError(serverErrorMsg || 'Account or phone number verification failed.');
        setIsVerifying(false);
        return;
      }
    } catch {
      // Offline / network fallback below
    }

    const cleanLower = clean.toLowerCase();
    const cleanUpper = clean.toUpperCase();
    const findLocal = () =>
      db.getProfiles().find((p) => {
        if (roleMode === 'faculty') {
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
      setError(
        serverErrorMsg ||
          (roleMode === 'student'
            ? 'No student account found with this Campus ID or Email ID.'
            : 'No faculty account found with this Email ID.')
      );
    } else if (!doPhoneNumbersMatch(localProfile.phone, cleanPhone)) {
      setError('Phone number does not match the registered number for this account.');
    } else {
      await db.syncSingleProfileToRemote(localProfile);
      try {
        const retryRes = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'lookup', identifier: clean, phone: cleanPhone, roleMode }),
        });
        const retryData = await retryRes.json();
        if (retryRes.ok && retryData.success && retryData.token) {
          setResetToken(retryData.token);
        }
      } catch {
        // Continue with local verifiedAccount below
      }
      setVerifiedAccount({
        id: localProfile.id,
        full_name: localProfile.full_name,
        email: localProfile.email,
        role: localProfile.role,
        campus_id: localProfile.campus_id,
        usn_faculty_id: localProfile.usn_faculty_id,
      });
    }
    setIsVerifying(false);
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please re-enter the same password in both fields.');
      return;
    }

    setIsSubmitting(true);
    let savedRemotely = false;
    let resolvedRole = verifiedAccount?.role || roleMode;
    let resolvedId = verifiedAccount?.role === 'student'
      ? verifiedAccount.campus_id || verifiedAccount.email
      : verifiedAccount?.email || identifier.trim();

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'confirm',
          token: resetToken || undefined,
          identifier: verifiedAccount?.email || identifier.trim(),
          phone: phone.trim() || undefined,
          roleMode,
          newPassword,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        savedRemotely = true;
        resolvedRole = data.role || resolvedRole;
        resolvedId =
          data.role === 'student'
            ? data.campus_id || data.email || resolvedId
            : data.email || resolvedId;
      } else if (data.configured !== false && res.status !== 404) {
        setError(data.error || 'Could not update password. Please try again.');
        setIsSubmitting(false);
        return;
      }
    } catch {
      // Fallback to local update if server unreachable
    }

    if (verifiedAccount?.id) {
      db.updateUserPassword(verifiedAccount.id, newPassword);
    }

    if (!savedRemotely && !verifiedAccount?.id) {
      setError('Unable to update password. Please try again.');
      setIsSubmitting(false);
      return;
    }

    setSuccessMessage('Your new password has been created! Redirecting to sign in...');
    setIsSubmitting(false);

    const loginMode = resolvedRole === 'student' ? 'student' : 'faculty';
    setTimeout(() => {
      router.push(
        `/login?reset=success&mode=${loginMode}&id=${encodeURIComponent(resolvedId || '')}`
      );
    }, 1500);
  };

  const getRoleDisplay = (r: string) => {
    if (r === 'student') return 'Student';
    if (r === 'program_manager') return 'Program Manager';
    if (r === 'hod' || r === 'sub_admin') return 'HOD';
    if (r === 'dean') return 'Dean';
    return 'Faculty';
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center py-8 px-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 gap-8 bg-white border border-[var(--border-grey)] rounded-2xl shadow-sm p-6 sm:p-10">
        {/* Left Column: Branding */}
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
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                <KeyRound className="w-3.5 h-3.5" /> Account Password Reset
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-4 leading-relaxed">
              Create a new password for your Class Track account and return to the login portal.
            </p>

            <div className="mt-6">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1e3a8a] hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Right Column: Reset Password Form */}
        <div className="flex flex-col justify-center">
          {successMessage ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold">Password Updated</h3>
                  <p className="text-xs text-emerald-800 mt-1">{successMessage}</p>
                </div>
              </div>
              <Link
                href="/login"
                className="w-full py-2.5 px-4 rounded-lg bg-[#1e3a8a] text-white text-xs font-bold hover:bg-blue-900 transition-colors shadow-xs flex items-center justify-center gap-2"
              >
                <span>Go to Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : isVerifying ? (
            <div className="py-10 text-center space-y-3">
              <div className="w-7 h-7 border-3 border-[#1e3a8a] border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="text-xs font-semibold text-gray-500">Verifying account details...</p>
            </div>
          ) : !verifiedAccount ? (
            /* Step 1: Identify Faculty (Email ID) or Student (Campus ID / Email ID) */
            <div>
              <div className="mb-4">
                <h2 className="text-xl font-bold text-gray-900 tracking-tight">Verify Your Identity</h2>
                <p className="text-xs text-gray-500 mt-1">
                  Enter your account details and registered phone number to continue.
                </p>
              </div>

              <div className="flex items-center p-1 bg-gray-100 rounded-xl mb-4 border border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setRoleMode('faculty');
                    setError('');
                  }}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all text-center ${
                    roleMode === 'faculty'
                      ? 'bg-white text-[#1e3a8a] shadow-xs'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  Faculty &amp; Staff
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRoleMode('student');
                    setError('');
                  }}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all text-center ${
                    roleMode === 'student'
                      ? 'bg-[#1e3a8a] text-white shadow-xs'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  Student
                </button>
              </div>

              <form onSubmit={handleLookupAccount} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {roleMode === 'student' ? 'Campus ID or Email ID' : 'Email ID'}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-lg border border-[var(--border-grey)] focus:outline-hidden focus:border-[#1e3a8a] focus:ring-1 focus:ring-[#1e3a8a]"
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
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-lg border border-[var(--border-grey)] focus:outline-hidden focus:border-[#1e3a8a] focus:ring-1 focus:ring-[#1e3a8a]"
                    />
                  </div>
                </div>

                {error && (
                  <div className="text-xs text-red-600 bg-red-50 p-3 rounded-lg border border-red-200 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-lg bg-[#1e3a8a] text-white text-xs font-bold hover:bg-blue-900 transition-colors shadow-xs flex items-center justify-center gap-2"
                >
                  <span>Continue to Create Password</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          ) : (
            /* Step 2: Create New Password */
            <div>
              <div className="mb-4">
                <h2 className="text-xl font-bold text-gray-900 tracking-tight">Create New Password</h2>
                <p className="text-xs text-gray-500 mt-1">
                  Set a new password for your Class Track account.
                </p>
              </div>

              {/* Verified Account Pill */}
              <div className="mb-4 p-3 rounded-xl bg-blue-50/70 border border-blue-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 rounded-lg bg-white text-[#1e3a8a] border border-blue-100 shrink-0">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-gray-900 truncate">{verifiedAccount.full_name}</p>
                    <p className="text-[11px] text-gray-600 truncate">
                      {verifiedAccount.role === 'student' && verifiedAccount.campus_id
                        ? `Campus ID: ${verifiedAccount.campus_id} • ${verifiedAccount.email}`
                        : verifiedAccount.email}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#1e3a8a] text-white">
                    {getRoleDisplay(verifiedAccount.role)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setVerifiedAccount(null);
                      setResetToken('');
                      setError('');
                    }}
                    className="text-[10px] text-[#1e3a8a] font-semibold hover:underline"
                  >
                    Switch Account
                  </button>
                </div>
              </div>

              <form onSubmit={handleConfirmReset} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full pl-9 pr-10 py-2.5 text-xs rounded-lg border border-[var(--border-grey)] focus:outline-hidden focus:border-[#1e3a8a] focus:ring-1 focus:ring-[#1e3a8a]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1">Minimum 6 characters.</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full pl-9 pr-10 py-2.5 text-xs rounded-lg border border-[var(--border-grey)] focus:outline-hidden focus:border-[#1e3a8a] focus:ring-1 focus:ring-[#1e3a8a]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="text-xs text-red-600 bg-red-50 p-3 rounded-lg border border-red-200 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#1e3a8a] text-white text-xs font-bold hover:bg-blue-900 transition-colors shadow-xs flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <span>Save New Password</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-[82vh] flex items-center justify-center text-xs text-gray-500">Loading...</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}
