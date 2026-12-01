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

// Clean production state - empty departments ready for real creation
export const INITIAL_DEPARTMENTS: Department[] = [];

export const INITIAL_PROFILES: Profile[] = [
  // 1. Dean (Head of the Institution / Top Administrator)
  {
    id: '60533b4a-0e93-4835-bd26-e30d11d7d492',
    email: 'deanengg@yenepoya.edu.in',
    full_name: 'Dr. R. G. D\'Souza (Dean)',
    role: 'dean',
    usn_faculty_id: 'YSET-DEAN-01',
    phone: '+91 98450 12345',
    password: 'Dean@yset2025',
    created_at: '2024-01-15T09:00:00Z',
  },
  // 2. HOD (Head of Department)
  {
    id: '8626794d-b762-4053-87fa-31f6d0291b50',
    email: 'hodengg@yenepoya.edu.in',
    full_name: 'Dr. Prabhakara B. K (HOD - CSE)',
    role: 'sub_admin',
    usn_faculty_id: 'YSET-HOD-CSE',
    phone: '+91 98450 23456',
    password: 'HOD@cse2025',
    created_at: '2024-01-20T09:00:00Z',
  },
  // 3. Program Manager (Leading Role: Proxima EduTech)
  {
    id: 'de9e65e9-dc11-4d28-ad7e-232f0bd40e00',
    email: 'yashwinvshettighar@yenepoya.edu.in',
    full_name: 'Mr. Yashwin V Shettighar (Program Manager)',
    role: 'program_manager',
    usn_faculty_id: 'PRX-PM-01',
    phone: '+91 98450 99999',
    password: 'Proxima@pm2025',
    created_at: '2024-01-10T09:00:00Z',
  },
  // 4. Demonstration Student
  {
    id: '77777777-7777-7777-7777-777777777001',
    email: 'student.cse@yenepoya.edu.in',
    full_name: 'Faizal Khan (Student)',
    role: 'student',
    usn_faculty_id: '4YE21CS099',
    campus_id: 'YEN-CS001',
    phone: '9845011111',
    password: '9845011111',
    semester: 3,
    year: '2nd Year',
    section_name: 'Section A',
    created_at: '2024-01-10T09:00:00Z',
  },
];

// Clean production state - empty courses and academic calendar ready for real data input
export const INITIAL_COURSES: Course[] = [];
export const INITIAL_SECTIONS: Section[] = [];
export const INITIAL_ENROLLMENTS: Enrollment[] = [];
export const INITIAL_CALENDAR: AcademicCalendarItem[] = [];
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
