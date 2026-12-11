-- ============================================
-- EDUVATE Seed Data (synthetic only)
-- Run after schema.sql
-- Test accounts:
--   Admin:   admin@eduvate.edu / Admin@123
--   Student: student01@test.edu / Student@123 (example scenario)
-- ============================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DELETE FROM practice_attempts;
DELETE FROM practice_questions;
DELETE FROM ai_feedback_logs;
DELETE FROM scores;
DELETE FROM assessments;
DELETE FROM subjects;
DELETE FROM users;

-- bcrypt hashes generated with bcryptjs (10 rounds)
-- admin@eduvate.edu -> Admin@123
-- all student*@test.edu -> Student@123
INSERT INTO users (id, email, password_hash, full_name, role) VALUES
(1,  'admin@eduvate.edu',    '$2a$10$pPlk3YnHFAM2e7tSYXIKfO2P2UNyShCwNGTYC6glizQF2yLEqzyc.', 'System Admin', 'admin'),
(2,  'student01@test.edu',   '$2a$10$u1H7iqz97DtB4DIHWAkNw.b7yraTa6D2Tq2mH..SPFxrcuc3a6Aai', 'Alice Johnson', 'student'),
(3,  'student02@test.edu',   '$2a$10$u1H7iqz97DtB4DIHWAkNw.b7yraTa6D2Tq2mH..SPFxrcuc3a6Aai', 'Bob Martinez', 'student'),
(4,  'student03@test.edu',   '$2a$10$u1H7iqz97DtB4DIHWAkNw.b7yraTa6D2Tq2mH..SPFxrcuc3a6Aai', 'Carla Okafor', 'student'),
(5,  'student04@test.edu',   '$2a$10$u1H7iqz97DtB4DIHWAkNw.b7yraTa6D2Tq2mH..SPFxrcuc3a6Aai', 'David Kim', 'student'),
(6,  'student05@test.edu',   '$2a$10$u1H7iqz97DtB4DIHWAkNw.b7yraTa6D2Tq2mH..SPFxrcuc3a6Aai', 'Elena Garcia', 'student'),
(7,  'student06@test.edu',   '$2a$10$u1H7iqz97DtB4DIHWAkNw.b7yraTa6D2Tq2mH..SPFxrcuc3a6Aai', 'Frank Lewis', 'student'),
(8,  'student07@test.edu',   '$2a$10$u1H7iqz97DtB4DIHWAkNw.b7yraTa6D2Tq2mH..SPFxrcuc3a6Aai', 'Grace Wang', 'student'),
(9,  'student08@test.edu',   '$2a$10$u1H7iqz97DtB4DIHWAkNw.b7yraTa6D2Tq2mH..SPFxrcuc3a6Aai', 'Henry Thompson', 'student'),
(10, 'student09@test.edu',   '$2a$10$u1H7iqz97DtB4DIHWAkNw.b7yraTa6D2Tq2mH..SPFxrcuc3a6Aai', 'Ivy Patel', 'student'),
(11, 'student10@test.edu',   '$2a$10$u1H7iqz97DtB4DIHWAkNw.b7yraTa6D2Tq2mH..SPFxrcuc3a6Aai', 'Jack Morales', 'student');

INSERT INTO subjects (id, name, code, description) VALUES
(1, 'Mathematics', 'MATH', 'Algebra, calculus, and geometry'),
(2, 'English Language', 'ENG', 'Literature, composition, and grammar'),
(3, 'Physics', 'PHY', 'Mechanics, thermodynamics, and optics'),
(4, 'Chemistry', 'CHM', 'Organic, inorganic, and physical chemistry'),
(5, 'Biology', 'BIO', 'Cell biology, genetics, and ecology'),
(6, 'History', 'HST', 'World and modern history');

INSERT INTO assessments (id, subject_id, title, max_score, weight, assessed_at) VALUES
(1, 1, 'Algebra Midterm', 80.00, 1.00, '2024-11-15'),
(2, 1, 'Calculus Quiz', 50.00, 0.50, '2024-11-20'),
(3, 1, 'Geometry Test', 100.00, 1.50, '2024-12-02'),
(4, 2, 'Literature Analysis', 100.00, 1.00, '2024-11-12'),
(5, 2, 'Essay Writing', 80.00, 1.00, '2024-11-25'),
(6, 2, 'Grammar Proficiency', 40.00, 0.50, '2024-12-01'),
(7, 3, 'Mechanics Quiz', 40.00, 1.00, '2024-11-10'),
(8, 3, 'Thermodynamics Lab', 60.00, 1.50, '2024-11-18'),
(9, 3, 'Optics Practical', 50.00, 1.00, '2024-12-05'),
(10, 4, 'Organic Chemistry Test', 80.00, 1.00, '2024-11-08'),
(11, 4, 'Periodic Trends Quiz', 25.00, 0.50, '2024-11-22'),
(12, 4, 'Chemical Equations Practical', 50.00, 1.00, '2024-12-03'),
(13, 5, 'Cell Biology Exam', 100.00, 1.00, '2024-11-05'),
(14, 5, 'Genetics Assignment', 50.00, 0.50, '2024-11-19'),
(15, 5, 'Ecology Field Report', 80.00, 1.00, '2024-12-04'),
(16, 6, 'World War II Essay', 100.00, 1.00, '2024-11-14'),
(17, 6, 'Cold War Timeline', 50.00, 0.50, '2024-11-27'),
(18, 6, 'Modern Era Debate', 60.00, 1.00, '2024-12-06');

-- Example scenario (Alice Johnson, student01@test.edu)
-- Mathematics: 35%, English Language: 78%, Physics: 42%, Chemistry: 65%, Biology: 85%
-- Overall average: 61%. Flagged (<50%): Mathematics, Physics.
INSERT INTO scores (student_id, assessment_id, score) VALUES
(2, 1, 28.00), (2, 2, 17.50), (2, 3, 35.00),
(2, 4, 78.00), (2, 5, 62.40), (2, 6, 31.20),
(2, 7, 16.80), (2, 8, 25.20), (2, 9, 21.00),
(2, 10, 52.00), (2, 11, 16.25), (2, 12, 32.50),
(2, 13, 85.00), (2, 14, 42.50), (2, 15, 68.00),
(2, 16, 70.00), (2, 17, 35.00), (2, 18, 42.00);

-- Other students (synthetic, varied)
INSERT INTO scores (student_id, assessment_id, score) VALUES
(3,1,45),(3,2,35),(3,3,60),(3,4,85),(3,5,50),(3,6,30),(3,7,28),(3,8,40),(3,9,35),(3,10,60),(3,11,20),(3,12,40),(3,13,95),(3,14,45),(3,15,70),(3,16,75),(3,17,38),(3,18,45),
(4,1,30),(4,2,25),(4,3,45),(4,4,70),(4,5,55),(4,6,25),(4,7,15),(4,8,30),(4,9,20),(4,10,45),(4,11,15),(4,12,30),(4,13,70),(4,14,35),(4,15,55),(4,16,60),(4,17,30),(4,18,36),
(5,1,52),(5,2,40),(5,3,65),(5,4,65),(5,5,50),(5,6,35),(5,7,30),(5,8,42),(5,9,38),(5,10,55),(5,11,20),(5,12,38),(5,13,75),(5,14,40),(5,15,62),(5,16,68),(5,17,34),(5,18,40),
(6,1,60),(6,2,50),(6,3,70),(6,4,40),(6,5,30),(6,6,18),(6,7,38),(6,8,50),(6,9,45),(6,10,70),(6,11,25),(6,12,45),(6,13,80),(6,14,30),(6,15,50),(6,16,55),(6,17,28),(6,18,33),
(7,1,20),(7,2,15),(7,3,25),(7,4,35),(7,5,30),(7,6,18),(7,7,12),(7,8,18),(7,9,15),(7,10,30),(7,11,10),(7,12,18),(7,13,25),(7,14,18),(7,15,22),(7,16,40),(7,17,20),(7,18,24),
(8,1,72),(8,2,45),(8,3,90),(8,4,88),(8,5,72),(8,6,36),(8,7,34),(8,8,54),(8,9,45),(8,10,72),(8,11,22),(8,12,45),(8,13,92),(8,14,46),(8,15,72),(8,16,85),(8,17,42),(8,18,50),
(9,1,48),(9,2,30),(9,3,60),(9,4,60),(9,5,48),(9,6,24),(9,7,24),(9,8,36),(9,9,30),(9,10,48),(9,11,15),(9,12,30),(9,13,60),(9,14,30),(9,15,48),(9,16,58),(9,17,29),(9,18,35),
(10,1,40),(10,2,25),(10,3,50),(10,4,90),(10,5,72),(10,6,36),(10,7,20),(10,8,30),(10,9,25),(10,10,64),(10,11,20),(10,12,40),(10,13,88),(10,14,44),(10,15,70),(10,16,78),(10,17,39),(10,18,46),
(11,1,56),(11,2,35),(11,3,70),(11,4,75),(11,5,60),(11,6,30),(11,7,28),(11,8,42),(11,9,35),(11,10,56),(11,11,18),(11,12,35),(11,13,72),(11,14,36),(11,15,58),(11,16,66),(11,17,33),(11,18,39);

SET FOREIGN_KEY_CHECKS = 1;
