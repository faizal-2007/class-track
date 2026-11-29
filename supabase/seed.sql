-- Class Track: Production Seed Data
-- 1. Departments (Official Academic Programs with EduTech Partner Proxima)
INSERT INTO departments (id, code, name) VALUES
('11111111-1111-1111-1111-111111111101', 'B.Tech CSE', 'Computer Science & Engineering (Proxima EduTech)'),
('11111111-1111-1111-1111-111111111102', 'B.Tech AIML', 'Artificial Intelligence & Machine Learning (Proxima EduTech)')
ON CONFLICT (id) DO NOTHING;

-- 2. Profiles (Institutional Governance: 1. Dean, 2. HOD Sub-Admin, 3. Program Manager)
INSERT INTO profiles (id, email, full_name, role, usn_faculty_id, department_id, phone) VALUES
-- 1. Dean (Head of Institution)
('22222222-2222-2222-2222-222222222001', 'deanengg@yenepoya.edu.in', 'Dr. R. G. D''Souza (Dean)', 'dean', 'YSET-DEAN-01', '11111111-1111-1111-1111-111111111101', '+91 9845012345'),

-- 2. HOD (Sub-Admin after Dean)
('22222222-2222-2222-2222-222222222002', 'hodengg@yenepoya.edu.in', 'Dr. Prabhakara B. K (HOD - CSE / Sub-Admin)', 'sub_admin', 'YSET-HOD-CSE', '11111111-1111-1111-1111-111111111101', '+91 9845023456'),

-- 3. Program Manager (Leading Role: Proxima EduTech)
('22222222-2222-2222-2222-222222222010', 'yashwinvshettighar@yenepoya.edu.in', 'Mr. Yashwin V Shettighar (Program Manager - Proxima)', 'program_manager', 'PRX-PM-01', '11111111-1111-1111-1111-111111111101', '+91 9845099999')
ON CONFLICT (id) DO NOTHING;

-- Clean Production State: Courses, Sections, Enrollments, Classes, and Academic Calendar are empty, ready for real onboarding.
