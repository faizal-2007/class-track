export type UserRole = 'dean' | 'hod' | 'sub_admin' | 'program_manager' | 'faculty' | 'student' | 'admin';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  usn_faculty_id?: string;
  campus_id?: string;
  department_id?: string;
  department_name?: string;
  /** Multi-department teaching: list of department IDs the faculty is assigned to */
  department_ids?: string[];
  /** Student academic cohort attributes */
  year?: string;
  academic_year?: string;
  semester?: number;
  section_id?: string;
  section_name?: string;
  phone?: string;
  password?: string;
  has_custom_password?: boolean;
  avatar_url?: string;
  created_at: string;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  created_at?: string;
}

export interface CurriculumSettings {
  partner_name: string;
  offerings_description: string;
  academic_year: string;
  is_deleted?: boolean;
  deleted_at?: string;
  deleted_by?: string;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  department_id?: string;
  department_code?: string;
  semester?: number;
  academic_year?: string;
  credits: number;
  elective_group?: string;
  elective_options?: string[];
  assigned_faculty_id?: string;
  assigned_faculty_name?: string;
  created_at?: string;
}

export interface Section {
  id: string;
  course_id: string;
  course_code?: string;
  course_name?: string;
  name: string;
  semester: number;
  academic_year: string;
  created_at?: string;
}

export interface Enrollment {
  id: string;
  student_id: string;
  section_id: string;
  student_name?: string;
  student_usn?: string;
  enrolled_at?: string;
}

export type CalendarEventType = 'holiday' | 'exam' | 'event' | 'semester_boundary';

export interface AcademicCalendarItem {
  id: string;
  title: string;
  type: CalendarEventType;
  start_date: string;
  end_date: string;
  description?: string;
  department_id?: string;
  department_name?: string;
}

export interface ClassSession {
  id: string;
  section_id: string;
  section_name?: string;
  course_code?: string;
  course_name?: string;
  semester?: number;
  academic_year?: string;
  department_id?: string;
  faculty_id: string;
  faculty_name?: string;
  room: string;
  class_date: string; // YYYY-MM-DD
  start_time: string; // HH:mm
  end_time: string;   // HH:mm
  is_recurring: boolean;
  day_of_week?: number; // 0=Sun, 1=Mon, ..., 6=Sat
  topic?: string;
}

export interface AttendanceSession {
  id: string;
  class_id: string;
  session_token: string;
  numeric_code: string; // 6-digit code e.g. "849201"
  expires_at: string;   // ISO string
  is_active: boolean;
  allow_late: boolean;
  late_threshold_minutes: number;
  refresh_interval_seconds?: number;
  created_at: string;
}

export type AttendanceStatus = 
  | 'present' 
  | 'late' 
  | 'absent' 
  | 'excused' 
  | 'pending_od' 
  | 'pending_medical' 
  | 'rejected_od' 
  | 'rejected_medical';

export type VerificationMethod = 
  | 'qr_scan' 
  | 'numeric_code' 
  | 'manual_faculty' 
  | 'od_request' 
  | 'medical_request';

export interface AttendanceRecord {
  id: string;
  session_id: string;
  class_id?: string;
  course_id?: string;
  course_code?: string;
  course_name?: string;
  student_id: string;
  student_name?: string;
  student_usn?: string;
  status: AttendanceStatus;
  verification_method: VerificationMethod;
  ip_address?: string;
  user_agent?: string;
  marked_at: string;
  // On Duty (OD) details
  od_reason?: string;
  od_event_name?: string;
  od_approved_by?: string;
  od_approved_at?: string;
  // Medical Leave details
  medical_reason?: string;
  medical_certificate_url?: string;
  medical_certificate_name?: string;
  medical_approved_by?: string;
  medical_approved_at?: string;
  rejection_reason?: string;
}

export interface MarkAttendancePayload {
  tokenOrCode?: string;
  studentId: string;
  classId?: string;
  requestType?: 'standard' | 'od' | 'medical';
  odReason?: string;
  odEventName?: string;
  medicalReason?: string;
  medicalCertificateUrl?: string;
  medicalCertificateName?: string;
  deviceInfo?: string;
}

export interface AttendanceStats {
  totalClasses: number;
  attended: number;
  percentage: number;
  isLowAttendance: boolean; // < 75%
  courseBreakdown: {
    courseId: string;
    courseCode: string;
    courseName: string;
    total: number;
    attended: number;
    percentage: number;
    isLow: boolean;
  }[];
}

export interface ProgramDocument {
  id: string;
  title: string;
  program: 'CSE' | 'AIML' | 'ALL';
  academic_year: string;
  file_name: string;
  file_size: string;
  file_url: string; // URL path or base64 data URL
  uploaded_by_name: string;
  uploaded_at: string;
  description?: string;
}
