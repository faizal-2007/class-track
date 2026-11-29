'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { Course, Department, Profile } from '@/types';
import { 
  ArrowLeft, 
  Plus, 
  BookOpen, 
  Edit3, 
  Trash2, 
  UserCheck, 
  UserX, 
  Search, 
  CheckCircle, 
  Layers,
  GraduationCap
} from 'lucide-react';

export default function ManagerSubjectsPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [facultyList, setFacultyList] = useState<Profile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState('all');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);

  // Form states
  const [courseCode, setCourseCode] = useState('');
  const [courseName, setCourseName] = useState('');
  const [deptId, setDeptId] = useState('');
  const [credits, setCredits] = useState(4);
  const [assignedFacultyId, setAssignedFacultyId] = useState('');

  // Quick Assign Teacher Modal
  const [assigningCourse, setAssigningCourse] = useState<Course | null>(null);
  const [quickTeacherId, setQuickTeacherId] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const c = db.getCourses();
    setCourses(c);
    const d = db.getDepartments();
    setDepartments(d);
    if (d.length > 0 && !deptId) setDeptId(d[0].id);
    const fac = db.getProfiles().filter(p => p.role === 'faculty');
    setFacultyList(fac);
  };

  const handleOpenAdd = () => {
    setCourseCode('');
    setCourseName('');
    setCredits(4);
    setAssignedFacultyId('');
    if (departments.length > 0) setDeptId(departments[0].id);
    setShowAddModal(true);
  };

  const handleOpenEdit = (c: Course) => {
    setEditingCourse(c);
    setCourseCode(c.code);
    setCourseName(c.name);
    setDeptId(c.department_id);
    setCredits(c.credits);
    setAssignedFacultyId(c.assigned_faculty_id || '');
  };

  const handleSaveCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseCode || !courseName || !deptId) return;

    if (editingCourse) {
      db.updateCourse(editingCourse.id, {
        code: courseCode.toUpperCase(),
        name: courseName,
        department_id: deptId,
        credits: Number(credits),
        assigned_faculty_id: assignedFacultyId || undefined,
      });
      setEditingCourse(null);
    } else {
      db.addCourse(
        courseCode.toUpperCase(),
        courseName,
        deptId,
        Number(credits),
        assignedFacultyId || undefined
      );
      setShowAddModal(false);
    }

    loadData();
  };

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete subject "${name}"?`)) {
      db.deleteCourse(id);
      loadData();
    }
  };

  const handleQuickAssignTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningCourse) return;
    db.assignFacultyToCourse(assigningCourse.id, quickTeacherId);
    setAssigningCourse(null);
    loadData();
  };

  const filteredCourses = courses.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.assigned_faculty_name && c.assigned_faculty_name.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesDept = selectedDeptFilter === 'all' || c.department_id === selectedDeptFilter;
    return matchesSearch && matchesDept;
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
            Curriculum Subjects &amp; Teacher Assignment
          </h1>
          <p className="text-xs text-gray-500">
            Add/edit/delete subjects and designate lead faculty instructors across B.Tech CSE and B.Tech AIML.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#92d40e] text-black font-extrabold text-xs hover:bg-[#85c20c] transition-all shadow-md"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Subject</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-[var(--border-grey)] flex flex-col sm:flex-row gap-3 items-center justify-between shadow-xs">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by code, subject name, or teacher..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 focus:outline-hidden focus:border-[#1e3a8a]"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <span className="text-xs text-gray-500">Program:</span>
          <select
            value={selectedDeptFilter}
            onChange={(e) => setSelectedDeptFilter(e.target.value)}
            className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-hidden"
          >
            <option value="all">All Programs (CSE &amp; AIML)</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code} - {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Subjects Table */}
      <div className="bg-white rounded-xl border border-[var(--border-grey)] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Subject Code</th>
                <th className="py-3 px-4">Subject Title</th>
                <th className="py-3 px-4">Program Track</th>
                <th className="py-3 px-4">Credits</th>
                <th className="py-3 px-4">Assigned Teacher</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredCourses.map((c) => (
                <tr key={c.id} className="hover:bg-blue-50/20 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-[#1e3a8a]">
                    {c.code}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-gray-900">
                    {c.name}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-[#1e3a8a] text-[10px] font-bold">
                      {c.department_code || 'B.Tech CSE'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-gray-600">
                    {c.credits} Credits
                  </td>
                  <td className="py-3.5 px-4">
                    {c.assigned_faculty_name ? (
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[11px] font-bold border border-emerald-200">
                          <UserCheck className="w-3 h-3 text-emerald-600" />
                          <span>{c.assigned_faculty_name}</span>
                        </span>
                        <button
                          onClick={() => {
                            setAssigningCourse(c);
                            setQuickTeacherId(c.assigned_faculty_id || '');
                          }}
                          className="text-[10px] text-blue-600 hover:underline"
                        >
                          Change
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setAssigningCourse(c);
                          setQuickTeacherId(facultyList[0]?.id || '');
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-800 text-[11px] font-bold border border-amber-200 hover:bg-amber-100 transition-colors"
                      >
                        <UserX className="w-3 h-3 text-amber-600" />
                        <span>Assign Teacher</span>
                      </button>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleOpenEdit(c)}
                        title="Edit subject"
                        className="p-1.5 text-gray-500 hover:text-[#1e3a8a] hover:bg-gray-100 rounded-md transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(c.id, c.name)}
                        title="Delete subject"
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Subject Modal */}
      {(showAddModal || editingCourse) && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-200">
            <h3 className="text-base font-bold text-gray-900 mb-1">
              {editingCourse ? 'Edit Subject Curriculum' : 'Add New Subject'}
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              Enter subject code, academic title, and assign the lead course instructor.
            </p>

            <form onSubmit={handleSaveCourse} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Code</label>
                  <input
                    type="text"
                    required
                    placeholder="21CS51"
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 font-mono focus:outline-hidden focus:border-[#1e3a8a]"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Credits</label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={credits}
                    onChange={(e) => setCredits(Number(e.target.value))}
                    className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Subject Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Distributed Database Systems"
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Program Track</label>
                <select
                  value={deptId}
                  onChange={(e) => setDeptId(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>{d.code} - {d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Assign Teacher (Faculty)</label>
                <select
                  value={assignedFacultyId}
                  onChange={(e) => setAssignedFacultyId(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300"
                >
                  <option value="">-- No Teacher Assigned Yet --</option>
                  {facultyList.map((f) => (
                    <option key={f.id} value={f.id}>{f.full_name} ({f.usn_faculty_id})</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingCourse(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-xs"
                >
                  {editingCourse ? 'Save Changes' : 'Create Subject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Teacher Assignment Modal */}
      {assigningCourse && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-gray-200">
            <h3 className="text-base font-bold text-gray-900 mb-1">
              Assign Teacher to Subject
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              Subject: <strong>{assigningCourse.code} - {assigningCourse.name}</strong>
            </p>

            <form onSubmit={handleQuickAssignTeacher} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Select Lead Teacher
                </label>
                <select
                  value={quickTeacherId}
                  onChange={(e) => setQuickTeacherId(e.target.value)}
                  className="w-full text-xs px-3 py-2 border rounded-lg border-gray-300 focus:outline-hidden focus:border-[#1e3a8a]"
                  required
                >
                  <option value="">-- Choose Instructor --</option>
                  {facultyList.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.full_name} ({f.usn_faculty_id})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAssigningCourse(null)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#1e3a8a] hover:bg-blue-900 rounded-lg shadow-xs"
                >
                  Confirm Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
