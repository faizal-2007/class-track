import { Course } from '@/types';

export interface SubjectTemplate {
  code: string;
  name: string;
  semester: number;
  credits: number;
}

export const OFFICIAL_YSET_CURRICULUM_ROADMAP: SubjectTemplate[] = [
  // I SEMESTER
  { code: 'BAEC1008A', name: 'Communicative English', semester: 1, credits: 3 },
  { code: 'BMAT1001', name: 'Computational Mathematics - I', semester: 1, credits: 4 },
  { code: 'BPHY1002', name: 'Engineering Physics', semester: 1, credits: 4 },
  { code: 'BETC1004', name: 'Introduction to Computer Programming - OOPs - Core Python', semester: 1, credits: 4 },
  { code: 'BAEC1005', name: 'Design Thinking - Practitioner\'s perspective', semester: 1, credits: 3 },
  { code: 'BPLC1003', name: 'Problem Solving and Programming', semester: 1, credits: 4 },
  { code: 'BMNC1007', name: 'Constitution of India', semester: 1, credits: 2 },

  // II SEMESTER
  { code: 'BPLC2003', name: 'Data Transformation with SQL', semester: 2, credits: 4 },
  { code: 'BETC2004', name: 'Data structures and Algorithms', semester: 2, credits: 4 },
  { code: 'BMAT2001', name: 'Data Analysis using Excel', semester: 2, credits: 3 },
  { code: 'BCHE2002', name: 'Material Chemistry for Computing Systems', semester: 2, credits: 4 },
  { code: 'BESC2005', name: 'Electronics for CSE', semester: 2, credits: 4 },
  { code: 'BMNC2006', name: 'Environmental Science', semester: 2, credits: 2 },
  { code: 'BAEC2008B', name: 'Professional Writing Skills in English', semester: 2, credits: 3 },

  // III SEMESTER
  { code: 'BPCC3001', name: 'Database Management Systems', semester: 3, credits: 4 },
  { code: 'BESC3002', name: 'Mathematics for Data Science', semester: 3, credits: 4 },
  { code: 'BPCC3003', name: 'Computer Networks', semester: 3, credits: 4 },
  { code: 'BPCC3004', name: 'Software Engineering', semester: 3, credits: 4 },
  { code: 'BPCC3005', name: 'Artificial Intelligence for Real World Application', semester: 3, credits: 4 },
  { code: 'BAEC3006', name: 'Fundamentals of Web Development', semester: 3, credits: 3 },

  // IV SEMESTER
  { code: 'BPCC4001', name: 'Theory of Computation', semester: 4, credits: 4 },
  { code: 'BPCC4002', name: 'Machine Learning for Real World Application', semester: 4, credits: 4 },
  { code: 'BPCC4003', name: 'Cloud Computing Architecture', semester: 4, credits: 4 },
  { code: 'BPCC4004', name: 'Core Java', semester: 4, credits: 4 },
  { code: 'BPCC4005', name: 'Python Data Science Libraries and ML Algorithms', semester: 4, credits: 4 },
  { code: 'BHSS4006', name: 'Universal Human Values-I', semester: 4, credits: 2 },

  // V SEMESTER
  { code: 'BPCC5001', name: 'Application of Deep Learning & Neural Network', semester: 5, credits: 4 },
  { code: 'BPEC5002', name: 'Professional Elective I (AI / Data Science / Cyber Security)', semester: 5, credits: 3 },
  { code: 'BPCC5003', name: 'Computer Vision', semester: 5, credits: 4 },
  { code: 'BAEC5004', name: 'Cybersecurity fundamentals', semester: 5, credits: 3 },
  { code: 'BMPR5005', name: 'Minor Project 1', semester: 5, credits: 3 },
  { code: 'BHSS5006', name: 'Indian Knowledge System', semester: 5, credits: 2 },

  // VI SEMESTER
  { code: 'BPCC6001', name: 'Compiler Design', semester: 6, credits: 4 },
  { code: 'BOEC6002', name: 'Project Management & Entrepreneurship', semester: 6, credits: 3 },
  { code: 'BPEC6003', name: 'Large Language Models', semester: 6, credits: 4 },
  { code: 'BHSS6004', name: 'Capstone Project (Part-I)', semester: 6, credits: 3 },
  { code: 'BPCC6005', name: 'Open Elective-I (Mobile App / Blockchain / UI-UX)', semester: 6, credits: 3 },
  { code: 'BPROJ6006', name: 'Professional Elective-II (ML / Data Mining / Ethical Hacking)', semester: 6, credits: 3 },

  // VII SEMESTER
  { code: 'BPEC7001', name: 'Professional Elective-III (NPTEL Deep Learning / Big Data / Cyber)', semester: 7, credits: 3 },
  { code: 'BOEC7002', name: 'Open Elective-II (IoT / Cloud / DevOps)', semester: 7, credits: 3 },
  { code: 'BPROJ7003', name: 'Capstone Project (Part-II)', semester: 7, credits: 6 },

  // VIII SEMESTER
  { code: 'BINT8001', name: 'Industry / Research Lab Internship', semester: 8, credits: 10 },
  { code: 'BPEC8002', name: 'Professional Elective-IV (GenAI & LLMs / Advanced Analytics)', semester: 8, credits: 3 },
];

/**
 * Builds full courses list mapped to both B.Tech CSE and B.Tech AIML (Proxima EduTech)
 */
export function buildRoadmapCourses(): Course[] {
  const result: Course[] = [];

  // B.Tech CSE mapping
  OFFICIAL_YSET_CURRICULUM_ROADMAP.forEach((item, index) => {
    // Initial lead teachers assigned to 3rd & 4th sem core subjects
    let facId: string | undefined = undefined;
    let facName: string | undefined = undefined;

    if (item.code === 'BPCC3001' || item.code === 'BPCC3004') {
      facId = 'user-fac-1';
      facName = 'Dr. Prabhakara B. K';
    } else if (item.code === 'BPCC3003' || item.code === 'BPCC3005') {
      facId = 'user-fac-2';
      facName = 'Prof. Rohit Shenoy';
    }

    result.push({
      id: `course-cse-${index + 1}`,
      code: item.code,
      name: item.name,
      department_id: 'dept-cse',
      department_code: 'B.Tech CSE',
      semester: item.semester,
      credits: item.credits,
      assigned_faculty_id: facId,
      assigned_faculty_name: facName,
      created_at: '2024-01-01T00:00:00Z',
    });
  });

  // B.Tech AIML mapping
  OFFICIAL_YSET_CURRICULUM_ROADMAP.forEach((item, index) => {
    let facId: string | undefined = undefined;
    let facName: string | undefined = undefined;

    if (item.code === 'BPCC3005' || item.code === 'BPCC4002' || item.code === 'BPCC5001') {
      facId = 'user-fac-2';
      facName = 'Prof. Rohit Shenoy';
    } else if (item.code === 'BPCC3001' || item.code === 'BPCC3003') {
      facId = 'user-fac-1';
      facName = 'Dr. Prabhakara B. K';
    }

    result.push({
      id: `course-aiml-${index + 1}`,
      code: `${item.code}-AI`,
      name: item.name,
      department_id: 'dept-aiml',
      department_code: 'B.Tech AIML',
      semester: item.semester,
      credits: item.credits,
      assigned_faculty_id: facId,
      assigned_faculty_name: facName,
      created_at: '2024-01-01T00:00:00Z',
    });
  });

  return result;
}
