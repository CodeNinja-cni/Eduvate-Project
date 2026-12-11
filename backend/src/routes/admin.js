const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const { authenticate, authorize } = require('../middleware/auth');
const db = require('../config/database');
const { getAdminOverview } = require('../services/analyticsService');
const { parseCsv } = require('../utils/csv');
const { asyncRouter } = require('../utils/asyncRouter');

const router = asyncRouter();
router.use(authenticate, authorize('admin'));

function handleValidation(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ error: errors.array()[0].msg, errors: errors.array() });
    return true;
  }
  return false;
}

// --- Students ---
router.get('/students', async (_req, res) => {
  const students = await db.all(
    `SELECT u.id, u.full_name AS name, u.email, u.role, u.created_at,
            ROUND(AVG(subj.avg_pct), 2) AS overall_average
     FROM users u
     LEFT JOIN (
       SELECT sc.student_id, AVG(sc.score / a.max_score * 100) AS avg_pct
       FROM scores sc JOIN assessments a ON a.id = sc.assessment_id
       GROUP BY sc.student_id, a.subject_id
     ) subj ON subj.student_id = u.id
     WHERE u.role = 'student'
     GROUP BY u.id
     ORDER BY u.created_at DESC`
  );
  res.json({ students });
});

router.post('/students', [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').optional().isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
], async (req, res) => {
  if (handleValidation(req, res)) return;
  const { name, email, password } = req.body;
  const existing = await db.get('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) return res.status(409).json({ error: 'Email already registered' });
  const hash = await bcrypt.hash(password || 'Student@123', 10);
  const result = await db.run(
    'INSERT INTO users (email, password_hash, full_name, role) VALUES (?, ?, ?, ?)',
    [email, hash, name, 'student']
  );
  const student = await db.get('SELECT id, full_name AS name, email, role, created_at FROM users WHERE id = ?', [result.id]);
  res.status(201).json({ message: 'Student created', student });
});

router.put('/students/:id', [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').optional({ values: 'falsy' }).isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
], async (req, res) => {
  if (handleValidation(req, res)) return;
  const { name, email, password } = req.body;
  const student = await db.get('SELECT id FROM users WHERE id = ? AND role = ?', [req.params.id, 'student']);
  if (!student) return res.status(404).json({ error: 'Student not found' });
  const dup = await db.get('SELECT id FROM users WHERE email = ? AND id != ?', [email, req.params.id]);
  if (dup) return res.status(409).json({ error: 'Email already in use' });
  if (password) {
    const hash = await bcrypt.hash(password, 10);
    await db.run('UPDATE users SET full_name=?, email=?, password_hash=? WHERE id=?', [name, email, hash, req.params.id]);
  } else {
    await db.run('UPDATE users SET full_name=?, email=? WHERE id=?', [name, email, req.params.id]);
  }
  const updated = await db.get('SELECT id, full_name AS name, email, role, created_at FROM users WHERE id = ?', [req.params.id]);
  res.json({ message: 'Student updated', student: updated });
});

router.delete('/students/:id', async (req, res) => {
  const result = await db.run('DELETE FROM users WHERE id = ? AND role = ?', [req.params.id, 'student']);
  if (!result.changes) return res.status(404).json({ error: 'Student not found' });
  res.json({ message: 'Student deleted' });
});

// --- Subjects ---
router.get('/subjects', async (_req, res) => {
  const subjects = await db.all('SELECT id, name, code, description, created_at FROM subjects ORDER BY name');
  res.json({ subjects });
});

router.post('/subjects', [
  body('name').trim().notEmpty().withMessage('Subject name is required'),
  body('code').trim().notEmpty().withMessage('Subject code is required'),
], async (req, res) => {
  if (handleValidation(req, res)) return;
  const name = req.body.name.trim();
  const code = req.body.code.trim().toUpperCase();
  const description = (req.body.description || '').trim() || null;
  const dup = await db.get('SELECT id FROM subjects WHERE code = ? OR name = ?', [code, name]);
  if (dup) return res.status(409).json({ error: 'Subject name or code already exists' });
  const result = await db.run('INSERT INTO subjects (name, code, description) VALUES (?, ?, ?)', [name, code, description]);
  const subject = await db.get('SELECT * FROM subjects WHERE id = ?', [result.id]);
  res.status(201).json({ message: 'Subject created', subject });
});

router.put('/subjects/:id', [
  body('name').trim().notEmpty().withMessage('Subject name is required'),
  body('code').trim().notEmpty().withMessage('Subject code is required'),
], async (req, res) => {
  if (handleValidation(req, res)) return;
  const name = req.body.name.trim();
  const code = req.body.code.trim().toUpperCase();
  const description = (req.body.description || '').trim() || null;
  const existing = await db.get('SELECT id FROM subjects WHERE id = ?', [req.params.id]);
  if (!existing) return res.status(404).json({ error: 'Subject not found' });
  const dup = await db.get('SELECT id FROM subjects WHERE (code = ? OR name = ?) AND id != ?', [code, name, req.params.id]);
  if (dup) return res.status(409).json({ error: 'Subject name or code already in use' });
  await db.run('UPDATE subjects SET name=?, code=?, description=? WHERE id=?', [name, code, description, req.params.id]);
  const subject = await db.get('SELECT * FROM subjects WHERE id = ?', [req.params.id]);
  res.json({ message: 'Subject updated', subject });
});

router.delete('/subjects/:id', async (req, res) => {
  const result = await db.run('DELETE FROM subjects WHERE id = ?', [req.params.id]);
  if (!result.changes) return res.status(404).json({ error: 'Subject not found' });
  res.json({ message: 'Subject deleted' });
});

// --- Assessments ---
router.get('/assessments', async (_req, res) => {
  const assessments = await db.all(
    `SELECT a.*, s.name AS subject_name, s.code AS subject_code
     FROM assessments a JOIN subjects s ON s.id = a.subject_id
     ORDER BY a.assessed_at DESC, s.name`
  );
  res.json({ assessments });
});

router.post('/assessments', [
  body('subject_id').isInt({ min: 1 }).withMessage('subject_id is required'),
  body('title').trim().notEmpty().withMessage('title is required'),
  body('max_score').isFloat({ gt: 0 }).withMessage('max_score must be > 0'),
  body('assessed_at').isISO8601().withMessage('assessed_at must be a valid date'),
], async (req, res) => {
  if (handleValidation(req, res)) return;
  const { subject_id, title, max_score, assessed_at } = req.body;
  const subject = await db.get('SELECT id FROM subjects WHERE id = ?', [subject_id]);
  if (!subject) return res.status(400).json({ error: 'Subject not found' });
  const result = await db.run(
    'INSERT INTO assessments (subject_id, title, max_score, assessed_at) VALUES (?, ?, ?, ?)',
    [subject_id, title.trim(), Number(max_score), assessed_at.slice(0, 10)]
  );
  const assessment = await db.get('SELECT * FROM assessments WHERE id = ?', [result.id]);
  res.status(201).json({ message: 'Assessment created', assessment });
});

// --- Scores / Results ---
router.get('/scores', async (req, res) => {
  const { student_id, subject_id } = req.query;
  const where = [];
  const params = [];
  if (student_id) { where.push('sc.student_id = ?'); params.push(student_id); }
  if (subject_id) { where.push('s.id = ?'); params.push(subject_id); }
  const sql = `SELECT sc.id, sc.student_id, u.full_name AS student_name, u.email AS student_email,
                      s.id AS subject_id, s.name AS subject_name, s.code AS subject_code,
                      a.id AS assessment_id, a.title AS assessment_title, a.max_score, a.assessed_at,
                      sc.score, ROUND((sc.score / a.max_score) * 100, 2) AS percentage
               FROM scores sc
               JOIN users u ON u.id = sc.student_id
               JOIN assessments a ON a.id = sc.assessment_id
               JOIN subjects s ON s.id = a.subject_id
               ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
               ORDER BY a.assessed_at DESC, u.full_name ASC`;
  const scores = await db.all(sql, params);
  res.json({ scores });
});

router.put('/scores/:id', [
  body('score').isFloat({ min: 0 }).withMessage('score must be >= 0'),
], async (req, res) => {
  if (handleValidation(req, res)) return;
  const row = await db.get(
    `SELECT sc.id, a.max_score FROM scores sc JOIN assessments a ON a.id=sc.assessment_id WHERE sc.id = ?`,
    [req.params.id]
  );
  if (!row) return res.status(404).json({ error: 'Score not found' });
  const score = Number(req.body.score);
  if (score > Number(row.max_score)) return res.status(400).json({ error: `Score cannot exceed max_score (${row.max_score})` });
  await db.run('UPDATE scores SET score = ? WHERE id = ?', [score, req.params.id]);
  const updated = await db.get('SELECT * FROM scores WHERE id = ?', [req.params.id]);
  res.json({ message: 'Score updated', score: updated });
});

router.delete('/scores/:id', async (req, res) => {
  const result = await db.run('DELETE FROM scores WHERE id = ?', [req.params.id]);
  if (!result.changes) return res.status(404).json({ error: 'Score not found' });
  res.json({ message: 'Score deleted' });
});

// --- CSV Results Import ---
router.post('/results/import', async (req, res) => {
  const { csv } = req.body;
  if (!csv || typeof csv !== 'string') return res.status(400).json({ error: 'csv field (string) is required' });

  let rows;
  try {
    rows = parseCsv(csv);
  } catch (e) {
    return res.status(400).json({ error: `Invalid CSV: ${e.message}` });
  }
  if (rows.length === 0) return res.status(400).json({ error: 'CSV has no data rows' });
  const maxRows = parseInt(process.env.MAX_CSV_ROWS || '500', 10);
  if (rows.length > maxRows) return res.status(400).json({ error: `CSV exceeds max ${maxRows} rows` });

  const required = ['student_email', 'subject_code', 'assessment_title', 'max_score', 'score', 'assessed_at'];
  const header = Object.keys(rows[0] || {});
  const missing = required.filter((c) => !header.includes(c));
  if (missing.length) return res.status(400).json({ error: `Missing required columns: ${missing.join(', ')}` });

  const imported = [];
  const errors = [];
  const seen = new Set(); // duplicate guard within file: email+subject+title+date

  for (let i = 0; i < rows.length; i++) {
    const rowNum = i + 2; // header is row 1
    const r = rows[i];
    const email = String(r.student_email || '').trim().toLowerCase();
    const subjectCode = String(r.subject_code || '').trim().toUpperCase();
    const title = String(r.assessment_title || '').trim();
    const maxScoreRaw = String(r.max_score || '').trim();
    const scoreRaw = String(r.score || '').trim();
    const assessedAt = String(r.assessed_at || '').trim();

    const rowErrors = [];
    if (!email) rowErrors.push('student_email is required');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) rowErrors.push('student_email is invalid');
    if (!subjectCode) rowErrors.push('subject_code is required');
    if (!title) rowErrors.push('assessment_title is required');
    if (!maxScoreRaw || Number.isNaN(Number(maxScoreRaw))) rowErrors.push('max_score must be a number');
    if (!scoreRaw || Number.isNaN(Number(scoreRaw))) rowErrors.push('score must be a number');
    const maxScore = Number(maxScoreRaw);
    const score = Number(scoreRaw);
    if (!Number.isNaN(maxScore) && maxScore <= 0) rowErrors.push('max_score must be > 0');
    if (!Number.isNaN(score) && score < 0) rowErrors.push('score must be >= 0');
    if (!Number.isNaN(score) && !Number.isNaN(maxScore) && maxScore > 0 && score > maxScore) rowErrors.push('score cannot exceed max_score');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(assessedAt) || Number.isNaN(Date.parse(assessedAt))) rowErrors.push('assessed_at must be YYYY-MM-DD');
    if (rowErrors.length) { errors.push({ row: rowNum, email, subjectCode, title, reason: rowErrors.join('; ') }); continue; }

    const dedupeKey = `${email}|${subjectCode}|${title.toLowerCase()}|${assessedAt}`;
    if (seen.has(dedupeKey)) { errors.push({ row: rowNum, email, subjectCode, title, reason: 'Duplicate row in CSV' }); continue; }
    seen.add(dedupeKey);

    const student = await db.get("SELECT id FROM users WHERE email = ? AND role = 'student'", [email]);
    if (!student) { errors.push({ row: rowNum, email, subjectCode, title, reason: 'Student not found' }); continue; }
    const subject = await db.get('SELECT id FROM subjects WHERE code = ?', [subjectCode]);
    if (!subject) { errors.push({ row: rowNum, email, subjectCode, title, reason: 'Subject code not found' }); continue; }

    // find or create assessment for this subject/title/date/max_score
    let assessment = await db.get(
      'SELECT id, max_score FROM assessments WHERE subject_id = ? AND title = ? AND assessed_at = ?',
      [subject.id, title, assessedAt]
    );
    if (!assessment) {
      const ar = await db.run(
        'INSERT INTO assessments (subject_id, title, max_score, assessed_at) VALUES (?, ?, ?, ?)',
        [subject.id, title, maxScore, assessedAt]
      );
      assessment = { id: ar.id, max_score: maxScore };
    } else if (Number(assessment.max_score) !== maxScore) {
      errors.push({ row: rowNum, email, subjectCode, title, reason: `Assessment exists with max_score ${assessment.max_score} (CSV has ${maxScore})` });
      continue;
    }

    const dupScore = await db.get('SELECT id FROM scores WHERE student_id = ? AND assessment_id = ?', [student.id, assessment.id]);
    if (dupScore) { errors.push({ row: rowNum, email, subjectCode, title, reason: 'Score already exists for this student and assessment' }); continue; }

    await db.run('INSERT INTO scores (student_id, assessment_id, score) VALUES (?, ?, ?)', [student.id, assessment.id, score]);
    imported.push({ row: rowNum, email, subjectCode, title, score, maxScore });
  }

  res.json({
    message: `Import complete: ${imported.length} imported, ${errors.length} rejected`,
    importedCount: imported.length,
    rejectedCount: errors.length,
    errors,
    imported,
  });
});

// --- Analytics ---
router.get('/analytics/overview', async (_req, res) => {
  const overview = await getAdminOverview();
  res.json(overview);
});

module.exports = router;
