const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const db = require('../config/database');

const router = express.Router();

router.use(authenticate, authorize('student'));

function runSql(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function getSql(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function allSql(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}

// GET /api/student/dashboard — overall summary
router.get('/dashboard', async (req, res) => {
  try {
    // find student record linked to this user
    const student = await getSql('SELECT id, student_number, status FROM students WHERE user_id = ?', [req.user.id]);
    if (!student) {
      return res.status(404).json({ error: 'Student record not found' });
    }

    // scores with subject names
    const scores = await allSql(
      `SELECT sc.id, sc.score, sc.max_score, sc.date_taken, sc.notes,
              s.name AS subject_name, s.code AS subject_code,
              a.title AS assessment_title, a.type AS assessment_type
       FROM scores sc
       LEFT JOIN subjects s ON sc.subject_id = s.id
       LEFT JOIN assessments a ON sc.assessment_id = a.id
       WHERE sc.student_id = ?
       ORDER BY sc.date_taken DESC`,
      [student.id]
    );

    // averages per subject
    const subjectAverages = await allSql(
      `SELECT s.name AS subject_name, s.code AS subject_code,
              AVG(sc.score) AS avg_score, MAX(sc.score) AS max_score, MIN(sc.score) AS min_score,
              COUNT(*) AS count
       FROM scores sc
       LEFT JOIN subjects s ON sc.subject_id = s.id
       WHERE sc.student_id = ?
       GROUP BY sc.subject_id
       ORDER BY s.name`,
      [student.id]
    );

    const overallAvg = scores.length
      ? scores.reduce((sum, s) => sum + (s.score / s.max_score) * 100, 0) / scores.length
      : 0;

    res.json({
      student,
      scores,
      subjectAverages,
      overallAverage: Math.round(overallAvg * 100) / 100,
      totalAssessments: scores.length,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load dashboard' });
  }
});

// GET /api/student/scores — raw scores list
router.get('/scores', async (req, res) => {
  try {
    const student = await getSql('SELECT id FROM students WHERE user_id = ?', [req.user.id]);
    if (!student) return res.status(404).json({ error: 'Student record not found' });

    const scores = await allSql(
      `SELECT sc.*, s.name AS subject_name, s.code AS subject_code,
              a.title AS assessment_title, a.type AS assessment_type
       FROM scores sc
       LEFT JOIN subjects s ON sc.subject_id = s.id
       LEFT JOIN assessments a ON sc.assessment_id = a.id
       WHERE sc.student_id = ?
       ORDER BY sc.date_taken DESC`,
      [student.id]
    );
    res.json({ scores });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch scores' });
  }
});

module.exports = router;
EOF
echo "created student routes"