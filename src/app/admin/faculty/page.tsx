'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { useAuth } from '@/context/AuthContext';
import { Profile, Department } from '@/types';
import {
  ArrowLeft,
  Plus,
  Users,
  CheckCircle,
  Search,
  Mail,
  Phone,
  ShieldCheck,
  Building2,
  Edit3,
  Trash2,
  X,
  Save,
  Check,
  ArrowUpDown,
  ArrowUp,
  ArrowDown
} from 'lucide-react';

export default function AdminFacultyPage() {
  const { user, role: currentRole } = useAuth();
  const isHOD = currentRole === 'hod' || currentRole === 'sub_admin' || user?.role === 'hod' || user?.role === 'sub_admin';

  const [faculty, setFaculty] = useState<Profile[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'faculty' | 'hod' | 'program_manager'>('all');
  const [filterDept, setFilterDept] = useState('all');
  const [sortField, setSortField] = useState<'full_name' | 'usn_faculty_id' | 'role' | 'department_name'>('full_name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [showAddModal, setShowAddModal] = useState(false);

  // Add Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [facultyId, setFacultyId] = useState('');
  const [deptId, setDeptId] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'faculty' | 'hod' | 'program_manager'>('faculty');

  // Edit Form states
  const [editingFaculty, setEditingFaculty] = useState<Profile | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editFacultyId, setEditFacultyId] = useState('');
  const [editDeptId, setEditDeptId] = useState('');
  const [editDeptIds, setEditDeptIds] = useState<string[]>([]);
  const [editPhone, setEditPhone] = useState('');
  const [editRole, setEditRole] = useState<'faculty' | 'hod' | 'program_manager'>('faculty');
  const [editSuccess, setEditSuccess] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  const refresh = () => {
    let profiles = db.getProfiles();
    if (isHOD) {
      // HOD Hierarchy: hod and deans should NOT be there in the faculty list, other than that everything should be there
      profiles = profiles.filter(p =>
        p.role !== 'dean' &&
        p.role !== 'admin' &&
        p.role !== 'hod' &&
        p.role !== 'sub_admin' &&
        p.role !== 'student'
      );
    } else {
      // Dean Hierarchy: Dean sees HOD, Program Manager, and all Faculty Staff (excludes Dean themselves)
      profiles = profiles.filter(p =>
        p.role !== 'dean' &&
        p.role !== 'admin' &&
        p.role !== 'student'
      );
    }
    setFaculty(profiles);
    const depts = db.getDepartments();
    setDepartments(depts);
    if (depts.length > 0 && !deptId) setDeptId(depts[0].id);
  };

  useEffect(() => {
    refresh();
    window.addEventListener('classtrack_data_synced', refresh);
    void db.syncWithSupabase();
    return () => window.removeEventListener('classtrack_data_synced', refresh);
  }, [currentRole, user]);

  const handleAddFaculty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !facultyId) return;

    const dept = departments.find(d => d.id === deptId);
    db.addProfile({
      full_name: fullName.trim(),
      email: email.trim().toLowerCase(),
      role: role,
      usn_faculty_id: facultyId.trim().toUpperCase(),
      department_id: deptId,
      department_name: dept?.name,
      phone: phone.trim(),
    });

    refresh();
    setShowAddModal(false);
    setFullName('');
    setEmail('');
    setFacultyId('');
    setPhone('');
    setRole('faculty');
  };

  const handleOpenEdit = (f: Profile) => {
    setEditingFaculty(f);
    setEditFullName(f.full_name);
    setEditEmail(f.email);
    setEditFacultyId(f.usn_faculty_id || '');
    setEditDeptId(f.department_id || (departments[0]?.id || ''));
    // Seed multi-dept: use existing array or fall back to single dept_id
    setEditDeptIds(f.department_ids?.length ? f.department_ids : f.department_id ? [f.department_id] : []);
    setEditPhone(f.phone || '');
    setEditRole((f.role === 'hod' || f.role === 'sub_admin' ? 'hod' : f.role === 'program_manager' ? 'program_manager' : 'faculty') as 'faculty' | 'hod' | 'program_manager');
    setEditSuccess(null);
    setEditError(null);
  };

  const handleUpdateFaculty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFaculty) return;

    if (!editFullName.trim() || !editEmail.trim() || !editFacultyId.trim()) {
      setEditError('Name, Email, and Faculty Staff ID are required.');
      return;
    }

    if (editDeptIds.length === 0) {
      setEditError('Please select at least one department.');
      return;
    }

    // Primary department = first selected; store all in department_ids
    const primaryDeptId = editDeptIds[0];
    const primaryDept = departments.find(d => d.id === primaryDeptId);
    const updated = db.updateProfile(editingFaculty.id, {
      full_name: editFullName.trim(),
      email: editEmail.trim().toLowerCase(),
      usn_faculty_id: editFacultyId.trim().toUpperCase(),
      department_id: primaryDeptId || undefined,
      department_name: primaryDept?.name || 'Engineering',
      department_ids: editDeptIds,
      phone: editPhone.trim(),
      role: editRole,
    });

    if (updated) {
      setEditSuccess('Faculty information updated successfully!');
      refresh();
      setTimeout(() => {
        setEditingFaculty(null);
        setEditSuccess(null);
      }, 700);
    } else {
      setEditError('Failed to update faculty profile.');
    }
  };

  const handleDeleteFaculty = (id: string, name: string) => {
    if (confirm(`Are you sure you want to remove "${name}" from the faculty directory?`)) {
      db.deleteProfile(id);
      refresh();
      if (editingFaculty?.id === id) setEditingFaculty(null);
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
      const matchesRole =
        filterRole === 'all' ||
        (filterRole === 'hod' && (f.role === 'hod' || f.role === 'sub_admin')) ||
        f.role === filterRole;
      const matchesDept = filterDept === 'all' || f.department_id === filterDept;
      return matchesSearch && matchesRole && matchesDept;
    })
    .sort((a, b) => {
      let aVal = '', bVal = '';
      if (sortField === 'full_name') { aVal = a.full_name; bVal = b.full_name; }
      else if (sortField === 'usn_faculty_id') { aVal = a.usn_faculty_id || ''; bVal = b.usn_faculty_id || ''; }
      else if (sortField === 'role') { aVal = a.role; bVal = b.role; }
      else if (sortField === 'department_name') { aVal = a.department_name || ''; bVal = b.department_name || ''; }
      const cmp = aVal.localeCompare(bVal);
      return sortDir === 'asc' ? cmp : -cmp;
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#1e3a8a] transition-colors mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Admin Home</span>
          </Link>
          <h1 className="text-2xl font-black text-[#1e3a8a] tracking-tight">
            Faculty Directory &amp; Access Control
          </h1>
          <p className="text-xs text-gray-500">
            Create, edit, approve, and oversee teaching faculty across engineering disciplines.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1e3a8a] text-white text-xs font-bold hover:bg-blue-900 transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Add Faculty Member</span>
        </button>
      </div>

      {/* Search, Filter & Sort Bar */}
      <div className="bg-white rounded-xl border border-[var(--border-grey)] shadow-xs">
        <div className="p-3 flex flex-col sm:flex-row gap-3 items-center">
          {/* Search */}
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

          {/* Role filter */}
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value as typeof filterRole)}
            className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-hidden min-w-[150px]"
          >
            <option value="all">All Roles</option>
            <option value="faculty">Faculty Staff</option>
            {!isHOD && <option value="hod">HOD</option>}
            <option value="program_manager">Program Manager</option>
          </select>

          {/* Dept filter */}
          <select
            value={filterDept}
            onChange={(e) => setFilterDept(e.target.value)}
            className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-hidden min-w-[150px]"
          >
            <option value="all">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.code} – {d.name}</option>
            ))}
          </select>

          {/* Sort */}
          <div className="flex items-center gap-1.5 shrink-0">
            <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
            <select
              value={sortField}
              onChange={(e) => setSortField(e.target.value as typeof sortField)}
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-hidden"
            >
              <option value="full_name">Sort: Name</option>
              <option value="usn_faculty_id">Sort: Staff ID</option>
              <option value="role">Sort: Role</option>
              <option value="department_name">Sort: Department</option>
            </select>
            <button
              type="button"
              onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
              className={`p-1.5 rounded-lg border transition-colors ${sortDir === 'asc'
                  ? 'border-blue-200 bg-blue-50 text-[#1e3a8a]'
                  : 'border-orange-200 bg-orange-50 text-orange-700'
                }`}
              title={sortDir === 'asc' ? 'Ascending' : 'Descending'}
            >
              {sortDir === 'asc' ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          <span className="text-[11px] text-gray-400 shrink-0 hidden lg:block">
            {filteredFaculty.length} / {faculty.length} members
          </span>
        </div>

        {/* Active filter chips */}
        {(filterRole !== 'all' || filterDept !== 'all' || searchQuery) && (
          <div className="px-3 pb-2.5 flex flex-wrap gap-1.5">
            {searchQuery && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-blue-50 text-[#1e3a8a] border border-blue-200 rounded-full px-2 py-0.5">
                Search: &ldquo;{searchQuery}&rdquo;
                <button onClick={() => setSearchQuery('')} className="ml-0.5 hover:text-red-500"><X className="w-3 h-3" /></button>
              </span>
            )}
            {filterRole !== 'all' && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200 rounded-full px-2 py-0.5">
                Role: {filterRole === 'hod' ? 'HOD' : filterRole === 'program_manager' ? 'Program Manager' : 'Faculty'}
                <button onClick={() => setFilterRole('all')} className="ml-0.5 hover:text-red-500"><X className="w-3 h-3" /></button>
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
          <div key={f.id} className="bg-white rounded-xl border border-[var(--border-grey)] p-5 shadow-xs flex flex-col justify-between hover:border-gray-300 transition-all">
            <div>
              <div className="flex items-start justify-between">
                <span className="font-mono text-xs font-bold text-[#1e3a8a] bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                  {f.usn_faculty_id || 'ID PENDING'}
                </span>
                <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${f.role === 'hod' || f.role === 'sub_admin'
                    ? 'text-purple-800 bg-purple-100'
                    : f.role === 'program_manager'
                      ? 'text-amber-800 bg-amber-100'
                      : 'text-emerald-800 bg-emerald-100'
                  }`}>
                  <CheckCircle className="w-3 h-3" />
                  {f.role === 'hod' || f.role === 'sub_admin'
                    ? 'HOD & Faculty'
                    : f.role === 'program_manager'
                      ? 'Program Mgr & Faculty'
                      : 'Faculty Staff'}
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

            <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-400">
              <span>Added: {new Date(f.created_at).toLocaleDateString()}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenEdit(f)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-[#1e3a8a] hover:bg-blue-100 transition-colors"
                  title="Edit faculty member details"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Faculty Modal */}
      {editingFaculty && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-blue-50 text-[#1e3a8a]">
                  <Users className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Edit Faculty Member</h3>
                  <p className="text-[11px] text-gray-400">Modify credentials, roles, and institutional profile</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingFaculty(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {editError && (
              <div className="mt-3 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {editError}
              </div>
            )}

            {editSuccess && (
              <div className="mt-3 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>{editSuccess}</span>
              </div>
            )}

            <form onSubmit={handleUpdateFaculty} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Full Name (with Title)
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Prabhakara B. K"
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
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
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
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
                    value={editFacultyId}
                    onChange={(e) => setEditFacultyId(e.target.value)}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    placeholder="+91 98450 23456"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300"
                  />
                </div>
              </div>

              {/* Administrative Role */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Administrative Role
                </label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as 'faculty' | 'hod' | 'program_manager')}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 font-medium"
                >
                  <option value="faculty">Faculty Staff</option>
                  <option value="hod">HOD (Department Head)</option>
                  <option value="program_manager">Program Manager</option>
                </select>
              </div>

              {/* Multi-department selector */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Departments Taught
                  <span className="ml-1.5 text-[10px] font-normal text-gray-400">(select one or more)</span>
                </label>
                <div className="grid grid-cols-2 gap-1.5 p-3 border border-gray-200 rounded-lg bg-gray-50 max-h-36 overflow-y-auto">
                  {departments.map((d) => {
                    const checked = editDeptIds.includes(d.id);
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
                            setEditDeptIds((prev) =>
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
                {editDeptIds.length > 0 && (
                  <p className="text-[10px] text-gray-500 mt-1">
                    Primary: <strong>{departments.find(d => d.id === editDeptIds[0])?.name}</strong>
                    {editDeptIds.length > 1 && ` · +${editDeptIds.length - 1} more`}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => handleDeleteFaculty(editingFaculty.id, editingFaculty.full_name)}
                  className="px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-lg flex items-center gap-1 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Faculty</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingFaculty(null)}
                    className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-xs flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Changes</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Faculty Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-200">
            <h3 className="text-base font-bold text-gray-900 mb-4">
              Add Faculty Member
            </h3>

            <form onSubmit={handleAddFaculty} className="space-y-4">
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
                    Department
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

              <div className="grid grid-cols-2 gap-3">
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
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Role Designation
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as 'faculty' | 'hod' | 'program_manager')}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300"
                  >
                    <option value="faculty">Faculty Staff</option>
                    {!isHOD && <option value="hod">HOD (Department Head)</option>}
                    <option value="program_manager">Program Manager</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-xs"
                >
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
