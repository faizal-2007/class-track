-- Production Seed for Yenepoya School of Engineering & Technology (YSET)
-- EduTech Partner: Proxima (Offering B.Tech CSE & B.Tech AIML)
-- Institutional Leadership: Dean, HOD (Sub-Admin), Program Manager
-- Ready for real faculty & student data import

-- 1. Departments / Programs (Proxima EduTech)
INSERT INTO departments (id, code, name) VALUES
('11111111-1111-1111-1111-111111111101', 'B.Tech CSE', 'Computer Science & Engineering (Proxima EduTech)'),
('11111111-1111-1111-1111-111111111102', 'B.Tech AIML', 'Artificial Intelligence & Machine Learning (Proxima EduTech)')
ON CONFLICT (id) DO NOTHING;

-- 2. Profiles (Institutional Governance: 1. Dean, 2. HOD Sub-Admin, 3. Program Manager)
INSERT INTO profiles (id, email, full_name, role, usn_faculty_id, department_id, phone) VALUES
-- 1. Dean (Head of Institution)
('22222222-2222-2222-2222-222222222001', 'admin@yenepoya.edu.in', 'Dr. R. G. D''Souza (Dean)', 'dean', 'YSET-DEAN-01', '11111111-1111-1111-1111-111111111101', '+91 9845012345'),

-- 2. HOD (Sub-Admin after Dean)
('22222222-2222-2222-2222-222222222002', 'dr.prabhakara@yenepoya.edu.in', 'Dr. Prabhakara B. K (HOD - CSE / Sub-Admin)', 'sub_admin', 'YSET-HOD-CSE', '11111111-1111-1111-1111-111111111101', '+91 9845023456'),

-- 3. Program Manager (Leading Role: Proxima EduTech)
('22222222-2222-2222-2222-222222222010', 'yashwin.shettighar@proxima.edu.in', 'Mr. Yashwin V Shettighar (Program Manager - Proxima)', 'program_manager', 'PRX-PM-01', '11111111-1111-1111-1111-111111111101', '+91 9845099999')
ON CONFLICT (id) DO NOTHING;

-- 3. Courses (Official 8-Semester Curriculum Roadmap for Proxima EduTech - CSE & AIML)
-- Ready for real faculty assignment by Program Manager
INSERT INTO courses (id, code, name, department_id, semester, credits, assigned_faculty_id) VALUES
-- Semester 1
('44444444-4444-4444-4444-000000000101', 'BAEC1008A', 'Communicative English', '11111111-1111-1111-1111-111111111101', 1, 3, NULL),
('44444444-4444-4444-4444-000000000102', 'BMAT1001', 'Computational Mathematics - I', '11111111-1111-1111-1111-111111111101', 1, 4, NULL),
('44444444-4444-4444-4444-000000000103', 'BPHY1002', 'Engineering Physics', '11111111-1111-1111-1111-111111111101', 1, 4, NULL),
('44444444-4444-4444-4444-000000000104', 'BETC1004', 'Introduction to Computer Programming - OOPs - Core Python', '11111111-1111-1111-1111-111111111101', 1, 4, NULL),
('44444444-4444-4444-4444-000000000105', 'BAEC1005', 'Design Thinking - Practitioner''s perspective', '11111111-1111-1111-1111-111111111101', 1, 3, NULL),
('44444444-4444-4444-4444-000000000106', 'BPLC1003', 'Problem Solving and Programming', '11111111-1111-1111-1111-111111111101', 1, 4, NULL),
('44444444-4444-4444-4444-000000000107', 'BMNC1007', 'Constitution of India', '11111111-1111-1111-1111-111111111101', 1, 2, NULL),

-- Semester 2
('44444444-4444-4444-4444-000000000201', 'BPLC2003', 'Data Transformation with SQL', '11111111-1111-1111-1111-111111111101', 2, 4, NULL),
('44444444-4444-4444-4444-000000000202', 'BETC2004', 'Data structures and Algorithms', '11111111-1111-1111-1111-111111111101', 2, 4, NULL),
('44444444-4444-4444-4444-000000000203', 'BMAT2001', 'Data Analysis using Excel', '11111111-1111-1111-1111-111111111101', 2, 3, NULL),
('44444444-4444-4444-4444-000000000204', 'BCHE2002', 'Material Chemistry for Computing Systems', '11111111-1111-1111-1111-111111111101', 2, 4, NULL),
('44444444-4444-4444-4444-000000000205', 'BESC2005', 'Electronics for CSE', '11111111-1111-1111-1111-111111111101', 2, 4, NULL),
('44444444-4444-4444-4444-000000000206', 'BMNC2006', 'Environmental Science', '11111111-1111-1111-1111-111111111101', 2, 2, NULL),
('44444444-4444-4444-4444-000000000207', 'BAEC2008B', 'Professional Writing Skills in English', '11111111-1111-1111-1111-111111111101', 2, 3, NULL),

-- Semester 3
('44444444-4444-4444-4444-000000000301', 'BPCC3001', 'Database Management Systems', '11111111-1111-1111-1111-111111111101', 3, 4, NULL),
('44444444-4444-4444-4444-000000000302', 'BESC3002', 'Mathematics for Data Science', '11111111-1111-1111-1111-111111111101', 3, 4, NULL),
('44444444-4444-4444-4444-000000000303', 'BPCC3003', 'Computer Networks', '11111111-1111-1111-1111-111111111101', 3, 4, NULL),
('44444444-4444-4444-4444-000000000304', 'BPCC3004', 'Software Engineering', '11111111-1111-1111-1111-111111111101', 3, 4, NULL),
('44444444-4444-4444-4444-000000000305', 'BPCC3005', 'Artificial Intelligence for Real World Application', '11111111-1111-1111-1111-111111111101', 3, 4, NULL),
('44444444-4444-4444-4444-000000000306', 'BAEC3006', 'Fundamentals of Web Development', '11111111-1111-1111-1111-111111111101', 3, 3, NULL),

-- Semester 4
('44444444-4444-4444-4444-000000000401', 'BPCC4001', 'Theory of Computation', '11111111-1111-1111-1111-111111111101', 4, 4, NULL),
('44444444-4444-4444-4444-000000000402', 'Machine Learning for Real World Application', '11111111-1111-1111-1111-111111111101', 4, 4, NULL),
('44444444-4444-4444-4444-000000000403', 'BPCC4003', 'Cloud Computing Architecture', '11111111-1111-1111-1111-111111111101', 4, 4, NULL),
('44444444-4444-4444-4444-000000000404', 'BPCC4004', 'Core Java', '11111111-1111-1111-1111-111111111101', 4, 4, NULL),
('44444444-4444-4444-4444-000000000405', 'BPCC4005', 'Python Data Science Libraries and ML Algorithms', '11111111-1111-1111-1111-111111111101', 4, 4, NULL),
('44444444-4444-4444-4444-000000000406', 'BHSS4006', 'Universal Human Values-I', '11111111-1111-1111-1111-111111111101', 4, 2, NULL),

-- B.Tech AIML Specific Track Offerings
('44444444-4444-4444-4444-000000000307', 'BPCC3005-AI', 'Artificial Intelligence for Real World Application (AIML)', '11111111-1111-1111-1111-111111111102', 3, 4, NULL),
('44444444-4444-4444-4444-000000000308', 'BPCC3001-AI', 'Database Management Systems (AIML)', '11111111-1111-1111-1111-111111111102', 3, 4, NULL)
ON CONFLICT (id) DO NOTHING;

-- 4. Academic Calendar
INSERT INTO academic_calendar (title, type, start_date, end_date, description) VALUES
('Odd Semester Academic Commencement', 'semester_boundary', '2025-09-01', '2025-09-01', 'Official commencement of academic sessions for B.Tech CSE & B.Tech AIML (Proxima EduTech).'),
('Internal Assessment I', 'exam', '2025-10-20', '2025-10-25', 'First continuous internal evaluation test for all engineering branches.'),
('Yenepoya INVICTUS Tech Symposium', 'event', '2025-11-14', '2025-11-15', 'Annual National level technical symposium & hackathon in collaboration with Proxima.'),
('Semester End Theory Examinations', 'exam', '2026-01-05', '2026-01-23', 'Final university semester end examinations.');