const db = require('../config/database');

const PASS_THRESHOLD = 50;

async function getStudentSubjectAverages(studentId) {
  return db.all(
    `SELECT s.id AS subject_id, s.name AS subject_name, s.code AS subject_code,
            COUNT(sc.id) AS assessment_count,
            ROUND(AVG(sc.score / a.max_score * 100), 2) AS average_percentage
     FROM scores sc
     JOIN assessments a ON a.id = sc.assessment_id
     JOIN subjects s ON s.id = a.subject_id
     WHERE sc.student_id = ?
     GROUP BY s.id, s.name, s.code
     ORDER BY s.name`,
    [studentId]
  );
}

async function getStudentScores(studentId) {
  return db.all(
    `SELECT sc.id, sc.score, sc.submitted_at,
            a.id AS assessment_id, a.title AS assessment_title, a.max_score, a.assessed_at,
            s.id AS subject_id, s.name AS subject_name, s.code AS subject_code,
            ROUND((sc.score / a.max_score) * 100, 2) AS percentage
     FROM scores sc
     JOIN assessments a ON a.id = sc.assessment_id
     JOIN subjects s ON s.id = a.subject_id
     WHERE sc.student_id = ?
     ORDER BY a.assessed_at DESC, s.name ASC`,
    [studentId]
  );
}

async function getStudentDashboard(studentId) {
  const [student, subjectAverages, scores] = await Promise.all([
    db.get('SELECT id, full_name, email, role FROM users WHERE id = ? AND role = ?', [studentId, 'student']),
    getStudentSubjectAverages(studentId),
    getStudentScores(studentId),
  ]);
  if (!student) return null;

  const overallAverage = subjectAverages.length
    ? round2(subjectAverages.reduce((sum, s) => sum + Number(s.average_percentage), 0) / subjectAverages.length)
    : 0;
  const weakSubjects = subjectAverages.filter((s) => Number(s.average_percentage) < PASS_THRESHOLD);
  const strongSubjects = subjectAverages.filter((s) => Number(s.average_percentage) >= PASS_THRESHOLD);

  // Trend: average per assessment date (across subjects taken that day)
  const trendMap = new Map();
  for (const row of scores) {
    const key = String(row.assessed_at).slice(0, 10);
    const arr = trendMap.get(key) || [];
    arr.push(Number(row.percentage));
    trendMap.set(key, arr);
  }
  const trend = Array.from(trendMap.entries())
    .map(([date, vals]) => ({ date, average: round2(vals.reduce((a, b) => a + b, 0) / vals.length) }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    student: { id: student.id, name: student.full_name, email: student.email },
    subjectAverages: subjectAverages.map((s) => ({
      ...s,
      average_percentage: Number(s.average_percentage),
      status: Number(s.average_percentage) < PASS_THRESHOLD ? 'needs_support' : 'on_track',
    })),
    scores,
    overallAverage,
    totalAssessments: scores.length,
    weakSubjects: weakSubjects.map((s) => s.subject_name),
    strongSubjects: strongSubjects.map((s) => s.subject_name),
    passThreshold: PASS_THRESHOLD,
    trend,
  };
}

async function getAdminOverview() {
  const [counts, subjectAverages, flagged, recentScores] = await Promise.all([
    db.get(`SELECT
      (SELECT COUNT(*) FROM users WHERE role='student') AS students,
      (SELECT COUNT(*) FROM subjects) AS subjects,
      (SELECT COUNT(*) FROM assessments) AS assessments,
      (SELECT COUNT(*) FROM scores) AS scores`),
    db.all(`SELECT s.id AS subject_id, s.name AS subject_name, s.code AS subject_code,
                   ROUND(AVG(sc.score / a.max_score * 100), 2) AS class_average,
                   COUNT(DISTINCT sc.student_id) AS student_count
            FROM subjects s
            LEFT JOIN assessments a ON a.subject_id = s.id
            LEFT JOIN scores sc ON sc.assessment_id = a.id
            GROUP BY s.id, s.name, s.code
            ORDER BY s.name`),
    db.all(`SELECT u.id AS student_id, u.full_name, u.email,
                   ROUND(AVG(subj.avg_pct), 2) AS overall_average,
                   GROUP_CONCAT(CASE WHEN subj.avg_pct < ${PASS_THRESHOLD} THEN subj.subject_name END ORDER BY subj.subject_name SEPARATOR ', ') AS flagged_subjects
            FROM users u
            JOIN (
              SELECT sc.student_id, s.name AS subject_name, AVG(sc.score / a.max_score * 100) AS avg_pct
              FROM scores sc
              JOIN assessments a ON a.id = sc.assessment_id
              JOIN subjects s ON s.id = a.subject_id
              GROUP BY sc.student_id, s.id, s.name
            ) subj ON subj.student_id = u.id
            WHERE u.role = 'student'
            GROUP BY u.id, u.full_name, u.email
            HAVING overall_average < ${PASS_THRESHOLD} OR flagged_subjects IS NOT NULL
            ORDER BY overall_average ASC`),
    db.all(`SELECT sc.id, u.full_name AS student_name, u.email AS student_email,
                   s.name AS subject_name, a.title AS assessment_title,
                   sc.score, a.max_score, ROUND((sc.score/a.max_score)*100,2) AS percentage, a.assessed_at
            FROM scores sc
            JOIN users u ON u.id = sc.student_id
            JOIN assessments a ON a.id = sc.assessment_id
            JOIN subjects s ON s.id = a.subject_id
            ORDER BY sc.submitted_at DESC LIMIT 20`),
  ]);

  const studentAverages = await db.all(
    `SELECT u.id AS student_id, u.full_name, u.email,
            ROUND(AVG(subj.avg_pct), 2) AS overall_average
     FROM users u
     LEFT JOIN (
       SELECT sc.student_id, AVG(sc.score / a.max_score * 100) AS avg_pct
       FROM scores sc JOIN assessments a ON a.id = sc.assessment_id
       GROUP BY sc.student_id, a.subject_id
     ) subj ON subj.student_id = u.id
     WHERE u.role = 'student'
     GROUP BY u.id, u.full_name, u.email
     ORDER BY overall_average DESC`
  );

  return {
    counts,
    subjectAverages: subjectAverages.map((s) => ({ ...s, class_average: s.class_average == null ? null : Number(s.class_average) })),
    flaggedStudents: flagged.map((f) => ({
      ...f,
      overall_average: Number(f.overall_average),
      flagged_subjects: f.flagged_subjects ? f.flagged_subjects.split(',').map((x) => x.trim()).filter(Boolean) : [],
    })),
    studentAverages: studentAverages.map((s) => ({ ...s, overall_average: s.overall_average == null ? null : Number(s.overall_average) })),
    recentScores,
    passThreshold: PASS_THRESHOLD,
  };
}

function round2(n) { return Math.round((Number(n) + Number.EPSILON) * 100) / 100; }

module.exports = { PASS_THRESHOLD, getStudentDashboard, getStudentSubjectAverages, getStudentScores, getAdminOverview };
