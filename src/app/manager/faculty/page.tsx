'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { Profile, Department } from '@/types';
import { 
  ArrowLeft, 
  Plus, 
  Users, 
  Edit3, 
  Trash2, 
  KeyRound, 
  Mail, 
  Phone, 
  CheckCircle, 
  Search, 
  AlertCircle,
  Copy,
  Check,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  X
} from 'lucide-react';

export default function ManagerFacultyPage() {
  const [faculty, setFaculty] = useState<Profile[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDept, setFilterDept] = useState('all');
  const [sortField, setSortField] = useState<'full_name' | 'usn_faculty_id' | 'department_name'>('full_name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  
  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState<Profile | null>(null);

  // Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [facultyId, setFacultyId] = useState('');
  const [deptId, setDeptId] = useState('');
  const [deptIds, setDeptIds] = useState<string[]>([]);
  const [phone, setPhone] = useState('');

  // Password reset alert
  const [resetFeedback, setResetFeedback] = useState<{ email: string; link: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadData();
    window.addEventListener('classtrack_data_synced', loadData);
    void db.syncWithSupabase();
    return () => window.removeEventListener('classtrack_data_synced', loadData);
  }, []);

  const loadData = () => {
    // Hierarchy rule: If the program manager logins, dean, hod, and program manager should NOT be there in the faculty list;
    // other than that everything should be there (all teaching faculty staff).
    const profiles = db.getProfiles().filter(p =>
      p.role !== 'dean' &&
      p.role !== 'admin' &&
      p.role !== 'hod' &&
      p.role !== 'sub_admin' &&
      p.role !== 'program_manager' &&
      p.role !== 'student'
    );
    setFaculty(profiles);
    const depts = db.getDepartments();
    setDepartments(depts);
    if (depts.length > 0 && !deptId) setDeptId(depts[0].id);
  };

  const handleOpenAdd = () => {
    setFullName('');
    setEmail('');
    setFacultyId('');
    setPhone('');
    setDeptIds(departments.length > 0 ? [departments[0].id] : []);
    if (departments.length > 0) setDeptId(departments[0].id);
    setShowAddModal(true);
  };

  const handleOpenEdit = (f: Profile) => {
    setEditingFaculty(f);
    setFullName(f.full_name);
    setEmail(f.email);
    setFacultyId(f.usn_faculty_id || '');
    setDeptId(f.department_id || (departments[0]?.id || ''));
    setDeptIds(f.department_ids?.length ? f.department_ids : f.department_id ? [f.department_id] : []);
    setPhone(f.phone || '');
  };

  const handleSaveFaculty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !facultyId) return;

    const dept = departments.find(d => d.id === deptId);

    if (editingFaculty) {
      db.updateProfile(editingFaculty.id, {
        full_name: fullName,
        email,
        usn_faculty_id: facultyId,
        department_id: deptIds[0] || deptId,
        department_name: departments.find(d => d.id === (deptIds[0] || deptId))?.name,
        department_ids: deptIds,
        phone,
      });
      setEditingFaculty(null);
    } else {
      db.addProfile({
        full_name: fullName,
        email,
        role: 'faculty',
        usn_faculty_id: facultyId,
        department_id: deptIds[0] || deptId,
        department_name: departments.find(d => d.id === (deptIds[0] || deptId))?.name,
        department_ids: deptIds,
        phone,
      });
      setShowAddModal(false);
    }

    loadData();
  };

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Are you sure you want to remove faculty member "${name}"?`)) {
      db.deleteProfile(id);
      loadData();
    }
  };

  const handleSendPasswordReset = (fEmail: string) => {
    const res = db.sendPasswordReset(fEmail);
    if (res.success) {
      setResetFeedback({ email: fEmail, link: res.resetLink });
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

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDir('asc'); }
  };

  const SortIcon = ({ field }: { field: typeof sortField }) =>
    sortField !== field
      ? <ArrowUpDown className="w-3 h-3 text-gray-400 inline ml-1" />
      : sortDir === 'asc'
        ? <ArrowUp className="w-3 h-3 text-[#1e3a8a] inline ml-1" />
        : <ArrowDown className="w-3 h-3 text-[#1e3a8a] inline ml-1" />;

  const filteredFaculty = faculty
    .filter((f) => {
      const matchesSearch =
        f.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        f.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (f.usn_faculty_id && f.usn_faculty_id.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesDept = filterDept === 'all' || f.department_id === filterDept;
      return matchesSearch && matchesDept;
    })
    .sort((a, b) => {
      let aVal = '', bVal = '';
      if (sortField === 'full_name') { aVal = a.full_name; bVal = b.full_name; }
      else if (sortField === 'usn_faculty_id') { aVal = a.usn_faculty_id || ''; bVal = b.usn_faculty_id || ''; }
      else if (sortField === 'department_name') { aVal = a.department_name || ''; bVal = b.department_name || ''; }
      const cmp = aVal.localeCompare(bVal);
      return sortDir === 'asc' ? cmp : -cmp;
    });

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
            Faculty Directory &amp; Staff Administration
          </h1>
          <p className="text-xs text-gray-500">
            Add, edit, or remove faculty members and dispatch password reset recovery links.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#92d40e] text-black font-extrabold text-xs hover:bg-[#85c20c] transition-all shadow-md"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Faculty</span>
        </button>
      </div>

      {/* Password Reset Dispatched Notification */}
      {resetFeedback && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <KeyRound className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold">Password Reset Link Dispatched to {resetFeedback.email}</p>
              <p className="text-[11px] font-mono text-amber-800 break-all mt-0.5">{resetFeedback.link}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleCopyLink}
              className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 text-xs font-semibold hover:bg-amber-100 flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied Link' : 'Copy Link'}</span>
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

      {/* Search, Filter & Sort Bar */}
      <div className="bg-white rounded-xl border border-[var(--border-grey)] shadow-xs">
        <div className="p-3 flex flex-col sm:flex-row gap-3 items-center">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by name, email, or faculty ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 focus:outline-hidden focus:border-[#1e3a8a]"
            />
          </div>

          <select
            value={filterDept}
            onChange={(e) => setFilterDept(e.target.value)}
            className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-hidden min-w-[160px]"
          >
            <option value="all">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.code} – {d.name}</option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 shrink-0">
            <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
            <select
              value={sortField}
              onChange={(e) => setSortField(e.target.value as typeof sortField)}
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-hidden"
            >
              <option value="full_name">Sort: Name</option>
              <option value="usn_faculty_id">Sort: Staff ID</option>
              <option value="department_name">Sort: Department</option>
            </select>
            <button
              type="button"
              onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
              className={`p-1.5 rounded-lg border transition-colors ${
                sortDir === 'asc'
                  ? 'border-blue-200 bg-blue-50 text-[#1e3a8a]'
                  : 'border-orange-200 bg-orange-50 text-orange-700'
              }`}
            >
              {sortDir === 'asc' ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          <span className="text-[11px] text-gray-400 shrink-0 hidden sm:block">
            {filteredFaculty.length} / {faculty.length} faculty
          </span>
        </div>

        {(filterDept !== 'all' || searchQuery) && (
          <div className="px-3 pb-2.5 flex flex-wrap gap-1.5">
            {searchQuery && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-blue-50 text-[#1e3a8a] border border-blue-200 rounded-full px-2 py-0.5">
                Search: &ldquo;{searchQuery}&rdquo;
                <button onClick={() => setSearchQuery('')} className="ml-0.5 hover:text-red-500"><X className="w-3 h-3" /></button>
              </span>
            )}
            {filterDept !== 'all' && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full px-2 py-0.5">
                Dept: {departments.find(d => d.id === filterDept)?.code}
                <button onClick={() => setFilterDept('all')} className="ml-0.5 hover:text-red-500"><X className="w-3 h-3" /></button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Faculty Cards Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredFaculty.map((f) => (
          <div key={f.id} className="bg-white rounded-2xl border border-[var(--border-grey)] p-5 shadow-xs flex flex-col justify-between hover:border-gray-300 transition-all">
            <div>
              <div className="flex items-start justify-between">
                <span className="font-mono text-xs font-bold text-[#1e3a8a] bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                  {f.usn_faculty_id}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                  <CheckCircle className="w-3 h-3" /> Active
                </span>
              </div>

              <h3 className="text-sm font-bold text-gray-900 mt-2.5">
                {f.full_name}
              </h3>
              {/* Department badges — shows all departments */}
              <div className="flex flex-wrap gap-1 mt-1">
                {(f.department_ids?.length ? f.department_ids : f.department_id ? [f.department_id] : []).map((did) => {
                  const d = departments.find(dep => dep.id === did);
                  return d ? (
                    <span key={did} className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-[#1e3a8a] border border-blue-100">
                      {d.code}
                    </span>
                  ) : null;
                })}
                {!f.department_ids?.length && !f.department_id && (
                  <span className="text-xs text-gray-400 italic">No dept assigned</span>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 space-y-1.5 text-xs text-gray-600">
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-gray-400" />
                  <span className="truncate">{f.email}</span>
                </div>
                {f.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-gray-400" />
                    <span>{f.phone}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
              <button
                onClick={() => handleSendPasswordReset(f.email)}
                title="Send Password Reset Link"
                className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold border border-amber-200 transition-colors flex items-center gap-1"
              >
                <KeyRound className="w-3 h-3" />
                <span>Reset Password</span>
              </button>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleOpenEdit(f)}
                  title="Edit faculty information"
                  className="p-1.5 text-gray-500 hover:text-[#1e3a8a] hover:bg-gray-100 rounded-md transition-colors"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(f.id, f.full_name)}
                  title="Remove faculty member"
                  className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Faculty Modal */}
      {(showAddModal || editingFaculty) && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-200">
            <h3 className="text-base font-bold text-gray-900 mb-1">
              {editingFaculty ? 'Edit Faculty Information' : 'Add New Faculty Member'}
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              Enter official academic credentials and department assignment.
            </p>

            <form onSubmit={handleSaveFaculty} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Full Name (with Title)
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Prabhakara B. K"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Institutional Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. hodengg@yenepoya.edu.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Faculty Staff ID
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="YSET-FAC-042"
                    value={facultyId}
                    onChange={(e) => setFacultyId(e.target.value)}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Academic Program
                  </label>
                  <select
                    value={deptId}
                    onChange={(e) => setDeptId(e.target.value)}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300"
                  >
                    <option value="">-- No Department Assigned --</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code} - {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Multi-department selector */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Departments Taught
                  <span className="ml-1.5 text-[10px] font-normal text-gray-400">(select one or more)</span>
                </label>
                <div className="grid grid-cols-2 gap-1.5 p-3 border border-gray-200 rounded-lg bg-gray-50 max-h-36 overflow-y-auto">
                  {departments.map((d) => {
                    const checked = deptIds.includes(d.id);
                    return (
                      <label
                        key={d.id}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors text-xs font-medium border select-none ${
                          checked
                            ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                            : 'bg-white text-gray-700 border-gray-200 hover:border-[#1e3a8a] hover:text-[#1e3a8a]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={checked}
                          onChange={() =>
                            setDeptIds((prev) =>
                              checked ? prev.filter((id) => id !== d.id) : [...prev, d.id]
                            )
                          }
                        />
                        <span className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                          checked ? 'bg-white border-white' : 'border-gray-300 bg-white'
                        }`}>
                          {checked && <Check className="w-2.5 h-2.5 text-[#1e3a8a]" />}
                        </span>
                        <span className="truncate">{d.code}</span>
                      </label>
                    );
                  })}
                </div>
                {deptIds.length > 0 && (
                  <p className="text-[10px] text-gray-500 mt-1">
                    Primary: <strong>{departments.find(d => d.id === deptIds[0])?.name}</strong>
                    {deptIds.length > 1 && ` · +${deptIds.length - 1} more`}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Contact Phone
                </label>
                <input
                  type="text"
                  placeholder="+91 98450 23456"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingFaculty(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-xs"
                >
                  {editingFaculty ? 'Update Faculty' : 'Add Faculty'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
