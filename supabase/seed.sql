-- Class Track: Production Seed Data
-- 1. Profiles (Institutional Governance: 1. Dean, 2. HOD Sub-Admin, 3. Program Manager)
INSERT INTO profiles (id, email, full_name, role, usn_faculty_id, department_id, phone) VALUES
-- 1. Dean (Head of Institution)
('22222222-2222-2222-2222-222222222001', 'deanengg@yenepoya.edu.in', 'Dr. R. G. D''Souza (Dean)', 'dean', 'YSET-DEAN-01', NULL, '+91 9845012345'),

-- 2. HOD (Sub-Admin after Dean)
('22222222-2222-2222-2222-222222222002', 'hodengg@yenepoya.edu.in', 'Dr. Prabhakara B. K (HOD - CSE / Sub-Admin)', 'sub_admin', 'YSET-HOD-CSE', NULL, '+91 9845023456'),

-- 3. Program Manager (Leading Role)
('22222222-2222-2222-2222-222222222010', 'yashwinvshettighar@yenepoya.edu.in', 'Mr. Yashwin V Shettighar (Program Manager)', 'program_manager', 'PRX-PM-01', NULL, '+91 9845099999')
ON CONFLICT (id) DO NOTHING;

-- Clean Production State: Departments, Courses, Sections, Enrollments, Classes, and Academic Calendar are empty, ready for real onboarding.
