const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const db = require('../config/database');
const { generateFeedback } = require('../services/aiService');

const router = express.Router();
router.use(authenticate, authorize('student'));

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

// POST /api/ai/feedback — generate AI feedback for the logged-in student
router.post('/feedback', async (req, res) => {
  try {
    const student = await getSql('SELECT id, student_number FROM students WHERE user_id = ?', [req.user.id]);
    if (!student) return res.status(404).json({ error: 'Student record not found' });

    const user = await getSql('SELECT name FROM users WHERE id = ?', [req.user.id]);

    const scores = await allSql(
      `SELECT sc.score, sc.max_score, s.name AS subject_name
       FROM scores sc LEFT JOIN subjects s ON sc.subject_id = s.id
       WHERE sc.student_id = ? ORDER BY sc.date_taken DESC`,
      [student.id]
    );

    const subjectAverages = await allSql(
      `SELECT s.name AS subject_name, AVG(sc.score) AS avg_score
       FROM scores sc LEFT JOIN subjects s ON sc.subject_id = s.id
       WHERE sc.student_id = ? GROUP BY sc.subject_id`,
      [student.id]
    );

    const { feedback, provider, model } = await generateFeedback({
      studentName: user?.name || 'Student',
      scores,
      subjectAverages,
    });

    // store feedback
    await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO ai_feedback (student_id, feedback_text, provider, model) VALUES (?, ?, ?, ?)',
        [student.id, feedback, provider, model],
        (err) => (err ? reject(err) : resolve())
      );
    });

    res.json({
      feedback,
      provider,
      model,
      disclaimer: 'AI-Generated Advisory — for educational guidance only.',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to generate feedback' });
  }
});

// GET /api/ai/feedback/history — last 5 feedback entries
router.get('/feedback/history', async (req, res) => {
  try {
    const student = await getSql('SELECT id FROM students WHERE user_id = ?', [req.user.id]);
    if (!student) return res.status(404).json({ error: 'Student record not found' });

    const rows = await allSql(
      'SELECT * FROM ai_feedback WHERE student_id = ? ORDER BY created_at DESC LIMIT 5',
      [student.id]
    );
    res.json({ feedback: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch feedback history' });
  }
});

module.exports = router;
EOF
echo "AI routes created"