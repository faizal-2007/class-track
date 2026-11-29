import { 
  Profile, 
  Department, 
  Course, 
  Section, 
  Enrollment, 
  AcademicCalendarItem, 
  ClassSession, 
  AttendanceSession, 
  AttendanceRecord 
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
    email: 'admin@yenepoya.edu.in',
    full_name: 'Dr. R. G. D\'Souza (Dean)',
    role: 'dean',
    usn_faculty_id: 'YSET-DEAN-01',
    department_id: 'dept-cse',
    department_name: 'School of Engineering & Technology',
    phone: '+91 98450 12345',
    created_at: '2024-01-15T09:00:00Z',
  },
  // 2. HOD (Sub-Admin after Dean)
  {
    id: 'user-subadmin-1',
    email: 'dr.prabhakara@yenepoya.edu.in',
    full_name: 'Dr. Prabhakara B. K (HOD - CSE / Sub-Admin)',
    role: 'sub_admin',
    usn_faculty_id: 'YSET-HOD-CSE',
    department_id: 'dept-cse',
    department_name: 'Computer Science & Engineering',
    phone: '+91 98450 23456',
    created_at: '2024-01-20T09:00:00Z',
  },
  // 3. Program Manager (Leading Role: Proxima EduTech)
  {
    id: 'user-pm-1',
    email: 'yashwin.shettighar@proxima.edu.in',
    full_name: 'Mr. Yashwin V Shettighar (Program Manager)',
    role: 'program_manager',
    usn_faculty_id: 'PRX-PM-01',
    department_id: 'dept-cse',
    department_name: 'Proxima Academic Operations',
    phone: '+91 98450 99999',
    created_at: '2024-01-10T09:00:00Z',
  },
  // 4. Faculty (Teaching Staff - HOD removed as faculty)
  {
    id: 'user-fac-1',
    email: 'prof.rajesh@yenepoya.edu.in',
    full_name: 'Prof. Rajesh Kumar',
    role: 'faculty',
    usn_faculty_id: 'YSET-FAC-031',
    department_id: 'dept-cse',
    department_name: 'Computer Science & Engineering (Proxima EduTech)',
    phone: '+91 98450 44556',
    created_at: '2024-02-01T09:00:00Z',
  },
  {
    id: 'user-fac-2',
    email: 'prof.rohit@yenepoya.edu.in',
    full_name: 'Prof. Rohit Shenoy',
    role: 'faculty',
    usn_faculty_id: 'YSET-FAC-078',
    department_id: 'dept-aiml',
    department_name: 'Artificial Intelligence & Machine Learning (Proxima EduTech)',
    phone: '+91 98450 34567',
    created_at: '2024-02-01T09:00:00Z',
  },
  // 10 Students across B.Tech CSE and B.Tech AIML
  // B.Tech CSE Cohort
  {
    id: 'user-stu-1',
    email: 'mohammed.faizan@yenepoya.edu.in',
    full_name: 'Mohammed Faizan',
    role: 'student',
    usn_faculty_id: '4YE21CS045',
    department_id: 'dept-cse',
    department_name: 'B.Tech CSE (Proxima)',
    phone: '+91 98450 00001',
    created_at: '2024-08-01T09:00:00Z',
  },
  {
    id: 'user-stu-2',
    email: 'ayesha.siddeeq@yenepoya.edu.in',
    full_name: 'Ayesha Siddeeq',
    role: 'student',
    usn_faculty_id: '4YE21CS012',
    department_id: 'dept-cse',
    department_name: 'B.Tech CSE (Proxima)',
    phone: '+91 98450 00002',
    created_at: '2024-08-01T09:00:00Z',
  },
  {
    id: 'user-stu-3',
    email: 'prathik.shetty@yenepoya.edu.in',
    full_name: 'Prathik Shetty',
    role: 'student',
    usn_faculty_id: '4YE21CS062',
    department_id: 'dept-cse',
    department_name: 'B.Tech CSE (Proxima)',
    phone: '+91 98450 00003',
    created_at: '2024-08-01T09:00:00Z',
  },
  {
    id: 'user-stu-4',
    email: 'ananya.rao@yenepoya.edu.in',
    full_name: 'Ananya Rao',
    role: 'student',
    usn_faculty_id: '4YE21CS008',
    department_id: 'dept-cse',
    department_name: 'B.Tech CSE (Proxima)',
    phone: '+91 98450 00004',
    created_at: '2024-08-01T09:00:00Z',
  },
  {
    id: 'user-stu-5',
    email: 'nihal.sheikh@yenepoya.edu.in',
    full_name: 'Nihal Sheikh',
    role: 'student',
    usn_faculty_id: '4YE21CS054',
    department_id: 'dept-cse',
    department_name: 'B.Tech CSE (Proxima)',
    phone: '+91 98450 00005',
    created_at: '2024-08-01T09:00:00Z',
  },
  // B.Tech AIML Cohort
  {
    id: 'user-stu-6',
    email: 'deeksha.kulal@yenepoya.edu.in',
    full_name: 'Deeksha Kulal',
    role: 'student',
    usn_faculty_id: '4YE21AI028',
    department_id: 'dept-aiml',
    department_name: 'B.Tech AIML (Proxima)',
    phone: '+91 98450 00006',
    created_at: '2024-08-01T09:00:00Z',
  },
  {
    id: 'user-stu-7',
    email: 'abdul.hadi@yenepoya.edu.in',
    full_name: 'Abdul Hadi',
    role: 'student',
    usn_faculty_id: '4YE21AI002',
    department_id: 'dept-aiml',
    department_name: 'B.Tech AIML (Proxima)',
    phone: '+91 98450 00007',
    created_at: '2024-08-01T09:00:00Z',
  },
  {
    id: 'user-stu-8',
    email: 'sneha.kamath@yenepoya.edu.in',
    full_name: 'Sneha Kamath',
    role: 'student',
    usn_faculty_id: '4YE21AI075',
    department_id: 'dept-aiml',
    department_name: 'B.Tech AIML (Proxima)',
    phone: '+91 98450 00008',
    created_at: '2024-08-01T09:00:00Z',
  },
  {
    id: 'user-stu-9',
    email: 'karthik.poojary@yenepoya.edu.in',
    full_name: 'Karthik Poojary',
    role: 'student',
    usn_faculty_id: '4YE21AI039',
    department_id: 'dept-aiml',
    department_name: 'B.Tech AIML (Proxima)',
    phone: '+91 98450 00009',
    created_at: '2024-08-01T09:00:00Z',
  },
  {
    id: 'user-stu-10',
    email: 'fathima.zahra@yenepoya.edu.in',
    full_name: 'Fathima Zahra',
    role: 'student',
    usn_faculty_id: '4YE21AI031',
    department_id: 'dept-aiml',
    department_name: 'B.Tech AIML (Proxima)',
    phone: '+91 98450 00010',
    created_at: '2024-08-01T09:00:00Z',
  },
];

// Full 8-Semester Curriculum Roadmap Courses for B.Tech CSE & B.Tech AIML (Proxima EduTech)
export const INITIAL_COURSES: Course[] = buildRoadmapCourses();

export const INITIAL_SECTIONS: Section[] = [
  { id: 'sec-cse-3a', course_id: 'course-cse-15', name: 'B.Tech CSE - 3rd Sem Section A', semester: 3, academic_year: '2025-2026' },
  { id: 'sec-cse-3b', course_id: 'course-cse-17', name: 'B.Tech CSE - 3rd Sem Section B', semester: 3, academic_year: '2025-2026' },
  { id: 'sec-aiml-3a', course_id: 'course-aiml-19', name: 'B.Tech AIML - 3rd Sem Section A', semester: 3, academic_year: '2025-2026' },
  { id: 'sec-aiml-3b', course_id: 'course-aiml-15', name: 'B.Tech AIML - 3rd Sem Section B', semester: 3, academic_year: '2025-2026' },
];

export const INITIAL_ENROLLMENTS: Enrollment[] = [
  // Enroll B.Tech CSE Students in 3rd Sem Section A (BPCC3001 DBMS)
  { id: 'enr-1', student_id: 'user-stu-1', section_id: 'sec-cse-3a', student_name: 'Mohammed Faizan', student_usn: '4YE21CS045' },
  { id: 'enr-2', student_id: 'user-stu-2', section_id: 'sec-cse-3a', student_name: 'Ayesha Siddeeq', student_usn: '4YE21CS012' },
  { id: 'enr-3', student_id: 'user-stu-3', section_id: 'sec-cse-3a', student_name: 'Prathik Shetty', student_usn: '4YE21CS062' },
  { id: 'enr-4', student_id: 'user-stu-4', section_id: 'sec-cse-3a', student_name: 'Ananya Rao', student_usn: '4YE21CS008' },
  { id: 'enr-5', student_id: 'user-stu-5', section_id: 'sec-cse-3a', student_name: 'Nihal Sheikh', student_usn: '4YE21CS054' },

  // Enroll B.Tech CSE Students in 3rd Sem Section B (BPCC3003 Computer Networks)
  { id: 'enr-6', student_id: 'user-stu-1', section_id: 'sec-cse-3b', student_name: 'Mohammed Faizan', student_usn: '4YE21CS045' },
  { id: 'enr-7', student_id: 'user-stu-2', section_id: 'sec-cse-3b', student_name: 'Ayesha Siddeeq', student_usn: '4YE21CS012' },
  { id: 'enr-8', student_id: 'user-stu-3', section_id: 'sec-cse-3b', student_name: 'Prathik Shetty', student_usn: '4YE21CS062' },
  { id: 'enr-9', student_id: 'user-stu-4', section_id: 'sec-cse-3b', student_name: 'Ananya Rao', student_usn: '4YE21CS008' },
  { id: 'enr-10', student_id: 'user-stu-5', section_id: 'sec-cse-3b', student_name: 'Nihal Sheikh', student_usn: '4YE21CS054' },

  // Enroll B.Tech AIML Students in 3rd Sem Section A (BPCC3005-AI AI for Real World Applications)
  { id: 'enr-11', student_id: 'user-stu-6', section_id: 'sec-aiml-3a', student_name: 'Deeksha Kulal', student_usn: '4YE21AI028' },
  { id: 'enr-12', student_id: 'user-stu-7', section_id: 'sec-aiml-3a', student_name: 'Abdul Hadi', student_usn: '4YE21AI002' },
  { id: 'enr-13', student_id: 'user-stu-8', section_id: 'sec-aiml-3a', student_name: 'Sneha Kamath', student_usn: '4YE21AI075' },
  { id: 'enr-14', student_id: 'user-stu-9', section_id: 'sec-aiml-3a', student_name: 'Karthik Poojary', student_usn: '4YE21AI039' },
  { id: 'enr-15', student_id: 'user-stu-10', section_id: 'sec-aiml-3a', student_name: 'Fathima Zahra', student_usn: '4YE21AI031' },

  // Enroll B.Tech AIML Students in 3rd Sem Section B (BPCC3001-AI DBMS)
  { id: 'enr-16', student_id: 'user-stu-6', section_id: 'sec-aiml-3b', student_name: 'Deeksha Kulal', student_usn: '4YE21AI028' },
  { id: 'enr-17', student_id: 'user-stu-7', section_id: 'sec-aiml-3b', student_name: 'Abdul Hadi', student_usn: '4YE21AI002' },
  { id: 'enr-18', student_id: 'user-stu-8', section_id: 'sec-aiml-3b', student_name: 'Sneha Kamath', student_usn: '4YE21AI075' },
];

export const INITIAL_CALENDAR: AcademicCalendarItem[] = [
  {
    id: 'cal-1',
    title: 'Odd Semester 2024-25 Commencement',
    type: 'semester_boundary',
    start_date: '2024-09-02',
    end_date: '2024-09-02',
    description: 'Induction for B.Tech CSE & B.Tech AIML (Proxima EduTech).',
  },
  {
    id: 'cal-2',
    title: 'Gandhi Jayanti Holiday',
    type: 'holiday',
    start_date: '2024-10-02',
    end_date: '2024-10-02',
    description: 'Institution closed on account of Gandhi Jayanti.',
  },
  {
    id: 'cal-3',
    title: 'Internal Assessment - 1',
    type: 'exam',
    start_date: '2024-10-21',
    end_date: '2024-10-26',
    description: 'First continuous internal evaluation test for B.Tech CSE & AIML cohorts.',
  },
  {
    id: 'cal-4',
    title: 'Deepavali Holidays',
    type: 'holiday',
    start_date: '2024-10-31',
    end_date: '2024-11-02',
    description: 'Institution closed for Deepavali festival.',
  },
  {
    id: 'cal-5',
    title: 'Yenepoya INVICTUS Tech Fest',
    type: 'event',
    start_date: '2024-11-15',
    end_date: '2024-11-16',
    description: 'Annual National level technical symposium & hackathon in collaboration with Proxima.',
  },
  {
    id: 'cal-6',
    title: 'Semester End Theory Examinations',
    type: 'exam',
    start_date: '2025-01-06',
    end_date: '2025-01-24',
    description: 'Final university semester end examinations.',
  },
];

const getTodayStr = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const INITIAL_CLASSES: ClassSession[] = [
  {
    id: 'class-1',
    section_id: 'sec-cse-3a',
    section_name: 'B.Tech CSE - 3rd Sem Section A',
    course_code: 'BPCC3001',
    course_name: 'Database Management Systems',
    faculty_id: 'user-fac-1',
    faculty_name: 'Prof. Rajesh Kumar',
    room: 'LH-302',
    class_date: getTodayStr(),
    start_time: '09:30',
    end_time: '10:30',
    is_recurring: true,
    day_of_week: 1,
    topic: 'Relational Model, ER Diagrams & Normalization',
  },
  {
    id: 'class-2',
    section_id: 'sec-cse-3b',
    section_name: 'B.Tech CSE - 3rd Sem Section B',
    course_code: 'BPCC3003',
    course_name: 'Computer Networks',
    faculty_id: 'user-fac-1',
    faculty_name: 'Prof. Rajesh Kumar',
    room: 'LH-302',
    class_date: getTodayStr(),
    start_time: '11:15',
    end_time: '12:15',
    is_recurring: true,
    day_of_week: 1,
    topic: 'TCP/IP Model, Flow Control & Congestion Routing',
  },
  {
    id: 'class-3',
    section_id: 'sec-aiml-3a',
    section_name: 'B.Tech AIML - 3rd Sem Section A',
    course_code: 'BPCC3005-AI',
    course_name: 'Artificial Intelligence for Real World Application',
    faculty_id: 'user-fac-2',
    faculty_name: 'Prof. Rohit Shenoy',
    room: 'AI-LAB-104',
    class_date: getTodayStr(),
    start_time: '14:00',
    end_time: '16:00',
    is_recurring: true,
    day_of_week: 1,
    topic: 'Heuristic Search, A* Algorithm & Game Theory',
  },
];

export const INITIAL_ATTENDANCE_RECORDS: AttendanceRecord[] = [
  {
    id: 'rec-1',
    session_id: 'prev-session-1',
    class_id: 'class-1',
    student_id: 'user-stu-1',
    student_name: 'Mohammed Faizan',
    student_usn: '4YE21CS045',
    status: 'present',
    verification_method: 'qr_scan',
    ip_address: '172.16.24.101',
    user_agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
    marked_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'rec-2',
    session_id: 'prev-session-1',
    class_id: 'class-1',
    student_id: 'user-stu-2',
    student_name: 'Ayesha Siddeeq',
    student_usn: '4YE21CS012',
    status: 'present',
    verification_method: 'qr_scan',
    ip_address: '172.16.24.102',
    user_agent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8)',
    marked_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'rec-3',
    session_id: 'prev-session-1',
    class_id: 'class-1',
    student_id: 'user-stu-3',
    student_name: 'Prathik Shetty',
    student_usn: '4YE21CS062',
    status: 'late',
    verification_method: 'numeric_code',
    ip_address: '172.16.24.105',
    user_agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_5)',
    marked_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'rec-4',
    session_id: 'prev-session-3',
    class_id: 'class-3',
    student_id: 'user-stu-6',
    student_name: 'Deeksha Kulal',
    student_usn: '4YE21AI028',
    status: 'present',
    verification_method: 'qr_scan',
    ip_address: '172.16.24.110',
    user_agent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    marked_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
];
