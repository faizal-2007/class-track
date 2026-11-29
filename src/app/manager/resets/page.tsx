'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { Profile } from '@/types';
import { 
  ArrowLeft, 
  KeyRound, 
  Search, 
  Send, 
  CheckCircle, 
  Copy, 
  Check, 
  Users, 
  GraduationCap, 
  Mail,
  ShieldCheck
} from 'lucide-react';

export default function ManagerPasswordResetsPage() {
  const [activeTab, setActiveTab] = useState<'faculty' | 'student'>('faculty');
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [resetFeedback, setResetFeedback] = useState<{ email: string; link: string; name: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setProfiles(db.getProfiles());
  }, []);

  const handleSendReset = (p: Profile) => {
    const res = db.sendPasswordReset(p.email);
    if (res.success) {
      setResetFeedback({ email: p.email, link: res.resetLink, name: p.full_name });
      setCopied(false);
    }
  };

  const handleCopyLink = () => {
    if (resetFeedback?.link) {
      navigator.clipboard.writeText(resetFeedback.link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const filtered = profiles
    .filter(p => p.role === activeTab)
    .filter(p => 
      p.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.usn_faculty_id && p.usn_faculty_id.toLowerCase().includes(searchQuery.toLowerCase()))
    );

  return (
    <div className="space-y-6">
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
            Password Reset &amp; Credential Recovery Console
          </h1>
          <p className="text-xs text-gray-500">
            Dispatch secure recovery links to faculty and students experiencing login credential issues.
          </p>
        </div>
      </div>

      {/* Dispatched Notification Card */}
      {resetFeedback && (
        <div className="p-5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-amber-100 text-amber-800 rounded-xl mt-0.5">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-amber-900">
                Password Reset Link Generated for {resetFeedback.name}
              </h4>
              <p className="text-[11px] text-amber-800 mt-0.5">
                Sent to: <strong>{resetFeedback.email}</strong>
              </p>
              <div className="mt-2 p-2 bg-white/80 rounded-lg border border-amber-200 text-[10px] font-mono break-all text-gray-700">
                {resetFeedback.link}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleCopyLink}
              className="px-3.5 py-2 rounded-xl bg-[#1e3a8a] text-white text-xs font-bold hover:bg-blue-900 transition-colors flex items-center gap-1.5 shadow-xs"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Link Copied!' : 'Copy Reset Link'}</span>
            </button>
            <button
              onClick={() => setResetFeedback(null)}
              className="text-xs text-gray-400 hover:text-gray-600 px-2"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Role Tabs & Search */}
      <div className="bg-white p-4 rounded-xl border border-[var(--border-grey)] flex flex-col sm:flex-row gap-4 items-center justify-between shadow-xs">
        <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-xl w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('faculty')}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'faculty'
                ? 'bg-white text-[#1e3a8a] shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Faculty Members</span>
          </button>
          <button
            onClick={() => setActiveTab('student')}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'student'
                ? 'bg-white text-[#1e3a8a] shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Students</span>
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder={`Search ${activeTab === 'faculty' ? 'faculty' : 'students'} by name, email, ID...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 focus:outline-hidden focus:border-[#1e3a8a]"
          />
        </div>
      </div>

      {/* User Roster Table with Reset Action */}
      <div className="bg-white rounded-xl border border-[var(--border-grey)] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Identifier / USN</th>
                <th className="py-3 px-4">Full Name</th>
                <th className="py-3 px-4">Institutional Email</th>
                <th className="py-3 px-4">Program Track</th>
                <th className="py-3 px-4 text-right">Reset Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-amber-50/20 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-[#1e3a8a]">
                    {p.usn_faculty_id || 'N/A'}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-gray-900">
                    {p.full_name}
                  </td>
                  <td className="py-3.5 px-4 text-gray-600 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-gray-400" />
                    <span>{p.email}</span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-[#1e3a8a] text-[10px] font-bold">
                      {p.department_name || (p.department_id === 'dept-aiml' ? 'B.Tech AIML' : 'B.Tech CSE')}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => handleSendReset(p)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold transition-all shadow-2xs hover:scale-102"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-amber-700" />
                      <span>Send Reset Link</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
