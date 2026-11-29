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
  ProgramDocument 
} from '@/types';
import { buildRoadmapCourses } from './curriculumData';

// Academic Programs offered in collaboration with EduTech partner Proxima
export const INITIAL_DEPARTMENTS: Department[] = [
  { 
    id: 'dept-cse', 
    code: 'B.Tech CSE', 
    name: 'Computer Science & Engineering (Proxima EduTech)', 
    created_at: '2024-01-01T00:00:00Z' 
  },
  { 
    id: 'dept-aiml', 
    code: 'B.Tech AIML', 
    name: 'Artificial Intelligence & Machine Learning (Proxima EduTech)', 
    created_at: '2024-01-01T00:00:00Z' 
  },
];

export const INITIAL_PROFILES: Profile[] = [
  // 1. Dean (Head of the Institution / Top Administrator)
  {
    id: 'user-admin-1',
    email: 'deanengg@yenepoya.edu.in',
    full_name: 'Dr. R. G. D\'Souza (Dean)',
    role: 'dean',
    usn_faculty_id: 'YSET-DEAN-01',
    department_id: 'dept-cse',
    department_name: 'School of Engineering & Technology',
    phone: '+91 98450 12345',
    password: 'Dean@yset2025',
    created_at: '2024-01-15T09:00:00Z',
  },
  // 2. HOD (Sub-Admin after Dean)
  {
    id: 'user-subadmin-1',
    email: 'hodengg@yenepoya.edu.in',
    full_name: 'Dr. Prabhakara B. K (HOD - CSE / Sub-Admin)',
    role: 'sub_admin',
    usn_faculty_id: 'YSET-HOD-CSE',
    department_id: 'dept-cse',
    department_name: 'Computer Science & Engineering',
    phone: '+91 98450 23456',
    password: 'HOD@cse2025',
    created_at: '2024-01-20T09:00:00Z',
  },
  // 3. Program Manager (Leading Role: Proxima EduTech)
  {
    id: 'user-pm-1',
    email: 'yashwinvshettighar@yenepoya.edu.in',
    full_name: 'Mr. Yashwin V Shettighar (Program Manager)',
    role: 'program_manager',
    usn_faculty_id: 'PRX-PM-01',
    department_id: 'dept-cse',
    department_name: 'Proxima Academic Operations',
    phone: '+91 98450 99999',
    password: 'Proxima@pm2025',
    created_at: '2024-01-10T09:00:00Z',
  },
];

// Full 8-Semester Curriculum Roadmap Courses for B.Tech CSE & B.Tech AIML (Proxima EduTech)
// Ready for real faculty assignment by Program Manager
export const INITIAL_COURSES: Course[] = buildRoadmapCourses();

// Clean production rosters - ready for real data input
export const INITIAL_SECTIONS: Section[] = [];
export const INITIAL_ENROLLMENTS: Enrollment[] = [];

export const INITIAL_CALENDAR: AcademicCalendarItem[] = [
  {
    id: 'cal-1',
    title: 'Odd Semester Academic Commencement',
    type: 'semester_boundary',
    start_date: '2025-09-01',
    end_date: '2025-09-01',
    description: 'Official commencement of academic sessions for B.Tech CSE & B.Tech AIML (Proxima EduTech).',
  },
  {
    id: 'cal-2',
    title: 'Internal Assessment I',
    type: 'exam',
    start_date: '2025-10-20',
    end_date: '2025-10-25',
    description: 'First continuous internal evaluation test.',
  },
  {
    id: 'cal-3',
    title: 'Yenepoya INVICTUS Tech Symposium',
    type: 'event',
    start_date: '2025-11-14',
    end_date: '2025-11-15',
    description: 'Annual National level technical symposium & hackathon in collaboration with Proxima.',
  },
  {
    id: 'cal-4',
    title: 'Semester End Theory Examinations',
    type: 'exam',
    start_date: '2026-01-05',
    end_date: '2026-01-23',
    description: 'Final university semester end examinations.',
  },
];

export const INITIAL_CLASSES: ClassSession[] = [];
export const INITIAL_ATTENDANCE_RECORDS: AttendanceRecord[] = [];

// Official Program Structure Documents uploaded by Program Manager
export const INITIAL_PROGRAM_DOCUMENTS: ProgramDocument[] = [
  {
    id: 'doc-prog-1',
    title: 'B.Tech CSE & AIML Scheme of Teaching & Examinations (2025-26)',
    program: 'ALL',
    academic_year: '2025-26',
    file_name: 'CSE_Program_Structure_25-26.pdf',
    file_size: '235 KB',
    file_url: '/documents/CSE_Program_Structure_25-26.pdf',
    uploaded_by_name: 'Mr. Yashwin V Shettighar (Program Manager)',
    uploaded_at: '2025-08-20T10:00:00Z',
    description: 'Official 8-semester curriculum roadmap and course structures approved for Proxima EduTech cohorts.',
  },
];
