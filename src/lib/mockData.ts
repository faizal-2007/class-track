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
  // 1 Admin (Dean)
  {
    id: 'user-admin-1',
    email: 'admin@yenepoya.edu.in',
    full_name: 'Dr. R. G. D\'Souza',
    role: 'admin',
    usn_faculty_id: 'YSET-ADM-01',
    department_id: 'dept-cse',
    department_name: 'Computer Science & Engineering (Proxima EduTech)',
    phone: '+91 98450 12345',
    created_at: '2024-01-15T09:00:00Z',
  },
  // Program Manager (Leading Role: Proxima EduTech & YSET)
  {
    id: 'user-pm-1',
    email: 'yashwin.shettighar@proxima.edu.in',
    full_name: 'Mr. Yashwin V Shettighar',
    role: 'program_manager',
    usn_faculty_id: 'PRX-PM-01',
    department_id: 'dept-cse',
    department_name: 'Proxima Academic Operations',
    phone: '+91 98450 99999',
    created_at: '2024-01-10T09:00:00Z',
  },
  // 2 Faculty (HOD & Proxima Academic Leads)
  {
    id: 'user-fac-1',
    email: 'dr.prabhakara@yenepoya.edu.in',
    full_name: 'Dr. Prabhakara B. K',
    role: 'faculty',
    usn_faculty_id: 'YSET-FAC-042',
    department_id: 'dept-cse',
    department_name: 'Computer Science & Engineering (Proxima EduTech)',
    phone: '+91 98450 23456',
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

// Courses offered under B.Tech CSE & B.Tech AIML (Proxima EduTech)
export const INITIAL_COURSES: Course[] = [
  // B.Tech CSE
  { 
    id: 'course-1', 
    code: 'CSE-ROADMAP-1', 
    name: 'B.Tech CSE Core Track 1', 
    department_id: 'dept-cse', 
    credits: 4,
    assigned_faculty_id: 'user-fac-1',
    assigned_faculty_name: 'Dr. Prabhakara B. K'
  },
  { 
    id: 'course-2', 
    code: 'CSE-ROADMAP-2', 
    name: 'B.Tech CSE Core Track 2', 
    department_id: 'dept-cse', 
    credits: 4,
    assigned_faculty_id: 'user-fac-1',
    assigned_faculty_name: 'Dr. Prabhakara B. K'
  },
  // B.Tech AIML
  { 
    id: 'course-3', 
    code: 'AIML-ROADMAP-1', 
    name: 'B.Tech AIML Core Track 1', 
    department_id: 'dept-aiml', 
    credits: 4,
    assigned_faculty_id: 'user-fac-2',
    assigned_faculty_name: 'Prof. Rohit Shenoy'
  },
  { 
    id: 'course-4', 
    code: 'AIML-ROADMAP-2', 
    name: 'B.Tech AIML Core Track 2', 
    department_id: 'dept-aiml', 
    credits: 4,
    assigned_faculty_id: 'user-fac-2',
    assigned_faculty_name: 'Prof. Rohit Shenoy'
  },
];

export const INITIAL_SECTIONS: Section[] = [
  { id: 'sec-1', course_id: 'course-1', name: 'B.Tech CSE - Section A', semester: 5, academic_year: '2024-2025' },
  { id: 'sec-2', course_id: 'course-2', name: 'B.Tech CSE - Section A', semester: 5, academic_year: '2024-2025' },
  { id: 'sec-3', course_id: 'course-3', name: 'B.Tech AIML - Section A', semester: 5, academic_year: '2024-2025' },
  { id: 'sec-4', course_id: 'course-4', name: 'B.Tech AIML - Section A', semester: 5, academic_year: '2024-2025' },
];

export const INITIAL_ENROLLMENTS: Enrollment[] = [
  // Enroll B.Tech CSE Students in sec-1 (CSE Core Track 1)
  { id: 'enr-1', student_id: 'user-stu-1', section_id: 'sec-1', student_name: 'Mohammed Faizan', student_usn: '4YE21CS045' },
  { id: 'enr-2', student_id: 'user-stu-2', section_id: 'sec-1', student_name: 'Ayesha Siddeeq', student_usn: '4YE21CS012' },
  { id: 'enr-3', student_id: 'user-stu-3', section_id: 'sec-1', student_name: 'Prathik Shetty', student_usn: '4YE21CS062' },
  { id: 'enr-4', student_id: 'user-stu-4', section_id: 'sec-1', student_name: 'Ananya Rao', student_usn: '4YE21CS008' },
  { id: 'enr-5', student_id: 'user-stu-5', section_id: 'sec-1', student_name: 'Nihal Sheikh', student_usn: '4YE21CS054' },

  // Enroll B.Tech AIML Students in sec-3 (AIML Core Track 1)
  { id: 'enr-6', student_id: 'user-stu-6', section_id: 'sec-3', student_name: 'Deeksha Kulal', student_usn: '4YE21AI028' },
  { id: 'enr-7', student_id: 'user-stu-7', section_id: 'sec-3', student_name: 'Abdul Hadi', student_usn: '4YE21AI002' },
  { id: 'enr-8', student_id: 'user-stu-8', section_id: 'sec-3', student_name: 'Sneha Kamath', student_usn: '4YE21AI075' },
  { id: 'enr-9', student_id: 'user-stu-9', section_id: 'sec-3', student_name: 'Karthik Poojary', student_usn: '4YE21AI039' },
  { id: 'enr-10', student_id: 'user-stu-10', section_id: 'sec-3', student_name: 'Fathima Zahra', student_usn: '4YE21AI031' },

  // Also enroll students in second semester tracks
  { id: 'enr-11', student_id: 'user-stu-1', section_id: 'sec-2', student_name: 'Mohammed Faizan', student_usn: '4YE21CS045' },
  { id: 'enr-12', student_id: 'user-stu-2', section_id: 'sec-2', student_name: 'Ayesha Siddeeq', student_usn: '4YE21CS012' },
  { id: 'enr-13', student_id: 'user-stu-6', section_id: 'sec-4', student_name: 'Deeksha Kulal', student_usn: '4YE21AI028' },
  { id: 'enr-14', student_id: 'user-stu-7', section_id: 'sec-4', student_name: 'Abdul Hadi', student_usn: '4YE21AI002' },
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
    section_id: 'sec-1',
    section_name: 'B.Tech CSE - Section A',
    course_code: 'B.Tech CSE',
    course_name: 'B.Tech CSE Core Track 1',
    faculty_id: 'user-fac-1',
    faculty_name: 'Dr. Prabhakara B. K',
    room: 'LH-302',
    class_date: getTodayStr(),
    start_time: '09:30',
    end_time: '10:30',
    is_recurring: true,
    day_of_week: 1,
    topic: 'Orientation & Core Curriculum Architecture',
  },
  {
    id: 'class-2',
    section_id: 'sec-1',
    section_name: 'B.Tech CSE - Section A',
    course_code: 'B.Tech CSE',
    course_name: 'B.Tech CSE Core Track 2',
    faculty_id: 'user-fac-1',
    faculty_name: 'Dr. Prabhakara B. K',
    room: 'LH-302',
    class_date: getTodayStr(),
    start_time: '11:15',
    end_time: '12:15',
    is_recurring: true,
    day_of_week: 1,
    topic: 'Applied Computer Science Workshop',
  },
  {
    id: 'class-3',
    section_id: 'sec-3',
    section_name: 'B.Tech AIML - Section A',
    course_code: 'B.Tech AIML',
    course_name: 'B.Tech AIML Core Track 1',
    faculty_id: 'user-fac-2',
    faculty_name: 'Prof. Rohit Shenoy',
    room: 'AI-LAB-104',
    class_date: getTodayStr(),
    start_time: '14:00',
    end_time: '16:00',
    is_recurring: true,
    day_of_week: 1,
    topic: 'Artificial Intelligence Foundations & Python Data Ecosystem',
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
