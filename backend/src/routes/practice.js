const crypto = require('crypto');
const { body, validationResult } = require('express-validator');
const { authenticate, authorize } = require('../middleware/auth');
const db = require('../config/database');
const { generatePracticeQuestions } = require('../services/aiService');
const { PASS_THRESHOLD } = require('../services/analyticsService');
const { asyncRouter } = require('../utils/asyncRouter');

const router = asyncRouter();
router.use(authenticate);

const QUIZ_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const QUIZ_STORE_LIMIT = 5000;
// Generated quizzes are kept server-side so the correct answers are never
// trusted from the client. This is an in-memory store: it resets on restart
// and is intended for the single-instance prototype.
const quizStore = new Map();

function handleValidation(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ error: errors.array()[0].msg, errors: errors.array() });
    return true;
  }
  return false;
}

function cleanupQuizzes() {
  const now = Date.now();
  for (const [id, quiz] of quizStore) {
    if (now - quiz.createdAt > QUIZ_TTL_MS) quizStore.delete(id);
  }
  // Hard cap so a busy process cannot grow the store without bound.
  while (quizStore.size > QUIZ_STORE_LIMIT) {
    const oldest = quizStore.keys().next().value;
    quizStore.delete(oldest);
  }
}

router.get('/subjects', authenticate, authorize('student'), async (req, res) => {
  const rows = await db.all(
    `SELECT s.id, s.name, s.code,
            ROUND(AVG(sc.score / a.max_score * 100), 2) AS average_percentage
     FROM subjects s
     LEFT JOIN assessments a ON a.subject_id = s.id
     LEFT JOIN scores sc ON sc.assessment_id = a.id AND sc.student_id = ?
     GROUP BY s.id, s.name, s.code
     ORDER BY (AVG(sc.score / a.max_score * 100) IS NULL), AVG(sc.score / a.max_score * 100) ASC, s.name ASC`,
    [req.user.id]
  );
  const subjects = rows.map((r) => ({
    ...r,
    average_percentage: r.average_percentage == null ? null : Number(r.average_percentage),
    is_weak: r.average_percentage != null && Number(r.average_percentage) < PASS_THRESHOLD,
  }));
  res.json({ subjects, passThreshold: PASS_THRESHOLD });
});

// Generate 5 questions for a subject. Questions are cached in-memory and only
// the public fields (id/question/options) are returned to the client.
router.post('/generate', authenticate, authorize('student'), [
  body('subjectId').isInt({ min: 1 }).withMessage('subjectId is required'),
  body('difficulty').optional().isIn(['easy', 'medium', 'hard']).withMessage('difficulty must be easy|medium|hard'),
  body('count').optional().isInt({ min: 5, max: 5 }).withMessage('count must be 5'),
], async (req, res) => {
  if (handleValidation(req, res)) return;
  const { subjectId, difficulty = 'easy' } = req.body;
  const count = 5;
  const subject = await db.get('SELECT id, name, code FROM subjects WHERE id = ?', [subjectId]);
  if (!subject) return res.status(404).json({ error: 'Subject not found' });

  const avgRow = await db.get(
    `SELECT ROUND(AVG(sc.score / a.max_score * 100), 2) AS avg_pct
     FROM scores sc JOIN assessments a ON a.id = sc.assessment_id
     WHERE sc.student_id = ? AND a.subject_id = ?`,
    [req.user.id, subjectId]
  );
  const avgPct = avgRow?.avg_pct != null ? Number(avgRow.avg_pct) : null;
  const context = avgPct == null
    ? `Student has no recorded score for ${subject.name} yet.`
    : `Student subject-level average for ${subject.name} is ${avgPct.toFixed(2)}%.`;

  const result = await generatePracticeQuestions({ subjectName: subject.name, difficulty, count, performanceContext: context });

  const normalizedQuestions = (result.questions || []).map((q, idx) => ({
    id: q.id || `q${idx + 1}`,
    question: String(q.question || '').trim(),
    options: Array.isArray(q.options) ? q.options.map((o) => String(o)) : [],
    correctIndex: Number(q.correctIndex),
    explanation: String(q.explanation || '').trim(),
  }));

  cleanupQuizzes();
  const quizId = crypto.randomUUID();
  quizStore.set(quizId, {
    studentId: req.user.id,
    subjectId: subject.id,
    subjectName: subject.name,
    difficulty,
    questions: normalizedQuestions,
    createdAt: Date.now(),
  });

  res.json({
    ...result,
    quizId,
    questions: normalizedQuestions.map((q, idx) => ({
      id: q.id || `q${idx + 1}`,
      question: q.question,
      options: q.options,
    })),
    subjectId: subject.id,
    subjectCode: subject.code,
    averagePercentage: avgPct,
  });
});

// Score a submitted attempt deterministically using the server-stored answer key.
router.post('/submit', authenticate, authorize('student'), [
  body('quizId').isString().notEmpty().withMessage('quizId is required'),
  body('subjectId').optional().isInt({ min: 1 }).withMessage('subjectId must be a valid id'),
  body('answers').isArray({ min: 1 }).withMessage('answers are required'),
], async (req, res) => {
  if (handleValidation(req, res)) return;
  const { quizId, subjectId, answers } = req.body;

  const quiz = quizStore.get(quizId);
  if (!quiz) return res.status(410).json({ error: 'Practice session not found or expired. Please generate a new quiz.' });
  if (quiz.studentId !== req.user.id) return res.status(403).json({ error: 'This practice session belongs to another user.' });
  if (subjectId != null && Number(subjectId) !== quiz.subjectId) {
    return res.status(400).json({ error: 'Subject does not match the generated quiz.' });
  }

  const answerMap = new Map();
  for (const a of answers) {
    if (a && typeof a.questionId === 'string') answerMap.set(a.questionId, Number(a.selectedIndex));
  }

  let correct = 0;
  const details = quiz.questions.map((q, idx) => {
    const qid = q.id || `q${idx + 1}`;
    const selectedIndex = answerMap.has(qid) ? answerMap.get(qid) : null;
    const correctIndex = Number(q.correctIndex);
    const isCorrect = Number.isInteger(selectedIndex) && selectedIndex === correctIndex;
    if (isCorrect) correct++;
    return {
      questionId: qid,
      question: q.question,
      options: q.options,
      selectedIndex,
      correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  // A quiz can only be scored once.
  quizStore.delete(quizId);

  const total = details.length;
  const percentage = total ? Math.round((correct / total) * 10000) / 100 : 0;

  res.json({
    subject: { id: quiz.subjectId, name: quiz.subjectName },
    total,
    correct,
    incorrect: total - correct,
    percentage,
    passed: percentage >= 70,
    details,
  });
});

router.get('/stats', authenticate, authorize('student'), async (_req, res) => {
  // Attempts are not persisted in this prototype; scoring is returned per attempt.
  res.json({ total: 0, correct: 0, accuracy: 0, note: 'Practice scoring is returned per attempt.' });
});

module.exports = router;
