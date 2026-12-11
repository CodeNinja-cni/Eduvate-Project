const { authenticate, authorize } = require('../middleware/auth');
const { getStudentDashboard } = require('../services/analyticsService');
const db = require('../config/database');
const { asyncRouter } = require('../utils/asyncRouter');

const router = asyncRouter();
router.use(authenticate, authorize('student'));

router.get('/dashboard', async (req, res) => {
  const data = await getStudentDashboard(req.user.id);
  if (!data) return res.status(404).json({ error: 'Student not found' });
  res.json(data);
});

router.get('/scores', async (req, res) => {
  const scores = await db.all(
    `SELECT sc.id, sc.score, a.max_score, a.title AS assessment_title, a.assessed_at,
            s.name AS subject_name, s.code AS subject_code, s.id AS subject_id,
            ROUND((sc.score / a.max_score) * 100, 2) AS percentage
     FROM scores sc
     JOIN assessments a ON sc.assessment_id = a.id
     JOIN subjects s ON a.subject_id = s.id
     WHERE sc.student_id = ?
     ORDER BY a.assessed_at DESC`,
    [req.user.id]
  );
  res.json({ scores });
});

module.exports = router;
