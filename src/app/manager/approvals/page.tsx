'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/db';
import { AttendanceRecord } from '@/types';
import { 
  ShieldCheck, 
  FileText, 
  Award, 
  Check, 
  X, 
  Search, 
  Filter, 
  Calendar, 
  UserCheck, 
  ExternalLink,
  Eye,
  CheckCircle,
  AlertCircle,
  Clock,
  ArrowLeft,
  FileCheck,
  Building
} from 'lucide-react';

export default function ProgramManagerApprovalsPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'all' | 'medical' | 'od' | 'resolved'>('all');
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCertificate, setSelectedCertificate] = useState<{ url: string; name: string; student: string } | null>(null);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadApprovals = () => {
    const all = db.getAllRecords();
    const approvalRecords = all.filter((r: AttendanceRecord) => 
      r.status === 'pending_medical' || 
      r.status === 'pending_od' ||
      r.verification_method === 'medical_request' ||
      r.verification_method === 'od_request' ||
      r.status === 'rejected_od' ||
      r.status === 'rejected_medical' ||
      (r.status === 'excused' && (r.od_approved_by || r.medical_approved_by))
    );
    setRecords(approvalRecords);
  };

  useEffect(() => {
    loadApprovals();
    const interval = setInterval(loadApprovals, 3500);
    return () => clearInterval(interval);
  }, []);

  const handleAction = async (type: 'od' | 'medical', action: 'approve' | 'reject', recordId: string) => {
    if (!user) return;
    let remarks = '';
    if (action === 'reject') {
      const input = prompt('Please enter remarks for rejection:', type === 'medical' ? 'Certificate unverified or insufficient' : 'Event attendance not recognized');
      if (input === null) return;
      remarks = input || 'Request rejected by Program Manager';
    }

    setLoadingAction(recordId);
    try {
      const res = await fetch('/api/attendance/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          action,
          recordId,
          reviewerName: `${user.full_name} (Program Manager)`,
          remarks,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setNotification({
          type: 'success',
          text: action === 'approve' 
            ? `Successfully approved ${type.toUpperCase()} request! Attendance marked as Excused.`
            : `${type.toUpperCase()} request rejected.`,
        });
        loadApprovals();
      } else {
        setNotification({ type: 'error', text: data.error || 'Failed to process approval.' });
      }
    } catch {
      // Local fallback
      if (type === 'od') {
        if (action === 'approve') db.approveOD(recordId, `${user.full_name} (Program Manager)`);
        else db.rejectOD(recordId, `${user.full_name} (Program Manager)`, remarks);
      } else {
        if (action === 'approve') db.approveMedical(recordId, `${user.full_name} (Program Manager)`);
        else db.rejectMedical(recordId, `${user.full_name} (Program Manager)`, remarks);
      }
      setNotification({ type: 'success', text: `Processed ${type.toUpperCase()} update.` });
      loadApprovals();
    } finally {
      setLoadingAction(null);
    }
  };

  const filteredRecords = records.filter(r => {
    const isPendingMed = r.status === 'pending_medical';
    const isPendingOD = r.status === 'pending_od';
    const isResolved = r.status === 'excused' || r.status === 'rejected_od' || r.status === 'rejected_medical';

    if (activeTab === 'medical' && !isPendingMed) return false;
    if (activeTab === 'od' && !isPendingOD) return false;
    if (activeTab === 'resolved' && !isResolved) return false;
    if (activeTab === 'all' && isResolved) return false; // In 'all' tab show all pending

    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (r.student_name && r.student_name.toLowerCase().includes(q)) ||
      (r.student_usn && r.student_usn.toLowerCase().includes(q)) ||
      (r.course_code && r.course_code.toLowerCase().includes(q)) ||
      (r.course_name && r.course_name.toLowerCase().includes(q)) ||
      (r.od_event_name && r.od_event_name.toLowerCase().includes(q))
    );
  });

  const pendingMedicalCount = records.filter(r => r.status === 'pending_medical').length;
  const pendingODCount = records.filter(r => r.status === 'pending_od').length;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#1e3a8a] via-[#1e40af] to-[#0f766e] text-white rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold tracking-wider uppercase px-2.5 py-1 rounded bg-[#92d40e] text-black">
              Program Manager Approvals
            </span>
            {(pendingMedicalCount > 0 || pendingODCount > 0) && (
              <span className="text-[11px] font-bold uppercase px-2.5 py-1 rounded bg-amber-400 text-black animate-pulse">
                {pendingMedicalCount + pendingODCount} Actions Required
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black mt-2 tracking-tight">
            Medical &amp; On Duty (OD) Verification Hub
          </h1>
          <p className="text-xs text-blue-100 mt-1">
            Review uploaded medical certificates and institutional On Duty claims for official attendance condonation.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/manager"
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors border border-white/20 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Manager Hub</span>
          </Link>
        </div>
      </div>

      {/* Notification Banner */}
      {notification && (
        <div className={`p-4 rounded-xl flex items-center justify-between text-xs font-semibold ${
          notification.type === 'success' 
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
            : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          <div className="flex items-center gap-2">
            {notification.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{notification.text}</span>
          </div>
          <button onClick={() => setNotification(null)} className="text-gray-400 hover:text-gray-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tabs and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="grid grid-cols-4 gap-1 bg-gray-100 p-1.5 rounded-xl w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('all')}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'all' ? 'bg-white text-[#1e3a8a] shadow-xs' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <span>All Pending</span>
            <span className="font-mono text-[10px] bg-blue-100 text-[#1e3a8a] px-1.5 py-0.2 rounded-full">
              {pendingMedicalCount + pendingODCount}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('medical')}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'medical' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Medical</span>
            {pendingMedicalCount > 0 && (
              <span className="font-mono text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded-full">
                {pendingMedicalCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('od')}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'od' ? 'bg-white text-purple-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>On Duty</span>
            {pendingODCount > 0 && (
              <span className="font-mono text-[10px] bg-purple-100 text-purple-800 px-1.5 py-0.2 rounded-full">
                {pendingODCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('resolved')}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'resolved' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <span>History</span>
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search student USN, name, subject..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-200 bg-white focus:outline-hidden focus:border-[#1e3a8a]"
          />
        </div>
      </div>

      {/* Approvals Table / Grid */}
      <div className="bg-white rounded-2xl border border-[var(--border-grey)] overflow-hidden shadow-xs">
        {filteredRecords.length === 0 ? (
          <div className="p-16 text-center text-xs text-gray-500">
            <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            <p className="font-bold text-gray-700">No applications in this category.</p>
            <p className="text-gray-400 mt-0.5">All student attendance condonation requests have been reviewed.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredRecords.map((rec) => {
              const isMedical = rec.verification_method === 'medical_request' || rec.status === 'pending_medical' || rec.status === 'rejected_medical';
              const isPending = rec.status === 'pending_medical' || rec.status === 'pending_od';
              const isApproved = rec.status === 'excused';

              return (
                <div key={rec.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-gray-50/70 transition-colors">
                  {/* Left: Student & Subject Details */}
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                        isMedical ? 'bg-emerald-100 text-emerald-800' : 'bg-purple-100 text-purple-800'
                      }`}>
                        {isMedical ? 'Medical Certificate' : 'On Duty (OD)'}
                      </span>

                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                        isApproved
                          ? 'bg-emerald-100 text-emerald-800'
                          : isPending
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {isApproved ? 'Approved (Excused)' : isPending ? 'Pending PM Review' : 'Rejected'}
                      </span>

                      <span className="text-[11px] font-mono text-gray-400">
                        {new Date(rec.marked_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} at {new Date(rec.marked_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-gray-900">{rec.student_name}</h3>
                      <span className="font-mono text-xs font-bold text-[#1e3a8a] bg-blue-50 px-2 py-0.5 rounded">
                        {rec.student_usn}
                      </span>
                    </div>

                    <p className="text-xs text-gray-600">
                      Subject: <strong>{rec.course_code} - {rec.course_name}</strong>
                    </p>

                    {/* Duty / Illness details */}
                    <div className="text-xs text-gray-700 bg-gray-50 p-3 rounded-xl border border-gray-100 space-y-0.5">
                      {isMedical ? (
                        <>
                          <p className="font-semibold text-gray-900">Condition / Reason: {rec.medical_reason}</p>
                          {rec.medical_certificate_name && (
                            <p className="text-[11px] text-gray-500 font-mono">Attachment: {rec.medical_certificate_name}</p>
                          )}
                        </>
                      ) : (
                        <>
                          <p className="font-semibold text-gray-900">Event: {rec.od_event_name || 'Academic Event'}</p>
                          <p className="text-[11px] text-gray-600">Duty Description: {rec.od_reason}</p>
                        </>
                      )}
                      {rec.rejection_reason && (
                        <p className="text-[11px] text-red-600 font-semibold pt-1">
                          Rejection Reason: {rec.rejection_reason}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right: Certificate Preview & Actions */}
                  <div className="flex flex-wrap md:flex-col items-end gap-2.5 shrink-0">
                    {/* View Certificate Button (for medical) */}
                    {isMedical && rec.medical_certificate_url && (
                      <button
                        onClick={() => setSelectedCertificate({
                          url: rec.medical_certificate_url || '',
                          name: rec.medical_certificate_name || 'Medical Certificate',
                          student: `${rec.student_name} (${rec.student_usn})`,
                        })}
                        className="py-2 px-3.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1e3a8a] text-xs font-bold flex items-center gap-1.5 transition-colors border border-blue-200 shadow-xs"
                      >
                        <Eye className="w-4 h-4" />
                        <span>View Certificate</span>
                      </button>
                    )}

                    {/* Approve / Reject Buttons (if pending) */}
                    {isPending && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleAction(isMedical ? 'medical' : 'od', 'approve', rec.id)}
                          disabled={loadingAction === rec.id}
                          className="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm"
                        >
                          <Check className="w-4 h-4" />
                          <span>Approve (Excused)</span>
                        </button>
                        <button
                          onClick={() => handleAction(isMedical ? 'medical' : 'od', 'reject', rec.id)}
                          disabled={loadingAction === rec.id}
                          className="py-2 px-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center gap-1.5 transition-colors border border-red-200"
                        >
                          <X className="w-4 h-4" />
                          <span>Reject</span>
                        </button>
                      </div>
                    )}

                    {/* Resolution badge if already resolved */}
                    {!isPending && (
                      <div className="text-right">
                        <span className="text-[10px] text-gray-400 block">
                          Reviewed by: {rec.medical_approved_by || rec.od_approved_by || 'Program Manager'}
                        </span>
                        <span className="text-[10px] text-gray-400 font-mono">
                          {rec.medical_approved_at || rec.od_approved_at ? new Date(rec.medical_approved_at || rec.od_approved_at || '').toLocaleDateString('en-IN') : ''}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Medical Certificate Preview Modal */}
      {selectedCertificate && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-gray-200">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  Medical Certificate Preview
                </h3>
                <p className="text-xs text-gray-500 font-mono">
                  {selectedCertificate.student} • {selectedCertificate.name}
                </p>
              </div>
              <button
                onClick={() => setSelectedCertificate(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-4 bg-gray-100 flex items-center justify-center min-h-[300px]">
              {selectedCertificate.url.startsWith('data:image') || selectedCertificate.url.match(/\.(jpeg|jpg|png|gif)$/i) ? (
                <img
                  src={selectedCertificate.url}
                  alt="Medical Certificate"
                  className="max-h-[70vh] object-contain rounded-lg border border-gray-300 shadow-xs"
                />
              ) : selectedCertificate.url.startsWith('data:application/pdf') || selectedCertificate.url.endsWith('.pdf') ? (
                <iframe
                  src={selectedCertificate.url}
                  title="Medical Certificate Document"
                  className="w-full h-[70vh] rounded-lg border border-gray-300"
                />
              ) : (
                <div className="text-center p-6 bg-white rounded-xl shadow-xs">
                  <FileText className="w-12 h-12 text-[#1e3a8a] mx-auto mb-2" />
                  <p className="text-xs font-bold text-gray-800">{selectedCertificate.name}</p>
                  <a
                    href={selectedCertificate.url}
                    download={selectedCertificate.name}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-[#1e3a8a] text-white text-xs font-bold rounded-lg hover:bg-blue-900"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Download / Open Document</span>
                  </a>
                </div>
              )}
            </div>

            <div className="p-3 border-t border-gray-200 bg-white flex justify-end">
              <button
                onClick={() => setSelectedCertificate(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold rounded-lg"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
