const { authenticate, authorize } = require('../middleware/auth');
const db = require('../config/database');
const { generateFeedback, hasProvider } = require('../services/aiService');
const { getStudentDashboard } = require('../services/analyticsService');
const { asyncRouter } = require('../utils/asyncRouter');

const router = asyncRouter();
router.use(authenticate, authorize('student'));

router.post('/feedback', async (req, res) => {
  try {
    const dashboard = await getStudentDashboard(req.user.id);
    if (!dashboard) return res.status(404).json({ error: 'Student not found' });

    const feedback = await generateFeedback({
      studentName: dashboard.student.name,
      subjectAverages: dashboard.subjectAverages,
      overallAverage: dashboard.overallAverage,
    });

    // Store audit log (best-effort)
    try {
      await db.run(
        `INSERT INTO ai_feedback_logs (student_id, request_payload, response_payload, model, status)
         VALUES (?, ?, ?, ?, ?)`,
        [
          req.user.id,
          JSON.stringify({ subjectAverages: dashboard.subjectAverages, overallAverage: dashboard.overallAverage, passThreshold: dashboard.passThreshold }),
          JSON.stringify(feedback),
          feedback.model || null,
          feedback.source === 'ai' ? 'success' : 'fallback',
        ]
      );
    } catch (logErr) {
      console.error('Failed to log AI feedback:', logErr.message);
    }

    res.json({
      feedback,
      meta: {
        source: feedback.source,
        model: feedback.model,
        providerConfigured: hasProvider(),
      },
    });
  } catch (err) {
    console.error('AI feedback error:', err);
    res.status(500).json({ error: 'Failed to generate feedback' });
  }
});

router.get('/feedback/history', async (req, res) => {
  const rows = await db.all(
    `SELECT id, model, status, response_payload, created_at
     FROM ai_feedback_logs WHERE student_id = ? ORDER BY created_at DESC LIMIT 10`,
    [req.user.id]
  );
  const history = rows.map((r) => ({
    id: r.id,
    model: r.model,
    status: r.status,
    created_at: r.created_at,
    feedback: safeJson(r.response_payload),
  }));
  res.json({ history });
});

function safeJson(v) { try { return typeof v === 'string' ? JSON.parse(v) : v; } catch { return null; } }

module.exports = router;
