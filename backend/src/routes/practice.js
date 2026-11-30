const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const db = require('../config/database');
const { generatePracticeQuestion } = require('../services/aiService');

const router = express.Router();
router.use(authenticate);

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

// GET /api/practice/questions — list practice questions (filtered by subject/difficulty)
router.get('/questions', async (req, res) => {
  try {
    const { subject, difficulty } = req.query;
    let sql = 'SELECT * FROM practice_questions WHERE 1=1';
    const params = [];
    if (subject) { sql += ' AND subject = ?'; params.push(subject); }
    if (difficulty) { sql += ' AND difficulty = ?'; params.push(difficulty); }
    sql += ' ORDER BY created_at DESC LIMIT 20';
    const questions = await allSql(sql, params);
    res.json({ questions });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch questions' });
  }
});

// POST /api/practice/generate — generate a new practice question via AI
router.post('/generate', async (req, res) => {
  const { subject, difficulty } = req.body;
  if (!subject || !difficulty) {
    return res.status(400).json({ error: 'subject and difficulty are required' });
  }
  try {
    const q = await generatePracticeQuestion({ subject, difficulty });
    const result = await runSql(
      'INSERT INTO practice_questions (subject, difficulty, question, options, correct_answer, explanation) VALUES (?, ?, ?, ?, ?, ?)',
      [subject, difficulty, q.question, JSON.stringify(q.options), q.correct_answer, q.explanation]
    );
    const saved = await getSql('SELECT * FROM practice_questions WHERE id = ?', [result.id]);
    res.status(201).json({ question: saved, provider: q.provider });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to generate question' });
  }
});

// POST /api/practice/submit — submit an answer
router.post('/submit', async (req, res) => {
  const { questionId, answer } = req.body;
  if (!questionId || !answer) {
    return res.status(400).json({ error: 'questionId and answer are required' });
  }
  try {
    const q = await getSql('SELECT * FROM practice_questions WHERE id = ?', [questionId]);
    if (!q) return res.status(404).json({ error: 'Question not found' });

    const student = await getSql('SELECT id FROM students WHERE user_id = ?', [req.user.id]);
    if (!student) return res.status(404).json({ error: 'Student record not found' });

    const isCorrect = answer === q.correct_answer ? 1 : 0;
    await runSql(
      'INSERT INTO practice_attempts (student_id, question_id, answer, is_correct) VALUES (?, ?, ?, ?)',
      [student.id, questionId, answer, isCorrect]
    );

    res.json({
      correct: isCorrect === 1,
      correct_answer: q.correct_answer,
      explanation: q.explanation,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to submit answer' });
  }
});

// GET /api/practice/stats — student practice stats
router.get('/stats', async (req, res) => {
  try {
    const student = await getSql('SELECT id FROM students WHERE user_id = ?', [req.user.id]);
    if (!student) return res.status(404).json({ error: 'Student record not found' });

    const stats = await getSql(
      `SELECT COUNT(*) AS total, SUM(is_correct) AS correct FROM practice_attempts WHERE student_id = ?`,
      [student.id]
    );
    const total = stats?.total || 0;
    const correct = stats?.correct || 0;
    res.json({
      total,
      correct,
      accuracy: total > 0 ? Math.round((correct / total) * 100) : 0,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

module.exports = router;
EOF
echo "practice routes created"