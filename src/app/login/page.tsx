'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useAuth } from '@/context/AuthContext';
import { 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  CheckCircle2, 
  HelpCircle,
  X,
  KeyRound
} from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const [loginRoleMode, setLoginRoleMode] = useState<'student' | 'faculty'>('faculty');
  const [emailOrUsn, setEmailOrUsn] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [showSetupHint, setShowSetupHint] = useState(false);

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

  const setQuickCredentials = (identifier: string, pass: string, mode: 'student' | 'faculty') => {
    setLoginRoleMode(mode);
    setEmailOrUsn(identifier);
    setPassword(pass);
    setError('');
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center py-8 px-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 gap-8 bg-white border border-[var(--border-grey)] rounded-2xl shadow-sm p-6 sm:p-10">
        
        {/* Left column: Institutional Identity */}
        <div className="flex flex-col justify-center border-b md:border-b-0 md:border-r border-gray-100 pb-6 md:pb-0 md:pr-8">
          <div>
            <div className="relative h-20 w-56 mb-5">
              <Image
                src="/logo.png"
                alt="Yenepoya School of Engineering & Technology"
                fill
                sizes="224px"
                className="object-contain object-left"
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
                {loginRoleMode === 'student' ? 'Campus ID (or USN)' : 'Institutional Email ID (@yenepoya.edu.in)'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={emailOrUsn}
                  onChange={(e) => setEmailOrUsn(e.target.value)}
                  placeholder={loginRoleMode === 'student' ? 'e.g. YEN-CS001 or 4YE21CS099' : 'name@yenepoya.edu.in'}
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-lg border border-[var(--border-grey)] focus:outline-hidden focus:border-[#1e3a8a] focus:ring-1 focus:ring-[#1e3a8a]"
                />
              </div>
              {loginRoleMode === 'student' && (
                <p className="text-[10px] text-gray-400 mt-1">
                  Students sign in with their Campus ID (e.g. <code>YEN-CS001</code>) and registered phone number.
                </p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-gray-700">
                  {loginRoleMode === 'student' ? 'Password (Registered Phone Number)' : 'Password'}
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(true)}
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
                  placeholder={loginRoleMode === 'student' ? 'Enter 10-digit registered mobile number' : 'Enter your account password'}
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

          {/* Institutional Setup Assistance Box */}
          <div className="mt-6 pt-5 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setShowSetupHint(!showSetupHint)}
              className="w-full text-left flex items-center justify-between text-xs text-gray-500 hover:text-gray-800 transition-colors p-2 rounded-lg bg-gray-50/70 border border-gray-100"
            >
              <div className="flex items-center gap-2">
                <HelpCircle className="w-3.5 h-3.5 text-[#1e3a8a]" />
                <span className="font-semibold text-gray-700">Initial Leadership Credentials &amp; Onboarding</span>
              </div>
              <span className="text-[10px] text-[#1e3a8a] font-bold">{showSetupHint ? 'Hide' : 'Show'}</span>
            </button>

            {showSetupHint && (
              <div className="mt-2.5 p-3 rounded-lg bg-blue-50/50 border border-blue-100 text-[11px] text-gray-600 space-y-2">
                <p className="font-semibold text-[#1e3a8a]">Registered Institutional Accounts (@yenepoya.edu.in):</p>
                <div className="space-y-1.5 font-mono text-[10px]">
                  <div className="flex items-center justify-between bg-white p-1.5 rounded border border-gray-100">
                    <div>• <strong>Teaching Faculty</strong>: <code className="text-blue-900">faculty.cse@yenepoya.edu.in</code></div>
                    <button type="button" onClick={() => setQuickCredentials('faculty.cse@yenepoya.edu.in', 'Faculty@cse2025', 'faculty')} className="px-2 py-0.5 rounded bg-blue-50 text-[#1e3a8a] font-bold text-[9px] hover:bg-blue-100">Quick Fill</button>
                  </div>
                  <div className="flex items-center justify-between bg-white p-1.5 rounded border border-gray-100">
                    <div>• <strong>Student (Campus ID Login)</strong>: <code className="text-blue-900">YEN-CS001</code> • Password: Phone (<code className="text-blue-900">9845011111</code>)</div>
                    <button type="button" onClick={() => setQuickCredentials('YEN-CS001', '9845011111', 'student')} className="px-2 py-0.5 rounded bg-[#92d40e]/20 text-[#3b5e00] font-bold text-[9px] hover:bg-[#92d40e]/40">Quick Fill</button>
                  </div>
                  <div className="flex items-center justify-between bg-white p-1.5 rounded border border-gray-100">
                    <div>• <strong>Program Manager</strong>: <code className="text-blue-900">yashwinvshettighar@yenepoya.edu.in</code></div>
                    <button type="button" onClick={() => setQuickCredentials('yashwinvshettighar@yenepoya.edu.in', 'Proxima@pm2025', 'faculty')} className="px-2 py-0.5 rounded bg-blue-50 text-[#1e3a8a] font-bold text-[9px] hover:bg-blue-100">Quick Fill</button>
                  </div>
                  <div className="flex items-center justify-between bg-white p-1.5 rounded border border-gray-100">
                    <div>• <strong>Executive Dean</strong>: <code className="text-blue-900">deanengg@yenepoya.edu.in</code></div>
                    <button type="button" onClick={() => setQuickCredentials('deanengg@yenepoya.edu.in', 'Dean@yset2025', 'faculty')} className="px-2 py-0.5 rounded bg-blue-50 text-[#1e3a8a] font-bold text-[9px] hover:bg-blue-100">Quick Fill</button>
                  </div>
                </div>
                <p className="text-[10px] text-gray-500 italic pt-1">
                  Use Teaching Faculty to start an attendance session and QR display, and Student to scan and mark attendance.
                </p>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-amber-50 text-amber-700">
                  <KeyRound className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-gray-900">Credential Recovery Protocol</h3>
              </div>
              <button 
                onClick={() => setShowForgotModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 text-xs text-gray-600 space-y-3 leading-relaxed">
              <p>
                For strict security reasons and academic integrity, automated password resets must be authorized through the institution&apos;s administration.
              </p>
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
                <p className="font-bold text-gray-900 mb-1">Official Support Contact:</p>
                <p><strong>Program Manager:</strong> Mr. Yashwin V Shettighar</p>
                <p><strong>EduTech Operations:</strong> Proxima &amp; YSET</p>
                <p><strong>Email:</strong> <a href="mailto:yashwinvshettighar@yenepoya.edu.in" className="text-blue-600 underline">yashwinvshettighar@yenepoya.edu.in</a></p>
              </div>
              <p className="text-[11px] text-gray-500">
                Your Program Manager or HOD can generate and dispatch a direct 1-time password reset link to your verified institutional email.
              </p>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-xs"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
