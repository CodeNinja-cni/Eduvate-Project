const db = require('./database');

const ADMIN_HASH = '$2a$10$pPlk3YnHFAM2e7tSYXIKfO2P2UNyShCwNGTYC6glizQF2yLEqzyc.';
const STUDENT_HASH = '$2a$10$u1H7iqz97DtB4DIHWAkNw.b7yraTa6D2Tq2mH..SPFxrcuc3a6Aai';

const users = [
  { email: 'admin@eduvate.edu', name: 'System Admin', role: 'admin', passwordHash: ADMIN_HASH },
  { email: 'student01@test.edu', name: 'Alice Johnson', role: 'student', passwordHash: STUDENT_HASH },
  { email: 'student02@test.edu', name: 'Bob Martinez', role: 'student', passwordHash: STUDENT_HASH },
  { email: 'student03@test.edu', name: 'Carla Okafor', role: 'student', passwordHash: STUDENT_HASH },
  { email: 'student04@test.edu', name: 'David Kim', role: 'student', passwordHash: STUDENT_HASH },
  { email: 'student05@test.edu', name: 'Elena Garcia', role: 'student', passwordHash: STUDENT_HASH },
  { email: 'student06@test.edu', name: 'Frank Lewis', role: 'student', passwordHash: STUDENT_HASH },
  { email: 'student07@test.edu', name: 'Grace Wang', role: 'student', passwordHash: STUDENT_HASH },
  { email: 'student08@test.edu', name: 'Henry Thompson', role: 'student', passwordHash: STUDENT_HASH },
  { email: 'student09@test.edu', name: 'Ivy Patel', role: 'student', passwordHash: STUDENT_HASH },
  { email: 'student10@test.edu', name: 'Jack Morales', role: 'student', passwordHash: STUDENT_HASH },
];

const subjects = [
  { name: 'Mathematics', code: 'MATH', description: 'Algebra, calculus, and geometry' },
  { name: 'English Language', code: 'ENG', description: 'Literature, composition, and grammar' },
  { name: 'Physics', code: 'PHY', description: 'Mechanics, thermodynamics, and optics' },
  { name: 'Chemistry', code: 'CHM', description: 'Organic, inorganic, and physical chemistry' },
  { name: 'Biology', code: 'BIO', description: 'Cell biology, genetics, and ecology' },
  { name: 'History', code: 'HST', description: 'World and modern history' },
];

// Score arrays below use this same assessment order.
const assessments = [
  { subjectCode: 'MATH', title: 'Algebra Midterm', maxScore: 80, weight: 1.00, assessedAt: '2024-11-15' },
  { subjectCode: 'MATH', title: 'Calculus Quiz', maxScore: 50, weight: 0.50, assessedAt: '2024-11-20' },
  { subjectCode: 'MATH', title: 'Geometry Test', maxScore: 100, weight: 1.50, assessedAt: '2024-12-02' },
  { subjectCode: 'ENG', title: 'Literature Analysis', maxScore: 100, weight: 1.00, assessedAt: '2024-11-12' },
  { subjectCode: 'ENG', title: 'Essay Writing', maxScore: 80, weight: 1.00, assessedAt: '2024-11-25' },
  { subjectCode: 'ENG', title: 'Grammar Proficiency', maxScore: 40, weight: 0.50, assessedAt: '2024-12-01' },
  { subjectCode: 'PHY', title: 'Mechanics Quiz', maxScore: 40, weight: 1.00, assessedAt: '2024-11-10' },
  { subjectCode: 'PHY', title: 'Thermodynamics Lab', maxScore: 60, weight: 1.50, assessedAt: '2024-11-18' },
  { subjectCode: 'PHY', title: 'Optics Practical', maxScore: 50, weight: 1.00, assessedAt: '2024-12-05' },
  { subjectCode: 'CHM', title: 'Organic Chemistry Test', maxScore: 80, weight: 1.00, assessedAt: '2024-11-08' },
  { subjectCode: 'CHM', title: 'Periodic Trends Quiz', maxScore: 25, weight: 0.50, assessedAt: '2024-11-22' },
  { subjectCode: 'CHM', title: 'Chemical Equations Practical', maxScore: 50, weight: 1.00, assessedAt: '2024-12-03' },
  { subjectCode: 'BIO', title: 'Cell Biology Exam', maxScore: 100, weight: 1.00, assessedAt: '2024-11-05' },
  { subjectCode: 'BIO', title: 'Genetics Assignment', maxScore: 50, weight: 0.50, assessedAt: '2024-11-19' },
  { subjectCode: 'BIO', title: 'Ecology Field Report', maxScore: 80, weight: 1.00, assessedAt: '2024-12-04' },
  { subjectCode: 'HST', title: 'World War II Essay', maxScore: 100, weight: 1.00, assessedAt: '2024-11-14' },
  { subjectCode: 'HST', title: 'Cold War Timeline', maxScore: 50, weight: 0.50, assessedAt: '2024-11-27' },
  { subjectCode: 'HST', title: 'Modern Era Debate', maxScore: 60, weight: 1.00, assessedAt: '2024-12-06' },
];

const scoresByEmail = {
  'student01@test.edu': [28, 17.5, 35, 78, 62.4, 31.2, 16.8, 25.2, 21, 52, 16.25, 32.5, 85, 42.5, 68, 70, 35, 42],
  'student02@test.edu': [45, 35, 60, 85, 50, 30, 28, 40, 35, 60, 20, 40, 95, 45, 70, 75, 38, 45],
  'student03@test.edu': [30, 25, 45, 70, 55, 25, 15, 30, 20, 45, 15, 30, 70, 45, 55, 60, 30, 36],
  'student04@test.edu': [52, 40, 65, 65, 50, 35, 30, 42, 39, 60, 15, 38, 75, 40, 62, 75, 38, 40],
  'student05@test.edu': [60, 50, 70, 40, 30, 18, 38, 50, 30, 70, 25, 45, 80, 40, 55, 65, 28, 33],
  'student06@test.edu': [20, 15, 25, 35, 25, 12, 12, 18, 10, 30, 12, 18, 15, 25, 22, 16, 20, 24],
  'student07@test.edu': [72, 45, 90, 88, 72, 36, 54, 54, 45, 72, 22, 45, 92, 46, 72, 85, 42, 50],
  'student08@test.edu': [48, 30, 60, 60, 45, 48, 39, 36, 30, 48, 24, 36, 60, 40, 60, 58, 48, 36],
  'student09@test.edu': [40, 25, 50, 90, 72, 36, 20, 30, 25, 64, 20, 30, 88, 44, 70, 78, 39, 46],
  'student10@test.edu': [56, 35, 70, 75, 60, 30, 28, 42, 35, 70, 25, 40, 56, 47, 58, 66, 37, 39],
};

async function ensureDemoData() {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const studentIds = new Map();
    for (const user of users) {
      await connection.query(
        'INSERT IGNORE INTO users (email, password_hash, full_name, role) VALUES (?, ?, ?, ?)',
        [user.email, user.passwordHash, user.name, user.role]
      );
      const [rows] = await connection.query('SELECT id, role FROM users WHERE email = ?', [user.email]);
      if (!rows[0]) throw new Error(`Unable to create demo user: ${user.email}`);
      if (rows[0].role === 'student') studentIds.set(user.email, rows[0].id);
    }

    const subjectIds = new Map();
    for (const subject of subjects) {
      await connection.query(
        'INSERT IGNORE INTO subjects (name, code, description) VALUES (?, ?, ?)',
        [subject.name, subject.code, subject.description]
      );
      const [rows] = await connection.query(
        'SELECT id FROM subjects WHERE code = ? OR name = ? LIMIT 1',
        [subject.code, subject.name]
      );
      if (!rows[0]) throw new Error(`Unable to create demo subject: ${subject.code}`);
      subjectIds.set(subject.code, rows[0].id);
    }

    const assessmentIds = [];
    for (const assessment of assessments) {
      const subjectId = subjectIds.get(assessment.subjectCode);
      const [existing] = await connection.query(
        'SELECT id FROM assessments WHERE subject_id = ? AND title = ? AND assessed_at = ? LIMIT 1',
        [subjectId, assessment.title, assessment.assessedAt]
      );

      let assessmentId = existing[0]?.id;
      if (!assessmentId) {
        const [result] = await connection.query(
          'INSERT INTO assessments (subject_id, title, max_score, weight, assessed_at) VALUES (?, ?, ?, ?, ?)',
          [subjectId, assessment.title, assessment.maxScore, assessment.weight, assessment.assessedAt]
        );
        assessmentId = result.insertId;
      }
      assessmentIds.push(assessmentId);
    }

    for (const [email, scores] of Object.entries(scoresByEmail)) {
      const studentId = studentIds.get(email);
      if (!studentId) continue;

      for (const [index, score] of scores.entries()) {
        await connection.query(
          'INSERT IGNORE INTO scores (student_id, assessment_id, score) VALUES (?, ?, ?)',
          [studentId, assessmentIds[index], score]
        );
      }
    }

    await connection.commit();
    console.log(`✓ Demo accounts and dashboard data ready (${studentIds.size} students, ${assessmentIds.length} assessments)`);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = { ensureDemoData };
