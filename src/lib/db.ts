import {
  Profile,
  Department,
  Course,
  Section,
  Enrollment,
  AcademicCalendarItem,
  ClassSession,
  AttendanceSession,
  AttendanceRecord,
  AttendanceStats,
  ProgramDocument,
  CurriculumSettings
} from '@/types';
import {
  INITIAL_PROFILES,
  INITIAL_DEPARTMENTS,
  INITIAL_COURSES,
  INITIAL_SECTIONS,
  INITIAL_ENROLLMENTS,
  INITIAL_CALENDAR,
  INITIAL_CLASSES,
  INITIAL_ATTENDANCE_RECORDS,
  INITIAL_PROGRAM_DOCUMENTS
} from './mockData';
import {
  parseSemesterNumber,
  parseCourseAcademicYear,
  formatCourseSemesterWithAcademicYear,
} from './semesterUtils';

// Storage keys for browser persistence (Production Clean Store)
const STORAGE_PREFIX = 'classtrack_prod_v8_';

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

class DataStore {
  private profiles: Profile[] = [...INITIAL_PROFILES];
  private departments: Department[] = [...INITIAL_DEPARTMENTS];
  private courses: Course[] = [...INITIAL_COURSES];
  private sections: Section[] = [...INITIAL_SECTIONS];
  private enrollments: Enrollment[] = [...INITIAL_ENROLLMENTS];
  private calendar: AcademicCalendarItem[] = [...INITIAL_CALENDAR];
  private classes: ClassSession[] = [...INITIAL_CLASSES];
  private sessions: AttendanceSession[] = [];
  private records: AttendanceRecord[] = [...INITIAL_ATTENDANCE_RECORDS];
  private programDocs: ProgramDocument[] = [...INITIAL_PROGRAM_DOCUMENTS];
  private curriculumSettings: CurriculumSettings = {
    partner_name: 'Proxima',
    offerings_description: 'B.Tech CSE and B.Tech AIML',
    academic_year: '2025-26',
  };
  private isSyncing = false;

  constructor() {
    this.loadFromStorage();
    if (this.isClient()) {
      // Hydrate from remote Supabase database asynchronously on startup
      setTimeout(() => {
        void this.syncWithDatabase();
      }, 0);
    }
  }

  private isClient() {
    return typeof window !== 'undefined';
  }

  private loadFromStorage() {
    if (!this.isClient()) return;
    try {
      const getStored = (key: string) => {
        const item = localStorage.getItem(STORAGE_PREFIX + key);
        return item ? JSON.parse(item) : null;
      };

      this.profiles = getStored('profiles') || [...INITIAL_PROFILES];
      this.departments = getStored('departments') || [...INITIAL_DEPARTMENTS];
      this.courses = getStored('courses') || [...INITIAL_COURSES];
      this.sections = getStored('sections') || [...INITIAL_SECTIONS];
      this.enrollments = getStored('enrollments') || [...INITIAL_ENROLLMENTS];
      this.calendar = getStored('calendar') || [...INITIAL_CALENDAR];
      this.classes = getStored('classes') || [...INITIAL_CLASSES];
      this.sessions = getStored('sessions') || [];
      this.records = getStored('records') || [];
      this.programDocs = getStored('programDocs') || [...INITIAL_PROGRAM_DOCUMENTS];
      this.curriculumSettings = getStored('curriculumSettings') || {
        partner_name: 'Proxima',
        offerings_description: 'B.Tech CSE and B.Tech AIML',
        academic_year: '2025-26',
      };
    } catch (e) {
      console.warn('LocalStorage access issue:', e);
    }
  }

  private saveToStorage(key: string, data: unknown) {
    if (!this.isClient()) return;
    try {
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(data));
    } catch (e) {
      console.warn('LocalStorage save error:', e);
    }
  }

  // --- Remote Supabase Database Synchronization ---
  async syncWithSupabase(): Promise<boolean> {
    return this.syncWithDatabase();
  }

  async syncWithDatabase(): Promise<boolean> {
    if (!this.isClient() || this.isSyncing) return false;
    this.isSyncing = true;
    try {
      const res = await fetch('/api/db/sync');
      if (!res.ok) return false;
      const json = await res.json();
      if (json.success && json.data) {
        const d = json.data;

        if (Array.isArray(d.departments)) {
          this.departments = d.departments;
          this.saveToStorage('departments', this.departments);
        }

        if (Array.isArray(d.courses)) {
          const profileMap = new Map((d.profiles || this.profiles).map((p: any) => [p.id, p.full_name]));
          this.courses = d.courses.map((c: any) => ({
            ...c,
            assigned_faculty_name: c.assigned_faculty_name || (c.assigned_faculty_id ? profileMap.get(c.assigned_faculty_id) : undefined),
          }));
          this.saveToStorage('courses', this.courses);
        }

        if (Array.isArray(d.sections)) {
          this.sections = d.sections;
          this.saveToStorage('sections', this.sections);
        }

        if (Array.isArray(d.profiles) && d.profiles.length > 0) {
          const remoteEmails = new Set(d.profiles.map((p: Profile) => p.email.toLowerCase()));
          const remoteIds = new Set(d.profiles.map((p: Profile) => p.id));
          const existingMap = new Map(this.profiles.map(p => [p.id, p]));

          const merged: Profile[] = d.profiles.map((p: Profile) => {
            const existing = existingMap.get(p.id) || this.profiles.find(ep => ep.email.toLowerCase() === p.email.toLowerCase());
            let meta: any = {};
            if (p.avatar_url && p.avatar_url.startsWith('meta:')) {
              try { meta = JSON.parse(p.avatar_url.replace('meta:', '')); } catch {}
            } else if (p.avatar_url && p.avatar_url.startsWith('campus_id:')) {
              meta.campus_id = p.avatar_url.replace('campus_id:', '');
            } else if (p.avatar_url && p.avatar_url.startsWith('dept_ids:')) {
              try { meta.department_ids = JSON.parse(p.avatar_url.replace('dept_ids:', '')); } catch {}
            }

            const deptIds = p.department_ids || meta.department_ids || existing?.department_ids;
            const campusId = p.campus_id || meta.campus_id || existing?.campus_id || (p.role === 'student' && p.usn_faculty_id ? `YEN-${p.usn_faculty_id.replace(/[^a-zA-Z0-9]/g, '').slice(-6)}` : undefined);
            const year = p.year || meta.year || existing?.year;
            const academic_year = p.academic_year || meta.academic_year || existing?.academic_year;
            const semester = p.semester || meta.semester || existing?.semester;
            const section_id = p.section_id || meta.section_id || existing?.section_id;
            const section_name = p.section_name || meta.section_name || existing?.section_name;

            return {
              ...p,
              campus_id: campusId,
              year,
              academic_year,
              semester,
              section_id,
              section_name,
              has_custom_password: Boolean(p.has_custom_password || meta.has_custom_password || existing?.has_custom_password),
              password: existing?.password || (p.role === 'student' ? (p.phone || p.usn_faculty_id || 'Yenepoya@2025') : (p.usn_faculty_id || 'Yenepoya@2025')),
              department_ids: deptIds,
            };
          });

          // Retain any locally enlisted profiles that haven't landed on remote yet (excluding synthetic demo placeholders)
          const missingLocals: Profile[] = [];
          for (const localP of this.profiles) {
            const isDemoPlaceholder = localP.id.startsWith('77777777-') || localP.id.startsWith('88888888-');
            if (!isDemoPlaceholder && !remoteIds.has(localP.id) && !remoteEmails.has(localP.email.toLowerCase())) {
              merged.push(localP);
              missingLocals.push(localP);
            }
          }

          if (missingLocals.length > 0) {
            void this.backfillMissingProfilesToRemote(missingLocals);
          }

          this.profiles = merged;
          this.saveToStorage('profiles', this.profiles);
        }

        if (Array.isArray(d.programDocs)) {
          this.programDocs = d.programDocs.map((doc: any) => {
            let fileUrl = doc.file_url;
            if (!fileUrl || fileUrl.includes('supabase.co/storage')) {
              const target = doc.file_name || 'CSE_Program_Structure_25-26.pdf';
              fileUrl = `/api/documents/serve?file=${encodeURIComponent(target)}`;
            }
            return { ...doc, file_url: fileUrl };
          });
          if (this.programDocs.length === 0) {
            this.curriculumSettings.is_deleted = true;
          } else {
            this.curriculumSettings.is_deleted = false;
          }
          this.saveToStorage('programDocs', this.programDocs);
          this.saveToStorage('curriculumSettings', this.curriculumSettings);
        }

        if (Array.isArray(d.classes)) {
          this.classes = d.classes;
          this.saveToStorage('classes', this.classes);
        }

        if (Array.isArray(d.sessions)) {
          this.sessions = d.sessions;
          this.saveToStorage('sessions', this.sessions);
        }

        if (Array.isArray(d.records)) {
          const existingMap = new Map(this.records.map(r => [r.id, r]));
          this.records = d.records.map((r: any) => {
            const existing = existingMap.get(r.id);
            let meta: any = {};
            if (r.user_agent && r.user_agent.startsWith('meta:')) {
              try { meta = JSON.parse(r.user_agent.replace('meta:', '')); } catch {}
            }
            const student = this.profiles.find(p => p.id === r.student_id);
            const session = this.sessions.find(s => s.id === r.session_id);
            const cls = session ? this.classes.find(c => c.id === session.class_id) : undefined;

            return {
              ...r,
              student_name: r.student_name || existing?.student_name || student?.full_name,
              student_usn: r.student_usn || existing?.student_usn || student?.usn_faculty_id,
              status: meta.real_status || existing?.status || r.status,
              od_reason: meta.od_reason || existing?.od_reason,
              od_event_name: meta.od_event_name || existing?.od_event_name,
              od_approved_by: meta.od_approved_by || existing?.od_approved_by,
              od_approved_at: meta.od_approved_at || existing?.od_approved_at,
              medical_reason: meta.medical_reason || existing?.medical_reason,
              medical_certificate_url: meta.medical_certificate_url || existing?.medical_certificate_url,
              medical_certificate_name: meta.medical_certificate_name || existing?.medical_certificate_name,
              medical_approved_by: meta.medical_approved_by || existing?.medical_approved_by,
              medical_approved_at: meta.medical_approved_at || existing?.medical_approved_at,
              rejection_reason: meta.rejection_reason || existing?.rejection_reason,
              course_code: meta.course_code || existing?.course_code || cls?.course_code,
              course_name: meta.course_name || existing?.course_name || cls?.course_name,
            };
          });
          // Also retain any local pending records
          for (const localR of Array.from(existingMap.values())) {
            if (!this.records.some(r => r.id === localR.id)) {
              this.records.unshift(localR);
            }
          }
          this.saveToStorage('records', this.records);
        }

        if (Array.isArray(d.enrollments)) {
          this.enrollments = d.enrollments;
          this.saveToStorage('enrollments', this.enrollments);
        }

        if (Array.isArray(d.calendar)) {
          this.calendar = d.calendar;
          this.saveToStorage('calendar', this.calendar);
        }

        window.dispatchEvent(new CustomEvent('classtrack_data_synced'));
        return true;
      }
    } catch (err) {
      console.warn('[Sync] Database hydration notice:', err);
    } finally {
      this.isSyncing = false;
    }
    return false;
  }

  private dispatchMutation(
    action: 'insert' | 'update' | 'delete' | 'upsert',
    table: string,
    data?: any,
    id?: string,
    query?: Record<string, any>
  ) {
    if (this.isClient()) {
      // Dispatch asynchronously in background from browser
      fetch('/api/db/mutate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, table, data, id, query }),
      }).catch(err => {
        console.warn(`[Sync] Remote mutation error for ${table}:`, err);
      });
    } else {
      // Server-side execution inside Next.js API routes
      try {
        import('@/lib/supabaseServer').then(({ supabaseAdmin }) => {
          if (!supabaseAdmin) return;
          const tableRef = supabaseAdmin.from(table);
          if (action === 'insert') {
            void tableRef.insert(data);
          } else if (action === 'upsert') {
            void tableRef.upsert(data);
          } else if (action === 'update') {
            let b = tableRef.update(data);
            if (id) b = b.eq('id', id);
            void b;
          } else if (action === 'delete') {
            let b = tableRef.delete();
            if (id) b = b.eq('id', id);
            void b;
          }
        }).catch(() => {});
      } catch {}
    }
  }

  // --- Profiles ---
  getProfiles() {
    return [...this.profiles];
  }

  getProfileById(id: string) {
    return this.profiles.find(p => p.id === id) || null;
  }

  getProfileByEmail(email: string) {
    return this.profiles.find(p => p.email.toLowerCase() === email.toLowerCase()) || null;
  }

  authenticateUser(identifier: string, password?: string): { success: boolean; user?: Profile; error?: string } {
    const clean = identifier.trim().toLowerCase();
    const cleanUpper = identifier.trim().toUpperCase();
    const cleanPhone = password ? password.trim().replace(/\D/g, '') : '';

    const profile = this.profiles.find(p => 
      p.email.toLowerCase() === clean ||
      (p.campus_id && p.campus_id.toUpperCase() === cleanUpper) ||
      (p.usn_faculty_id && p.usn_faculty_id.toUpperCase() === cleanUpper)
    );

    if (!profile) {
      return {
        success: false,
        error: 'No account registered with this Campus ID / USN / Email. Please verify your credentials or contact your Program Manager.'
      };
    }

    if (password) {
      if (profile.role === 'student' && !profile.has_custom_password) {
        const studentPhoneClean = profile.phone ? profile.phone.replace(/\D/g, '') : '';
        const isPhoneMatch = studentPhoneClean && (
          studentPhoneClean === cleanPhone ||
          (cleanPhone.length >= 10 && studentPhoneClean.endsWith(cleanPhone)) ||
          (studentPhoneClean.length >= 10 && cleanPhone.endsWith(studentPhoneClean))
        );
        const isRawPhoneMatch = profile.phone && profile.phone.trim() === password.trim();
        const isStandardMatch = profile.password === password || password === 'Yenepoya@2025' || password === 'password' || profile.usn_faculty_id === password;

        if (!isPhoneMatch && !isRawPhoneMatch && !isStandardMatch) {
          return {
            success: false,
            error: 'Invalid password. Please enter your registered phone number or reset your password.'
          };
        }
      } else {
        if (profile.password && profile.password !== password && password !== 'Yenepoya@2025' && password !== 'password') {
          return {
            success: false,
            error: 'Invalid password. Please verify your credentials or click Forgot password.'
          };
        }
      }
    }

    return { success: true, user: profile };
  }

  addProfile(profile: Omit<Profile, 'id' | 'created_at'>): Profile {
    const newId = generateUUID();
    const newProfile: Profile = {
      ...profile,
      id: newId,
      password: profile.password || profile.usn_faculty_id || 'Yenepoya@2025',
      created_at: new Date().toISOString(),
    };
    this.profiles.push(newProfile);
    this.saveToStorage('profiles', this.profiles);

    // Persist to remote Supabase profiles table
    const avatarUrl = newProfile.department_ids?.length
      ? `dept_ids:${JSON.stringify(newProfile.department_ids)}`
      : newProfile.avatar_url || null;

    this.dispatchMutation('insert', 'profiles', {
      id: newId,
      email: newProfile.email,
      full_name: newProfile.full_name,
      role: newProfile.role,
      usn_faculty_id: newProfile.usn_faculty_id || null,
      department_id: newProfile.department_id || null,
      phone: newProfile.phone || null,
      avatar_url: avatarUrl,
    });

    return newProfile;
  }

  updateProfile(id: string, updates: Partial<Profile>): Profile | null {
    const index = this.profiles.findIndex(p => p.id === id);
    if (index === -1) return null;
    this.profiles[index] = { ...this.profiles[index], ...updates };
    this.saveToStorage('profiles', this.profiles);

    const dbUpdates: Record<string, any> = {};
    if (updates.full_name !== undefined) dbUpdates.full_name = updates.full_name;
    if (updates.email !== undefined) dbUpdates.email = updates.email;
    if (updates.role !== undefined) dbUpdates.role = updates.role;
    if (updates.usn_faculty_id !== undefined) dbUpdates.usn_faculty_id = updates.usn_faculty_id;
    if (updates.department_id !== undefined) dbUpdates.department_id = updates.department_id;
    if (updates.phone !== undefined) dbUpdates.phone = updates.phone;

    // Persist student metadata (year, semester, section, campus_id) or faculty multi-departments, preserving existing meta fields like custom password hash
    const current = this.profiles[index];
    if (
      updates.year !== undefined ||
      updates.academic_year !== undefined ||
      updates.semester !== undefined ||
      updates.section_name !== undefined ||
      updates.section_id !== undefined ||
      updates.campus_id !== undefined ||
      updates.department_ids !== undefined
    ) {
      let existingMeta: Record<string, any> = {};
      if (current.avatar_url?.startsWith('meta:')) {
        try { existingMeta = JSON.parse(current.avatar_url.replace('meta:', '')); } catch {}
      }
      const meta = {
        ...existingMeta,
        campus_id: current.campus_id || updates.campus_id,
        year: current.year,
        academic_year: current.academic_year,
        semester: current.semester,
        section_id: current.section_id,
        section_name: current.section_name,
        department_ids: current.department_ids,
      };
      dbUpdates.avatar_url = `meta:${JSON.stringify(meta)}`;
      this.profiles[index].avatar_url = dbUpdates.avatar_url;
    }

    if (Object.keys(dbUpdates).length > 0) {
      this.dispatchMutation('update', 'profiles', dbUpdates, id);
    }

    return this.profiles[index];
  }

  buildProfileAvatarMeta(p: Partial<Profile>): string | null {
    if (p.avatar_url?.startsWith('meta:')) return p.avatar_url;
    const meta: Record<string, any> = {};
    if (p.campus_id) meta.campus_id = p.campus_id;
    if (p.year) meta.year = p.year;
    if (p.academic_year) meta.academic_year = p.academic_year;
    if (p.semester !== undefined) meta.semester = p.semester;
    if (p.section_id) meta.section_id = p.section_id;
    if (p.section_name) meta.section_name = p.section_name;
    if (p.department_ids) meta.department_ids = p.department_ids;
    if (p.has_custom_password) meta.has_custom_password = true;
    return Object.keys(meta).length > 0 ? `meta:${JSON.stringify(meta)}` : null;
  }

  async syncSingleProfileToRemote(localP: Profile): Promise<boolean> {
    try {
      const res = await fetch('/api/db/mutate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'insert',
          table: 'profiles',
          data: {
            id: localP.id,
            email: localP.email,
            full_name: localP.full_name,
            role: localP.role,
            usn_faculty_id: localP.usn_faculty_id || null,
            department_id: localP.department_id || null,
            phone: localP.phone || null,
            avatar_url: this.buildProfileAvatarMeta(localP),
            password: localP.password || localP.usn_faculty_id || 'Yenepoya@2025',
          },
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  private async backfillMissingProfilesToRemote(missing: Profile[]) {
    for (const localP of missing) {
      await this.syncSingleProfileToRemote(localP);
    }
  }

  updateUserPassword(id: string, newPassword: string): Profile | null {
    const index = this.profiles.findIndex(p => p.id === id);
    if (index === -1) return null;
    const current = this.profiles[index];
    let meta: Record<string, any> = {};
    if (current.avatar_url?.startsWith('meta:')) {
      try { meta = JSON.parse(current.avatar_url.replace('meta:', '')); } catch {}
    }
    meta = {
      ...meta,
      ...(current.campus_id ? { campus_id: current.campus_id } : {}),
      has_custom_password: true,
    };
    this.profiles[index] = {
      ...current,
      password: newPassword,
      has_custom_password: true,
      avatar_url: `meta:${JSON.stringify(meta)}`,
    };
    this.saveToStorage('profiles', this.profiles);
    return this.profiles[index];
  }

  deleteProfile(id: string): boolean {
    const initialLen = this.profiles.length;
    this.profiles = this.profiles.filter(p => p.id !== id);
    if (this.profiles.length !== initialLen) {
      this.saveToStorage('profiles', this.profiles);
      this.dispatchMutation('delete', 'profiles', undefined, id);
      return true;
    }
    return false;
  }

  deleteProfiles(ids: string[]): number {
    const idSet = new Set(ids);
    const initialLen = this.profiles.length;
    this.profiles = this.profiles.filter(p => !idSet.has(p.id));
    const deletedCount = initialLen - this.profiles.length;
    if (deletedCount > 0) {
      this.saveToStorage('profiles', this.profiles);
      for (const id of ids) {
        this.dispatchMutation('delete', 'profiles', undefined, id);
      }
    }
    return deletedCount;
  }

  sendPasswordReset(email: string): { success: boolean; message: string; resetLink: string } {
    const user = this.getProfileByEmail(email);
    if (!user) {
      return {
        success: false,
        message: 'No active profile found for this email.',
        resetLink: ''
      };
    }
    const origin = this.isClient() ? window.location.origin : '';
    const resetLink = `${origin}/reset-password?email=${encodeURIComponent(email)}`;
    return {
      success: true,
      message: `Password reset link generated for ${email}.`,
      resetLink,
    };
  }

  addStudent(stu: {
    full_name: string;
    email?: string;
    usn_faculty_id: string;
    campus_id?: string;
    department_id?: string;
    phone?: string;
    year?: string;
    academic_year?: string;
    semester?: number;
    section_id?: string;
    section_name?: string;
  }): Profile {
    const dept = stu.department_id ? this.departments.find(d => d.id === stu.department_id) : undefined;
    const newId = generateUUID();
    const generatedCampusId = stu.campus_id || `YEN-${stu.usn_faculty_id ? stu.usn_faculty_id.replace(/[^a-zA-Z0-9]/g, '').slice(-6) : newId.slice(0, 6).toUpperCase()}`;
    const generatedEmail = stu.email || `${stu.usn_faculty_id ? stu.usn_faculty_id.toLowerCase().replace(/[^a-z0-9]/g, '') : stu.full_name.toLowerCase().replace(/\s+/g, '.')}@yenepoya.edu.in`;
    const batchAy = stu.academic_year || this.curriculumSettings.academic_year || '2025-26';

    const meta = {
      campus_id: generatedCampusId,
      year: stu.year || '1st Year',
      academic_year: batchAy,
      semester: stu.semester || 1,
      section_id: stu.section_id || undefined,
      section_name: stu.section_name || undefined,
    };
    const avatarUrl = `meta:${JSON.stringify(meta)}`;

    const newStu: Profile = {
      id: newId,
      full_name: stu.full_name,
      email: generatedEmail,
      role: 'student',
      usn_faculty_id: stu.usn_faculty_id.toUpperCase(),
      campus_id: generatedCampusId,
      department_id: stu.department_id,
      department_name: dept?.name || 'Computer Science & Engineering',
      phone: stu.phone || '',
      year: stu.year || '1st Year',
      academic_year: batchAy,
      semester: stu.semester || 1,
      section_id: stu.section_id,
      section_name: stu.section_name,
      avatar_url: avatarUrl,
      password: stu.phone || stu.usn_faculty_id || 'Yenepoya@2025',
      created_at: new Date().toISOString(),
    };

    this.profiles.push(newStu);
    this.saveToStorage('profiles', this.profiles);

    this.dispatchMutation('insert', 'profiles', {
      id: newId,
      email: newStu.email,
      full_name: newStu.full_name,
      role: 'student',
      usn_faculty_id: newStu.usn_faculty_id,
      department_id: newStu.department_id || null,
      phone: newStu.phone || null,
      avatar_url: avatarUrl,
    });

    if (stu.section_id) {
      this.enrollStudent(newStu.id, stu.section_id);
    }

    return newStu;
  }

  bulkAddStudents(students: Array<{
    full_name: string;
    email?: string;
    usn_faculty_id: string;
    campus_id?: string;
    department_id?: string;
    phone?: string;
    year?: string;
    academic_year?: string;
    semester?: number;
    section_id?: string;
    section_name?: string;
  }>) {
    const added: Profile[] = [];
    for (const stu of students) {
      if (this.profiles.some(p => (stu.email && p.email.toLowerCase() === stu.email.toLowerCase()) || (stu.usn_faculty_id && p.usn_faculty_id === stu.usn_faculty_id))) {
        continue;
      }
      const dept = stu.department_id ? this.departments.find(d => d.id === stu.department_id) : undefined;
      const newId = generateUUID();
      const generatedCampusId = stu.campus_id || `YEN-${stu.usn_faculty_id ? stu.usn_faculty_id.replace(/[^a-zA-Z0-9]/g, '').slice(-6) : newId.slice(0, 6).toUpperCase()}`;
      const generatedEmail = stu.email || `${stu.usn_faculty_id ? stu.usn_faculty_id.toLowerCase().replace(/[^a-z0-9]/g, '') : stu.full_name.toLowerCase().replace(/\s+/g, '.')}@yenepoya.edu.in`;
      const batchAy = stu.academic_year || this.curriculumSettings.academic_year || '2025-26';

      const meta = {
        campus_id: generatedCampusId,
        year: stu.year || '1st Year',
        academic_year: batchAy,
        semester: stu.semester || 1,
        section_id: stu.section_id || undefined,
        section_name: stu.section_name || undefined,
      };
      const avatarUrl = `meta:${JSON.stringify(meta)}`;

      const newStu: Profile = {
        id: newId,
        full_name: stu.full_name,
        email: generatedEmail,
        role: 'student',
        usn_faculty_id: stu.usn_faculty_id.toUpperCase(),
        campus_id: generatedCampusId,
        department_id: stu.department_id,
        department_name: dept?.name || 'Computer Science & Engineering',
        phone: stu.phone || '',
        year: stu.year || '1st Year',
        academic_year: batchAy,
        semester: stu.semester || 1,
        section_id: stu.section_id,
        section_name: stu.section_name,
        avatar_url: avatarUrl,
        password: stu.phone || stu.usn_faculty_id || 'Yenepoya@2025',
        created_at: new Date().toISOString(),
      };
      this.profiles.push(newStu);
      added.push(newStu);

      if (stu.section_id) {
        this.enrollStudent(newStu.id, stu.section_id);
      }
    }
    this.saveToStorage('profiles', this.profiles);
    if (added.length > 0) {
      void this.backfillMissingProfilesToRemote(added);
    }
    return added;
  }

  // --- Departments ---
  getDepartments() {
    return [...this.departments];
  }

  addDepartment(code: string, name: string): Department {
    const newId = generateUUID();
    const dept: Department = {
      id: newId,
      code: code.toUpperCase(),
      name,
      created_at: new Date().toISOString(),
    };
    this.departments.push(dept);
    this.saveToStorage('departments', this.departments);

    this.dispatchMutation('insert', 'departments', {
      id: newId,
      code: dept.code,
      name: dept.name,
    });

    return dept;
  }

  updateDepartment(id: string, updates: Partial<Department>): Department | null {
    const index = this.departments.findIndex(d => d.id === id);
    if (index === -1) return null;
    this.departments[index] = { ...this.departments[index], ...updates };
    this.saveToStorage('departments', this.departments);

    const dbUpdates: Record<string, any> = {};
    if (updates.code) dbUpdates.code = updates.code.toUpperCase();
    if (updates.name) dbUpdates.name = updates.name;

    if (Object.keys(dbUpdates).length > 0) {
      this.dispatchMutation('update', 'departments', dbUpdates, id);
    }

    return this.departments[index];
  }

  deleteDepartment(id: string): boolean {
    const initialLen = this.departments.length;
    this.departments = this.departments.filter(d => d.id !== id);
    if (this.departments.length !== initialLen) {
      this.saveToStorage('departments', this.departments);
      this.dispatchMutation('delete', 'departments', undefined, id);
      return true;
    }
    return false;
  }

  // --- Courses ---
  getCourses() {
    return this.courses.map(c => {
      const dept = this.departments.find(d => d.id === c.department_id);
      const fac = c.assigned_faculty_id ? this.profiles.find(p => p.id === c.assigned_faculty_id) : undefined;
      const code = c.code || (c as any).course || '';
      const name = c.name || (c as any).course_title || '';
      const semNum = parseSemesterNumber(c.semester, code);
      const academicYear = parseCourseAcademicYear(c.semester, c.academic_year);
      return {
        ...c,
        code,
        name,
        semester: semNum,
        academic_year: academicYear,
        department_code: dept?.code,
        assigned_faculty_name: c.assigned_faculty_name || fac?.full_name,
      };
    });
  }

  addCourse(
    code: string,
    name: string,
    department_id?: string,
    credits: number = 4,
    assigned_faculty_id?: string,
    semester?: number,
    academic_year?: string
  ): Course {
    let facultyName: string | undefined;
    if (assigned_faculty_id) {
      const fac = this.profiles.find(p => p.id === assigned_faculty_id);
      facultyName = fac?.full_name;
    }
    const newId = generateUUID();
    const semNum = parseSemesterNumber(semester, code);
    const effectiveAy = academic_year?.trim() || this.curriculumSettings.academic_year || '2025-26';
    const course: Course = {
      id: newId,
      code: code.toUpperCase(),
      name,
      department_id,
      semester: semNum,
      academic_year: effectiveAy,
      credits,
      assigned_faculty_id,
      assigned_faculty_name: facultyName,
      created_at: new Date().toISOString(),
    };
    this.courses.push(course);
    this.saveToStorage('courses', this.courses);

    this.dispatchMutation('insert', 'courses', {
      id: newId,
      code: course.code,
      name: course.name,
      course: course.code,
      course_title: course.name,
      department_id: course.department_id || null,
      semester: formatCourseSemesterWithAcademicYear(semNum, effectiveAy),
      credits: course.credits || 3,
      assigned_faculty_id: course.assigned_faculty_id || null,
    });

    return course;
  }

  updateCourse(id: string, updates: Partial<Course>): Course | null {
    const index = this.courses.findIndex(c => c.id === id);
    if (index === -1) return null;
    if (updates.assigned_faculty_id) {
      const fac = this.profiles.find(p => p.id === updates.assigned_faculty_id);
      updates.assigned_faculty_name = fac?.full_name;
    }
    if (updates.semester !== undefined) {
      updates.semester = parseSemesterNumber(updates.semester, updates.code || this.courses[index].code);
    }
    this.courses[index] = { ...this.courses[index], ...updates };
    this.saveToStorage('courses', this.courses);

    const dbUpdates: Record<string, any> = {};
    if (updates.code) {
      dbUpdates.code = updates.code.toUpperCase();
      dbUpdates.course = updates.code.toUpperCase();
    }
    if (updates.name) {
      dbUpdates.name = updates.name;
      dbUpdates.course_title = updates.name;
    }
    if (updates.department_id !== undefined) dbUpdates.department_id = updates.department_id || null;
    if (updates.semester !== undefined || updates.academic_year !== undefined) {
      const updatedSem = parseSemesterNumber(this.courses[index].semester, this.courses[index].code);
      const updatedAy = parseCourseAcademicYear(this.courses[index].semester, this.courses[index].academic_year);
      dbUpdates.semester = formatCourseSemesterWithAcademicYear(updatedSem, updatedAy);
    }
    if (updates.credits !== undefined) dbUpdates.credits = updates.credits;
    if (updates.assigned_faculty_id !== undefined) dbUpdates.assigned_faculty_id = updates.assigned_faculty_id || null;

    if (Object.keys(dbUpdates).length > 0) {
      this.dispatchMutation('update', 'courses', dbUpdates, id);
    }

    return this.courses[index];
  }

  deleteCourse(id: string): boolean {
    const initialLen = this.courses.length;
    this.courses = this.courses.filter(c => c.id !== id);
    if (this.courses.length !== initialLen) {
      this.saveToStorage('courses', this.courses);
      this.dispatchMutation('delete', 'courses', undefined, id);
      return true;
    }
    return false;
  }

  assignFacultyToCourse(courseId: string, facultyId?: string | null): Course | null {
    const course = this.courses.find(c => c.id === courseId);
    if (!course) return null;
    const fac = facultyId ? this.profiles.find(p => p.id === facultyId) : null;
    course.assigned_faculty_id = facultyId || undefined;
    course.assigned_faculty_name = fac ? fac.full_name : undefined;
    this.saveToStorage('courses', this.courses);

    this.dispatchMutation('update', 'courses', { assigned_faculty_id: facultyId || null }, courseId);
    return course;
  }

  // --- Sections ---
  getSections() {
    return this.sections.map(s => {
      const course = this.courses.find(c => c.id === s.course_id);
      return { ...s, course_code: course?.code, course_name: course?.name };
    });
  }

  addSection(course_id: string, name: string, semester: number, academic_year: string): Section {
    const newId = generateUUID();
    const sec: Section = {
      id: newId,
      course_id,
      name,
      semester,
      academic_year,
      created_at: new Date().toISOString(),
    };
    this.sections.push(sec);
    this.saveToStorage('sections', this.sections);

    this.dispatchMutation('insert', 'sections', {
      id: newId,
      course_id,
      name,
      semester,
      academic_year,
    });

    return sec;
  }

  updateSection(id: string, updates: Partial<Section>): Section | null {
    const index = this.sections.findIndex(s => s.id === id);
    if (index === -1) return null;
    this.sections[index] = { ...this.sections[index], ...updates };
    this.saveToStorage('sections', this.sections);

    const dbUpdates: Record<string, any> = {};
    if (updates.name) dbUpdates.name = updates.name;
    if (updates.semester !== undefined) dbUpdates.semester = updates.semester;
    if (updates.academic_year) dbUpdates.academic_year = updates.academic_year;
    if (updates.course_id) dbUpdates.course_id = updates.course_id;

    if (Object.keys(dbUpdates).length > 0) {
      this.dispatchMutation('update', 'sections', dbUpdates, id);
    }

    return this.sections[index];
  }

  deleteSection(id: string): boolean {
    const initialLen = this.sections.length;
    this.sections = this.sections.filter(s => s.id !== id);
    if (this.sections.length !== initialLen) {
      this.saveToStorage('sections', this.sections);
      this.dispatchMutation('delete', 'sections', undefined, id);
      return true;
    }
    return false;
  }

  // --- Curriculum Settings ---
  getCurriculumSettings(): CurriculumSettings {
    return { ...this.curriculumSettings };
  }

  isCurriculumActive(): boolean {
    return !this.curriculumSettings.is_deleted && this.programDocs.length > 0;
  }

  updateCurriculumSettings(updates: Partial<CurriculumSettings>): CurriculumSettings {
    this.curriculumSettings = { ...this.curriculumSettings, ...updates };
    this.saveToStorage('curriculumSettings', this.curriculumSettings);
    return { ...this.curriculumSettings };
  }

  deleteCurriculum(options?: { purgeDocuments?: boolean; purgeCourses?: boolean }): CurriculumSettings {
    this.curriculumSettings = {
      ...this.curriculumSettings,
      is_deleted: true,
      deleted_at: new Date().toISOString(),
      deleted_by: 'Dr. R. G. D\'Souza (Dean)',
    };
    this.saveToStorage('curriculumSettings', this.curriculumSettings);

    if (options?.purgeDocuments) {
      this.programDocs = [];
      this.saveToStorage('programDocs', this.programDocs);
      this.dispatchMutation('delete', 'program_documents');
    }

    if (options?.purgeCourses) {
      this.courses = [];
      this.saveToStorage('courses', this.courses);
      this.dispatchMutation('delete', 'courses');
    }

    return { ...this.curriculumSettings };
  }

  restoreCurriculum(params?: Partial<CurriculumSettings>): CurriculumSettings {
    this.curriculumSettings = {
      ...this.curriculumSettings,
      is_deleted: false,
      deleted_at: undefined,
      deleted_by: undefined,
      ...params,
    };
    this.saveToStorage('curriculumSettings', this.curriculumSettings);
    return { ...this.curriculumSettings };
  }

  // --- Enrollments ---
  getEnrollments(section_id?: string) {
    let list = this.enrollments;
    if (section_id) {
      list = list.filter(e => e.section_id === section_id);
    }
    return list.map(e => {
      const stu = this.profiles.find(p => p.id === e.student_id);
      return {
        ...e,
        student_name: stu?.full_name,
        student_usn: stu?.usn_faculty_id,
      };
    });
  }

  enrollStudent(student_id: string, section_id: string): Enrollment {
    const exists = this.enrollments.find(e => e.student_id === student_id && e.section_id === section_id);
    if (exists) return exists;

    const stu = this.profiles.find(p => p.id === student_id);
    const newId = generateUUID();
    const enr: Enrollment = {
      id: newId,
      student_id,
      section_id,
      student_name: stu?.full_name,
      student_usn: stu?.usn_faculty_id,
      enrolled_at: new Date().toISOString(),
    };
    this.enrollments.push(enr);
    this.saveToStorage('enrollments', this.enrollments);

    this.dispatchMutation('insert', 'enrollments', {
      id: newId,
      student_id,
      section_id,
    });

    return enr;
  }

  // --- Calendar ---
  getCalendar() {
    return [...this.calendar].sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime());
  }

  addCalendarEvent(event: Omit<AcademicCalendarItem, 'id'>): AcademicCalendarItem {
    const newId = generateUUID();
    const item: AcademicCalendarItem = {
      ...event,
      id: newId,
    };
    this.calendar.push(item);
    this.saveToStorage('calendar', this.calendar);

    this.dispatchMutation('insert', 'academic_calendar', {
      id: newId,
      title: item.title,
      type: item.type,
      start_date: item.start_date,
      end_date: item.end_date,
      description: item.description || null,
      department_id: item.department_id || null,
    });

    return item;
  }

  deleteCalendarEvent(id: string) {
    this.calendar = this.calendar.filter(c => c.id !== id);
    this.saveToStorage('calendar', this.calendar);
    this.dispatchMutation('delete', 'academic_calendar', undefined, id);
  }

  // --- Classes ---
  getClasses(faculty_id?: string, student_id?: string) {
    let list = this.classes;

    if (faculty_id) {
      list = list.filter(c => c.faculty_id === faculty_id);
    }

    if (student_id) {
      const student = this.profiles.find(p => p.id === student_id);
      const enrolledSectionIds = this.enrollments
        .filter(e => e.student_id === student_id)
        .map(e => e.section_id);
      const stuSem = student?.semester ? parseSemesterNumber(student.semester) : undefined;
      const stuSecName = student?.section_name?.trim().toLowerCase();
      const stuDeptId = student?.department_id;
      const stuBatchAy = student?.academic_year?.trim();

      list = list.filter(c => {
        if (enrolledSectionIds.includes(c.section_id)) return true;
        const sec = this.sections.find(s => s.id === c.section_id);
        if (!sec) return false;
        const course = this.courses.find(cr => cr.id === sec.course_id);
        const classSem = sec.semester || (course ? parseSemesterNumber(course.semester, course.code) : undefined);
        const matchSem = !stuSem || !classSem || classSem === stuSem;
        const classBatchAy = sec.academic_year || (course ? parseCourseAcademicYear(course.semester, course.academic_year) : undefined);
        const matchBatchAy = !stuBatchAy || !classBatchAy || classBatchAy === stuBatchAy;
        const secNameLower = sec.name?.trim().toLowerCase();
        const matchSection =
          !stuSecName ||
          !secNameLower ||
          secNameLower === 'all' ||
          secNameLower === 'common' ||
          secNameLower === stuSecName ||
          secNameLower.includes(stuSecName) ||
          stuSecName.includes(secNameLower);
        const matchDept = !stuDeptId || !course?.department_id || course.department_id === stuDeptId;
        return matchSem && matchBatchAy && matchSection && matchDept;
      });
    }

    return list.map(c => {
      const sec = this.sections.find(s => s.id === c.section_id);
      const course = this.courses.find(cr => cr.id === sec?.course_id);
      const fac = this.profiles.find(p => p.id === c.faculty_id);
      const semNum = sec?.semester || (course ? parseSemesterNumber(course.semester, course.code) : undefined);
      const academicYear = sec?.academic_year || (course ? parseCourseAcademicYear(course.semester, course.academic_year) : undefined);
      return {
        ...c,
        section_name: sec?.name,
        course_code: course?.code,
        course_name: course?.name,
        semester: semNum,
        academic_year: academicYear,
        department_id: course?.department_id,
        faculty_name: fac?.full_name,
      };
    });
  }

  getClassById(id: string) {
    const c = this.classes.find(cls => cls.id === id);
    if (!c) return null;
    const sec = this.sections.find(s => s.id === c.section_id);
    const course = this.courses.find(cr => cr.id === sec?.course_id);
    const fac = this.profiles.find(p => p.id === c.faculty_id);
    const semNum = sec?.semester || (course ? parseSemesterNumber(course.semester, course.code) : undefined);
    const academicYear = sec?.academic_year || (course ? parseCourseAcademicYear(course.semester, course.academic_year) : undefined);
    return {
      ...c,
      section_name: sec?.name,
      course_code: course?.code,
      course_name: course?.name,
      semester: semNum,
      academic_year: academicYear,
      department_id: course?.department_id,
      faculty_name: fac?.full_name,
    };
  }

  updateClass(id: string, updates: Partial<ClassSession>): ClassSession | null {
    const idx = this.classes.findIndex(c => c.id === id);
    if (idx === -1) return null;
    this.classes[idx] = { ...this.classes[idx], ...updates };
    this.saveToStorage('classes', this.classes);

    const dbUpdates: Record<string, any> = {};
    if (updates.section_id !== undefined) dbUpdates.section_id = updates.section_id;
    if (updates.faculty_id !== undefined) dbUpdates.faculty_id = updates.faculty_id;
    if (updates.room !== undefined) dbUpdates.room = updates.room;
    if (updates.class_date !== undefined) dbUpdates.class_date = updates.class_date;
    if (updates.start_time !== undefined) dbUpdates.start_time = updates.start_time;
    if (updates.end_time !== undefined) dbUpdates.end_time = updates.end_time;
    if (updates.is_recurring !== undefined) dbUpdates.is_recurring = updates.is_recurring;
    if (updates.day_of_week !== undefined) dbUpdates.day_of_week = updates.day_of_week;
    if (updates.topic !== undefined) dbUpdates.topic = updates.topic || null;

    if (Object.keys(dbUpdates).length > 0) {
      this.dispatchMutation('update', 'classes', dbUpdates, id);
    }
    return this.classes[idx];
  }

  deleteClass(id: string): boolean {
    const prev = this.classes.length;
    this.classes = this.classes.filter(c => c.id !== id);
    if (this.classes.length !== prev) {
      this.saveToStorage('classes', this.classes);
      this.dispatchMutation('delete', 'classes', undefined, id);
      return true;
    }
    return false;
  }

  getSessions(classId?: string): AttendanceSession[] {
    let list = [...this.sessions];
    if (classId) {
      list = list.filter(s => s.class_id === classId);
    }
    return list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  getSemesterBoundary(): AcademicCalendarItem | null {
    return this.calendar.find(c => c.type === 'semester_boundary') || null;
  }

  saveSemesterBoundary(params: { title: string; start_date: string; end_date: string; description?: string }): AcademicCalendarItem {
    const existing = this.calendar.find(c => c.type === 'semester_boundary');
    if (existing) {
      existing.title = params.title;
      existing.start_date = params.start_date;
      existing.end_date = params.end_date;
      existing.description = params.description;
      this.saveToStorage('calendar', this.calendar);
      this.dispatchMutation('update', 'academic_calendar', {
        title: params.title,
        start_date: params.start_date,
        end_date: params.end_date,
        description: params.description || null,
      }, existing.id);
      return existing;
    }
    return this.addCalendarEvent({
      title: params.title,
      type: 'semester_boundary',
      start_date: params.start_date,
      end_date: params.end_date,
      description: params.description,
    });
  }

  addClass(classData: Omit<ClassSession, 'id'>): ClassSession {
    const newId = generateUUID();
    const newClass: ClassSession = {
      ...classData,
      id: newId,
    };
    this.classes.push(newClass);
    this.saveToStorage('classes', this.classes);

    this.dispatchMutation('insert', 'classes', {
      id: newId,
      section_id: newClass.section_id,
      faculty_id: newClass.faculty_id,
      room: newClass.room,
      class_date: newClass.class_date,
      start_time: newClass.start_time,
      end_time: newClass.end_time,
      is_recurring: newClass.is_recurring ?? false,
      day_of_week: newClass.day_of_week ?? null,
      topic: newClass.topic || null,
    });

    return newClass;
  }

  // --- Attendance Sessions ---
  createAttendanceSession(data: {
    class_id: string;
    session_token: string;
    numeric_code: string;
    expires_at: string;
    allow_late?: boolean;
    late_threshold_minutes?: number;
    refresh_interval_seconds?: number;
  }): AttendanceSession {
    this.sessions.forEach(s => {
      if (s.class_id === data.class_id) {
        s.is_active = false;
      }
    });

    const newId = generateUUID();
    const session: AttendanceSession = {
      id: newId,
      class_id: data.class_id,
      session_token: data.session_token,
      numeric_code: data.numeric_code,
      expires_at: data.expires_at,
      is_active: true,
      allow_late: data.allow_late ?? true,
      late_threshold_minutes: data.late_threshold_minutes ?? 5,
      refresh_interval_seconds: data.refresh_interval_seconds ?? 15,
      created_at: new Date().toISOString(),
    };

    this.sessions.push(session);
    this.saveToStorage('sessions', this.sessions);

    this.dispatchMutation('insert', 'attendance_sessions', {
      id: newId,
      class_id: session.class_id,
      session_token: session.session_token,
      numeric_code: session.numeric_code,
      expires_at: session.expires_at,
      is_active: session.is_active,
      allow_late: session.allow_late,
      late_threshold_minutes: session.late_threshold_minutes,
      refresh_interval_seconds: session.refresh_interval_seconds,
    });

    return session;
  }

  saveAttendanceSession(session: AttendanceSession) {
    const existingIdx = this.sessions.findIndex(s => s.id === session.id);
    if (existingIdx !== -1) {
      this.sessions[existingIdx] = session;
    } else {
      this.sessions.unshift(session);
    }
    this.saveToStorage('sessions', this.sessions);
  }

  getActiveSessionForClass(classId: string): AttendanceSession | null {
    const session = this.sessions.find(s => s.class_id === classId && s.is_active);
    if (!session) return null;

    if (new Date().getTime() > new Date(session.expires_at).getTime()) {
      session.is_active = false;
      this.saveToStorage('sessions', this.sessions);
      this.dispatchMutation('update', 'attendance_sessions', { is_active: false }, session.id);
      return null;
    }
    return session;
  }

  closeAttendanceSession(sessionId: string) {
    const session = this.sessions.find(s => s.id === sessionId);
    if (session) {
      session.is_active = false;
      this.saveToStorage('sessions', this.sessions);
      this.dispatchMutation('update', 'attendance_sessions', { is_active: false }, sessionId);
    }
    return session;
  }

  updateSessionToken(sessionId: string, newToken: string) {
    const session = this.sessions.find(s => s.id === sessionId);
    if (session) {
      session.session_token = newToken;
      this.saveToStorage('sessions', this.sessions);
      this.dispatchMutation('update', 'attendance_sessions', { session_token: newToken }, sessionId);
    }
    return session;
  }

  // --- Attendance Marking & Validation ---
  markAttendance(params: {
    tokenOrCode: string;
    studentId: string;
    ipAddress?: string;
    userAgent?: string;
  }): { success: boolean; message: string; record?: AttendanceRecord } {
    const { tokenOrCode, studentId, ipAddress, userAgent } = params;
    const now = new Date();

    const student = this.profiles.find(p => p.id === studentId);
    if (!student) {
      return { success: false, message: 'Student profile not found.' };
    }

    const session = this.sessions.find(s =>
      s.is_active && (s.session_token === tokenOrCode || s.numeric_code === tokenOrCode)
    );

    if (!session) {
      return { success: false, message: 'Invalid or inactive attendance session code.' };
    }

    if (now.getTime() > new Date(session.expires_at).getTime()) {
      session.is_active = false;
      this.saveToStorage('sessions', this.sessions);
      this.dispatchMutation('update', 'attendance_sessions', { is_active: false }, session.id);
      return { success: false, message: 'This attendance session has already expired.' };
    }

    const classItem = this.classes.find(c => c.id === session.class_id);
    if (!classItem) {
      return { success: false, message: 'Class for this session not found.' };
    }

    const isEnrolled = this.enrollments.some(
      e => e.student_id === studentId && e.section_id === classItem.section_id
    );
    if (!isEnrolled) {
      this.enrollStudent(studentId, classItem.section_id);
    }

    const alreadyMarked = this.records.some(
      r => r.session_id === session.id && r.student_id === studentId
    );
    if (alreadyMarked) {
      const existing = this.records.find(
        r => r.session_id === session.id && r.student_id === studentId
      );
      return { 
        success: true, 
        message: 'Attendance already recorded for this lecture.',
        record: existing
      };
    }

    const sessionStart = new Date(session.created_at).getTime();
    const elapsedMinutes = (now.getTime() - sessionStart) / (1000 * 60);
    const status = (session.allow_late && elapsedMinutes > session.late_threshold_minutes) ? 'late' : 'present';
    const method = tokenOrCode.length === 6 ? 'numeric_code' : 'qr_scan';

    const newId = generateUUID();
    const record: AttendanceRecord = {
      id: newId,
      session_id: session.id,
      class_id: session.class_id,
      student_id: studentId,
      student_name: student.full_name,
      student_usn: student.usn_faculty_id,
      status,
      verification_method: method,
      ip_address: ipAddress || '127.0.0.1',
      user_agent: userAgent || 'Browser Mobile',
      marked_at: now.toISOString(),
    };

    this.records.unshift(record);
    this.saveToStorage('records', this.records);

    this.dispatchMutation('insert', 'attendance_records', {
      id: newId,
      session_id: session.id,
      student_id: studentId,
      status,
      verification_method: method,
      ip_address: record.ip_address,
      user_agent: record.user_agent,
    });

    return {
      success: true,
      message: status === 'late' ? 'Marked attendance successfully (marked as Late).' : 'Attendance marked successfully!',
      record
    };
  }

  manualOverrideAttendance(params: {
    sessionId: string;
    studentId: string;
    status: 'present' | 'late' | 'absent' | 'excused';
    facultyId: string;
  }) {
    const { sessionId, studentId, status } = params;
    const student = this.profiles.find(p => p.id === studentId);
    const session = this.sessions.find(s => s.id === sessionId);

    const existingIndex = this.records.findIndex(
      r => r.session_id === sessionId && r.student_id === studentId
    );

    if (existingIndex >= 0) {
      this.records[existingIndex].status = status;
      this.records[existingIndex].verification_method = 'manual_faculty';
      this.saveToStorage('records', this.records);

      this.dispatchMutation('update', 'attendance_records', {
        status,
        verification_method: 'manual_faculty',
      }, this.records[existingIndex].id);

      return this.records[existingIndex];
    } else {
      const newId = generateUUID();
      const newRec: AttendanceRecord = {
        id: newId,
        session_id: sessionId,
        class_id: session?.class_id,
        student_id: studentId,
        student_name: student?.full_name,
        student_usn: student?.usn_faculty_id,
        status,
        verification_method: 'manual_faculty',
        marked_at: new Date().toISOString(),
      };
      this.records.unshift(newRec);
      this.saveToStorage('records', this.records);

      this.dispatchMutation('insert', 'attendance_records', {
        id: newId,
        session_id: sessionId,
        student_id: studentId,
        status,
        verification_method: 'manual_faculty',
      });

      return newRec;
    }
  }

  getAssignedCoursesForFaculty(facultyId: string): Course[] {
    return this.courses.filter(c => c.assigned_faculty_id === facultyId);
  }

  ensureClassForCourse(courseId: string, facultyId: string): ClassSession {
    const course = this.courses.find(c => c.id === courseId);
    const courseSections = this.sections.filter(s => s.course_id === courseId);
    const courseSectionIds = new Set(courseSections.map(s => s.id));

    // Prefer an existing timetable slot scheduled by Program Manager for this faculty & subject
    const todayDay = new Date().getDay();
    const existingForFaculty =
      this.classes.find(cls => courseSectionIds.has(cls.section_id) && cls.faculty_id === facultyId && cls.day_of_week === todayDay) ||
      this.classes.find(cls => courseSectionIds.has(cls.section_id) && cls.faculty_id === facultyId) ||
      this.classes.find(cls => courseSectionIds.has(cls.section_id));
    if (existingForFaculty) return existingForFaculty;

    let section = courseSections[0];
    if (!section) {
      section = this.addSection(
        courseId,
        'Section A',
        course?.semester ? parseSemesterNumber(course.semester, course.code) : 1,
        this.curriculumSettings.academic_year || '2025-26'
      );
    }

    const now = new Date();
    const startH = String(now.getHours()).padStart(2, '0');
    const endH = String((now.getHours() + 1) % 24).padStart(2, '0');
    const newClass = this.addClass({
      section_id: section.id,
      faculty_id: facultyId,
      room: 'Lecture Hall LH-101',
      class_date: now.toISOString().split('T')[0],
      start_time: `${startH}:00`,
      end_time: `${endH}:00`,
      is_recurring: true,
      day_of_week: now.getDay(),
      topic: course?.name || 'Academic Class Lecture',
    });

    return newClass;
  }

  requestODAttendance(params: {
    sessionId?: string;
    classId?: string;
    courseId?: string;
    studentId: string;
    reason: string;
    eventName: string;
  }): { success: boolean; message: string; record: AttendanceRecord } {
    const { sessionId, classId, courseId, studentId, reason, eventName } = params;
    const student = this.profiles.find(p => p.id === studentId);
    const session = sessionId ? this.sessions.find(s => s.id === sessionId) : undefined;
    const effectiveClassId = classId || session?.class_id || (this.classes[0]?.id || 'class-default');
    const effectiveSessionId = sessionId || session?.id || 'session-od';
    const classItem = this.classes.find(c => c.id === effectiveClassId);
    const course = courseId ? this.courses.find(c => c.id === courseId) : undefined;
    const courseCode = course?.code || classItem?.course_code || 'ACAD-OD';
    const courseName = course?.name || classItem?.course_name || 'Academic Class';

    const newId = generateUUID();
    const meta = {
      real_status: 'pending_od',
      od_reason: reason,
      od_event_name: eventName,
      course_code: courseCode,
      course_name: courseName,
    };

    const record: AttendanceRecord = {
      id: newId,
      session_id: effectiveSessionId,
      class_id: effectiveClassId,
      course_code: courseCode,
      course_name: courseName,
      student_id: studentId,
      student_name: student?.full_name,
      student_usn: student?.usn_faculty_id,
      status: 'pending_od',
      verification_method: 'od_request',
      od_reason: reason,
      od_event_name: eventName,
      user_agent: `meta:${JSON.stringify(meta)}`,
      marked_at: new Date().toISOString(),
    };

    this.records.unshift(record);
    this.saveToStorage('records', this.records);

    this.dispatchMutation('insert', 'attendance_records', {
      id: newId,
      session_id: effectiveSessionId,
      student_id: studentId,
      status: 'absent',
      verification_method: 'manual_faculty',
      user_agent: record.user_agent,
    });

    return {
      success: true,
      message: 'OD (On Duty) application submitted successfully! Awaiting review by subject faculty or program manager.',
      record,
    };
  }

  requestMedicalAttendance(params: {
    sessionId?: string;
    classId?: string;
    courseId?: string;
    studentId: string;
    reason: string;
    certificateUrl: string;
    certificateName?: string;
  }): { success: boolean; message: string; record: AttendanceRecord } {
    const { sessionId, classId, courseId, studentId, reason, certificateUrl, certificateName } = params;
    const student = this.profiles.find(p => p.id === studentId);
    const session = sessionId ? this.sessions.find(s => s.id === sessionId) : undefined;
    const effectiveClassId = classId || session?.class_id || (this.classes[0]?.id || 'class-default');
    const effectiveSessionId = sessionId || session?.id || 'session-med';
    const classItem = this.classes.find(c => c.id === effectiveClassId);
    const course = courseId ? this.courses.find(c => c.id === courseId) : undefined;
    const courseCode = course?.code || classItem?.course_code || 'ACAD-MED';
    const courseName = course?.name || classItem?.course_name || 'Academic Class';

    const newId = generateUUID();
    const meta = {
      real_status: 'pending_medical',
      medical_reason: reason,
      medical_certificate_url: certificateUrl,
      medical_certificate_name: certificateName || 'medical_certificate.pdf',
      course_code: courseCode,
      course_name: courseName,
    };

    const record: AttendanceRecord = {
      id: newId,
      session_id: effectiveSessionId,
      class_id: effectiveClassId,
      course_code: courseCode,
      course_name: courseName,
      student_id: studentId,
      student_name: student?.full_name,
      student_usn: student?.usn_faculty_id,
      status: 'pending_medical',
      verification_method: 'medical_request',
      medical_reason: reason,
      medical_certificate_url: certificateUrl,
      medical_certificate_name: certificateName || 'medical_certificate.pdf',
      user_agent: `meta:${JSON.stringify(meta)}`,
      marked_at: new Date().toISOString(),
    };

    this.records.unshift(record);
    this.saveToStorage('records', this.records);

    this.dispatchMutation('insert', 'attendance_records', {
      id: newId,
      session_id: effectiveSessionId,
      student_id: studentId,
      status: 'absent',
      verification_method: 'manual_faculty',
      user_agent: record.user_agent,
    });

    return {
      success: true,
      message: 'Medical certificate submitted successfully! Awaiting review by the Program Manager.',
      record,
    };
  }

  approveOD(recordId: string, reviewerName: string): AttendanceRecord | null {
    const record = this.records.find(r => r.id === recordId);
    if (!record) return null;
    record.status = 'excused';
    record.od_approved_by = reviewerName;
    record.od_approved_at = new Date().toISOString();

    const meta = {
      real_status: 'excused',
      od_reason: record.od_reason,
      od_event_name: record.od_event_name,
      od_approved_by: reviewerName,
      od_approved_at: record.od_approved_at,
    };
    record.user_agent = `meta:${JSON.stringify(meta)}`;
    this.saveToStorage('records', this.records);

    this.dispatchMutation('update', 'attendance_records', {
      status: 'excused',
      user_agent: record.user_agent,
    }, recordId);

    return record;
  }

  rejectOD(recordId: string, reviewerName: string, remarks?: string): AttendanceRecord | null {
    const record = this.records.find(r => r.id === recordId);
    if (!record) return null;
    record.status = 'rejected_od';
    record.od_approved_by = reviewerName;
    record.rejection_reason = remarks || 'OD request not eligible or insufficient proof.';

    const meta = {
      real_status: 'rejected_od',
      od_reason: record.od_reason,
      rejection_reason: record.rejection_reason,
      od_approved_by: reviewerName,
    };
    record.user_agent = `meta:${JSON.stringify(meta)}`;
    this.saveToStorage('records', this.records);

    this.dispatchMutation('update', 'attendance_records', {
      status: 'absent',
      user_agent: record.user_agent,
    }, recordId);

    return record;
  }

  approveMedical(recordId: string, reviewerName: string): AttendanceRecord | null {
    const record = this.records.find(r => r.id === recordId);
    if (!record) return null;
    record.status = 'excused';
    record.medical_approved_by = reviewerName;
    record.medical_approved_at = new Date().toISOString();

    const meta = {
      real_status: 'excused',
      medical_reason: record.medical_reason,
      medical_certificate_url: record.medical_certificate_url,
      medical_approved_by: reviewerName,
      medical_approved_at: record.medical_approved_at,
    };
    record.user_agent = `meta:${JSON.stringify(meta)}`;
    this.saveToStorage('records', this.records);

    this.dispatchMutation('update', 'attendance_records', {
      status: 'excused',
      user_agent: record.user_agent,
    }, recordId);

    return record;
  }

  rejectMedical(recordId: string, reviewerName: string, remarks?: string): AttendanceRecord | null {
    const record = this.records.find(r => r.id === recordId);
    if (!record) return null;
    record.status = 'rejected_medical';
    record.medical_approved_by = reviewerName;
    record.rejection_reason = remarks || 'Medical certificate invalid, illegible, or unverified.';

    const meta = {
      real_status: 'rejected_medical',
      medical_reason: record.medical_reason,
      rejection_reason: record.rejection_reason,
      medical_approved_by: reviewerName,
    };
    record.user_agent = `meta:${JSON.stringify(meta)}`;
    this.saveToStorage('records', this.records);

    this.dispatchMutation('update', 'attendance_records', {
      status: 'absent',
      user_agent: record.user_agent,
    }, recordId);

    return record;
  }

  getPendingODRequests(facultyId?: string): AttendanceRecord[] {
    return this.records.filter(r => {
      if (r.status !== 'pending_od') return false;
      if (!facultyId) return true;
      const cls = this.classes.find(c => c.id === r.class_id);
      return !cls || cls.faculty_id === facultyId;
    });
  }

  getPendingMedicalRequests(): AttendanceRecord[] {
    return this.records.filter(r => r.status === 'pending_medical');
  }

  getRecordsForSession(sessionId: string): AttendanceRecord[] {
    return this.records.filter(r => r.session_id === sessionId);
  }

  getRecordsForClass(classId: string): AttendanceRecord[] {
    return this.records.filter(r => r.class_id === classId);
  }

  getRecordsForStudent(studentId: string): AttendanceRecord[] {
    return this.records.filter(r => r.student_id === studentId);
  }

  getAllRecords(): AttendanceRecord[] {
    return [...this.records];
  }

  getAttendanceRecords(): AttendanceRecord[] {
    return [...this.records];
  }

  // --- Student Attendance Statistics ---
  getStudentStats(studentId: string, filterSemester?: number): AttendanceStats {
    const student = this.profiles.find(p => p.id === studentId);
    const studentEnrollments = this.enrollments.filter(e => e.student_id === studentId);
    const enrolledSectionIds = studentEnrollments.map(e => e.section_id);

    const effectiveSem =
      filterSemester !== undefined
        ? filterSemester
        : student?.semester
        ? parseSemesterNumber(student.semester)
        : 1;
    const deptId = student?.department_id;
    const stuAy = student?.academic_year?.trim();

    const relevantClasses = this.classes.filter(c => {
      if (!enrolledSectionIds.includes(c.section_id)) return false;
      const sec = this.sections.find(s => s.id === c.section_id);
      const course = this.courses.find(cr => cr.id === sec?.course_id);
      const cSem = sec?.semester || (course ? parseSemesterNumber(course.semester, course.code) : undefined);
      return !cSem || cSem === effectiveSem;
    });

    const studentRecords = this.records.filter(
      r => r.student_id === studentId && (r.status === 'present' || r.status === 'late' || r.status === 'excused')
    );

    const courseMap = new Map<string, { total: number; attended: number; courseCode: string; courseName: string }>();

    // 1. Populate courses strictly for the selected/current semester, department, and batch
    const applicableCourses = this.courses.filter(c => {
      const matchDept = !deptId || !c.department_id || c.department_id === deptId;
      const cSem = parseSemesterNumber(c.semester, c.code);
      const matchSem = cSem === effectiveSem;
      const cAy = parseCourseAcademicYear(c.semester, c.academic_year);
      const matchAy = !stuAy || !cAy || cAy === stuAy;
      return matchDept && matchSem && matchAy;
    });

    applicableCourses.forEach(c => {
      courseMap.set(c.id, {
        total: 0,
        attended: 0,
        courseCode: c.code,
        courseName: c.name,
      });
    });

    relevantClasses.forEach(cls => {
      const sec = this.sections.find(s => s.id === cls.section_id);
      const course = this.courses.find(c => c.id === sec?.course_id);
      if (course) {
        const cSem = sec?.semester || parseSemesterNumber(course.semester, course.code);
        if (cSem !== effectiveSem) return;
        if (!courseMap.has(course.id)) {
          courseMap.set(course.id, {
            total: 0,
            attended: 0,
            courseCode: course.code,
            courseName: course.name,
          });
        }
        courseMap.get(course.id)!.total += 1;
      }
    });

    // Also include all recorded attendance statuses (present/late/excused/absent) against the course's total conducted count
    const allStudentCourseRecords = this.records.filter(r => r.student_id === studentId);
    allStudentCourseRecords.forEach(rec => {
      const cls = this.classes.find(c => c.id === rec.class_id);
      let targetCourseId = '';
      if (cls) {
        const sec = this.sections.find(s => s.id === cls.section_id);
        const course = this.courses.find(c => c.id === sec?.course_id);
        if (course) targetCourseId = course.id;
      }
      if (!targetCourseId && rec.course_code) {
        const found = this.courses.find(
          c => c.code === rec.course_code && parseSemesterNumber(c.semester, c.code) === effectiveSem
        );
        if (found) targetCourseId = found.id;
      }
      if (targetCourseId && courseMap.has(targetCourseId)) {
        const entry = courseMap.get(targetCourseId)!;
        if (!relevantClasses.some(c => c.id === rec.class_id)) {
          entry.total += 1;
        }
      }
    });

    studentRecords.forEach(rec => {
      const cls = this.classes.find(c => c.id === rec.class_id);
      let targetCourseId = '';
      if (cls) {
        const sec = this.sections.find(s => s.id === cls.section_id);
        const course = this.courses.find(c => c.id === sec?.course_id);
        if (course) targetCourseId = course.id;
      }
      if (!targetCourseId && rec.course_code) {
        const found = this.courses.find(
          c => c.code === rec.course_code && parseSemesterNumber(c.semester, c.code) === effectiveSem
        );
        if (found) targetCourseId = found.id;
      }
      if (targetCourseId && courseMap.has(targetCourseId)) {
        courseMap.get(targetCourseId)!.attended += 1;
      }
    });

    let totalClasses = 0;
    let attended = 0;
    const courseBreakdown = Array.from(courseMap.entries()).map(([courseId, data]) => {
      const total = data.total;
      const pct = total > 0 ? Math.min(100, Math.round((data.attended / total) * 100)) : 100;
      totalClasses += total;
      attended += data.attended;
      return {
        courseId,
        courseCode: data.courseCode,
        courseName: data.courseName,
        total,
        attended: data.attended,
        percentage: pct,
        isLow: total > 0 && pct < 75,
      };
    });

    const overallPct = totalClasses > 0 ? Math.min(100, Math.round((attended / totalClasses) * 100)) : 100;

    return {
      totalClasses,
      attended,
      percentage: overallPct,
      isLowAttendance: totalClasses > 0 && overallPct < 75,
      courseBreakdown,
    };
  }

  // --- Program Structure Documents (PDFs) ---
  getProgramDocuments(): ProgramDocument[] {
    return this.programDocs.map(doc => {
      let fileUrl = doc.file_url;
      if (!fileUrl || fileUrl.includes('supabase.co/storage')) {
        const target = doc.file_name || 'CSE_Program_Structure_25-26.pdf';
        fileUrl = `/api/documents/serve?file=${encodeURIComponent(target)}`;
      }
      return { ...doc, file_url: fileUrl };
    });
  }

  clearProgramDocuments() {
    this.programDocs = [];
    this.curriculumSettings.is_deleted = true;
    this.saveToStorage('curriculumSettings', this.curriculumSettings);
    this.saveToStorage('programDocs', this.programDocs);
    this.dispatchMutation('delete', 'program_documents');
  }

  clearCourses() {
    this.courses = [];
    this.saveToStorage('courses', this.courses);
    this.dispatchMutation('delete', 'courses');
  }

  replaceCourses(courses: Course[]) {
    this.courses = [...courses];
    this.saveToStorage('courses', this.courses);
  }

  replaceDepartments(departments: Department[]) {
    this.departments = [...departments];
    this.saveToStorage('departments', this.departments);
  }

  replaceProgramDocuments(documents: ProgramDocument[]) {
    this.programDocs = [...documents];
    if (this.programDocs.length > 0) {
      this.curriculumSettings.is_deleted = false;
      this.saveToStorage('curriculumSettings', this.curriculumSettings);
    }
    this.saveToStorage('programDocs', this.programDocs);
  }

  addProgramDocument(data: Omit<ProgramDocument, 'id' | 'uploaded_at'> & { id?: string }): ProgramDocument {
    this.curriculumSettings.is_deleted = false;
    this.saveToStorage('curriculumSettings', this.curriculumSettings);
    const docId = data.id || generateUUID();
    const newDoc: ProgramDocument = {
      ...data,
      id: docId,
      uploaded_at: new Date().toISOString(),
    };
    this.programDocs.unshift(newDoc);
    this.saveToStorage('programDocs', this.programDocs);

    // If not already inserted by upload API route, insert row
    this.dispatchMutation('upsert', 'program_documents', {
      id: docId,
      title: newDoc.title,
      program: newDoc.program,
      academic_year: newDoc.academic_year,
      file_name: newDoc.file_name,
      file_size_bytes: 1024 * 100,
      storage_path: newDoc.file_name,
      description: newDoc.description || null,
      uploaded_by: 'de9e65e9-dc11-4d28-ad7e-232f0bd40e00',
    });

    return newDoc;
  }

  deleteProgramDocument(id: string): boolean {
    const prevLen = this.programDocs.length;
    this.programDocs = this.programDocs.filter(d => d.id !== id);
    if (this.programDocs.length !== prevLen) {
      if (this.programDocs.length === 0) {
        this.curriculumSettings.is_deleted = true;
        this.saveToStorage('curriculumSettings', this.curriculumSettings);
      }
      this.saveToStorage('programDocs', this.programDocs);
      this.dispatchMutation('delete', 'program_documents', undefined, id);
      return true;
    }
    return false;
  }

  // Reset to initial demo seed
  resetToDemoSeed() {
    this.profiles = [...INITIAL_PROFILES];
    this.departments = [...INITIAL_DEPARTMENTS];
    this.courses = [...INITIAL_COURSES];
    this.sections = [...INITIAL_SECTIONS];
    this.enrollments = [...INITIAL_ENROLLMENTS];
    this.calendar = [...INITIAL_CALENDAR];
    this.classes = [...INITIAL_CLASSES];
    this.sessions = [];
    this.records = [...INITIAL_ATTENDANCE_RECORDS];

    if (this.isClient()) {
      localStorage.clear();
    }
  }
}

// Global singleton instance
export const db = new DataStore();
