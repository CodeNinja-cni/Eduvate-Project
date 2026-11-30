const express = require('express');
const { body, param, query } = require('express-validator');
const { authenticate, authorize } = require('../middleware/auth');
const db = require('../config/database');

const router = express.Router();

// All admin routes require authentication + admin role
router.use(authenticate, authorize('admin'));

// Helper: run a db.run and return the last ID / changes
function runSql(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

// Helper: run a db.get
function getSql(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

// Helper: run a db.all
function allSql(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}

// Validation rules
const studentValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('student_number').trim().notEmpty().withMessage('Student number is required'),
  body('status').optional().isIn(['active', 'inactive', 'graduated']).withMessage('Invalid status'),
];

const subjectValidation = [
  body('name').trim().notEmpty().withMessage('Subject name is required'),
  body('code').trim().notEmpty().withMessage('Subject code is required'),
  body('credits').optional().isInt({ min: 1 }).withMessage('Credits must be a positive integer'),
];

// ============================================================
// STUDENTS
// ============================================================

// GET /api/admin/students — list all students
router.get('/students', async (req, res) => {
  try {
    const students = await allSql(
      `SELECT s.id, s.student_number, s.status, s.cohort_id, s.created_at, s.updated_at,
              u.id AS user_id, u.name, u.email, u.role
       FROM students s
       JOIN users u ON s.user_id = u.id
       ORDER BY s.created_at DESC`
    );
    res.json({ students });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch students' });
  }
});

// GET /api/admin/students/:id — get a single student
router.get('/students/:id', async (req, res) => {
  try {
    const student = await getSql(
      `SELECT s.id, s.student_number, s.status, s.cohort_id, s.created_at, s.updated_at,
              u.id AS user_id, u.name, u.email, u.role
       FROM students s
       JOIN users u ON s.user_id = u.id
       WHERE s.id = ?`,
      [req.params.id]
    );
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }
    res.json({ student });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch student' });
  }
});

// POST /api/admin/students — create a student
router.post('/students', studentValidation, async (req, res) => {
  const { name, email, password, student_number, status } = req.body;

  try {
    // Check email uniqueness
    const existing = await getSql('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Check student_number uniqueness
    const existingSn = await getSql('SELECT id FROM students WHERE student_number = ?', [student_number]);
    if (existingSn) {
      return res.status(409).json({ error: 'Student number already exists' });
    }

    const hashed = await require('bcryptjs').hash(password || 'defaultpass123', 10);

    // Create user + student in a transaction
    await runSql('BEGIN TRANSACTION');
    try {
      const userResult = await runSql(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        [name, email, hashed, 'student']
      );
      await runSql(
        'INSERT INTO students (user_id, student_number, status) VALUES (?, ?, ?)',
        [userResult.id, student_number, status || 'active']
      );
      await runSql('COMMIT');

      const student = await getSql(
        `SELECT s.id, s.student_number, s.status, u.id AS user_id, u.name, u.email, u.role
         FROM students s JOIN users u ON s.user_id = u.id WHERE s.id = ?`,
        [userResult.id]
      );

      res.status(201).json({ message: 'Student created', student });
    } catch (err) {
      await runSql('ROLLBACK');
      throw err;
    }
  } catch (err) {
    res.status(500).json({ error: 'Failed to create student' });
  }
});

// PUT /api/admin/students/:id — update a student
router.put('/students/:id', studentValidation, async (req, res) => {
  const { name, email, password, student_number, status } = req.body;

  try {
    const student = await getSql(
      'SELECT s.id, s.user_id FROM students s WHERE s.id = ?',
      [req.params.id]
    );
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    // Check email uniqueness (excluding current user)
    const existing = await getSql('SELECT id FROM users WHERE email = ? AND id != ?', [email, student.user_id]);
    if (existing) {
      return res.status(409).json({ error: 'Email already in use' });
    }

    // Check student_number uniqueness (excluding current student)
    const existingSn = await getSql('SELECT id FROM students WHERE student_number = ? AND id != ?', [student_number, req.params.id]);
    if (existingSn) {
      return res.status(409).json({ error: 'Student number already in use' });
    }

    await runSql('BEGIN TRANSACTION');
    try {
      if (password) {
        const bcrypt = require('bcryptjs');
        const hashed = await bcrypt.hash(password, 10);
        await runSql('UPDATE users SET name = ?, email = ?, password = ? WHERE id = ?', [name, email, hashed, student.user_id]);
      } else {
        await runSql('UPDATE users SET name = ?, email = ? WHERE id = ?', [name, email, student.user_id]);
      }
      await runSql('UPDATE students SET student_number = ?, status = ? WHERE id = ?', [student_number, status || 'active', req.params.id]);
      await runSql('COMMIT');
    } catch (err) {
      await runSql('ROLLBACK');
      throw err;
    }

    const updated = await getSql(
      `SELECT s.id, s.student_number, s.status, u.id AS user_id, u.name, u.email, u.role
       FROM students s JOIN users u ON s.user_id = u.id WHERE s.id = ?`,
      [req.params.id]
    );

    res.json({ message: 'Student updated', student: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update student' });
  }
});

// DELETE /api/admin/students/:id — delete a student
router.delete('/students/:id', async (req, res) => {
  try {
    const student = await getSql('SELECT id FROM students WHERE id = ?', [req.params.id]);
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    // Get user_id to delete the user too (cascade deletes student record)
    const user = await getSql('SELECT user_id FROM students WHERE id = ?', [req.params.id]);
    await runSql('DELETE FROM users WHERE id = ?', [user.user_id]);

    res.json({ message: 'Student deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete student' });
  }
});

// ============================================================
// SUBJECTS
// ============================================================

// GET /api/admin/subjects — list all subjects
router.get('/subjects', async (req, res) => {
  try {
    const subjects = await allSql('SELECT * FROM subjects ORDER BY name');
    res.json({ subjects });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch subjects' });
  }
});

// POST /api/admin/subjects — create a subject
router.post('/subjects', subjectValidation, async (req, res) => {
  const { name, code, credits } = req.body;

  try {
    const existing = await getSql('SELECT id FROM subjects WHERE code = ?', [code]);
    if (existing) {
      return res.status(409).json({ error: 'Subject code already exists' });
    }

    const result = await runSql(
      'INSERT INTO subjects (name, code, credits) VALUES (?, ?, ?)',
      [name, code, credits || 3]
    );

    const subject = await getSql('SELECT * FROM subjects WHERE id = ?', [result.id]);
    res.status(201).json({ message: 'Subject created', subject });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create subject' });
  }
});

// PUT /api/admin/subjects/:id — update a subject
router.put('/subjects/:id', subjectValidation, async (req, res) => {
  const { name, code, credits } = req.body;

  try {
    const subject = await getSql('SELECT id FROM subjects WHERE id = ?', [req.params.id]);
    if (!subject) {
      return res.status(404).json({ error: 'Subject not found' });
    }

    const existing = await getSql('SELECT id FROM subjects WHERE code = ? AND id != ?', [code, req.params.id]);
    if (existing) {
      return res.status(409).json({ error: 'Subject code already in use' });
    }

    await runSql(
      'UPDATE subjects SET name = ?, code = ?, credits = ? WHERE id = ?',
      [name, code, credits || 3, req.params.id]
    );

    const updated = await getSql('SELECT * FROM subjects WHERE id = ?', [req.params.id]);
    res.json({ message: 'Subject updated', subject: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update subject' });
  }
});

// DELETE /api/admin/subjects/:id — delete a subject
router.delete('/subjects/:id', async (req, res) => {
  try {
    const subject = await getSql('SELECT id FROM subjects WHERE id = ?', [req.params.id]);
    if (!subject) {
      return res.status(404).json({ error: 'Subject not found' });
    }
    await runSql('DELETE FROM subjects WHERE id = ?', [req.params.id]);
    res.json({ message: 'Subject deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete subject' });
  }
});

// ============================================================
// CSV IMPORT (students)
// ============================================================

// POST /api/admin/students/import — import students from CSV
// Body: { csv: "name,email,student_number,status\n..." }
router.post('/students/import', async (req, res) => {
  const { csv } = req.body;

  if (!csv || typeof csv !== 'string') {
    return res.status(400).json({ error: 'CSV data is required' });
  }

  const lines = csv.trim().split('\n');
  if (lines.length < 2) {
    return res.status(400).json({ error: 'CSV must contain a header row and at least one data row' });
  }

  const header = lines[0].split(',').map((h) => h.trim());
  const requiredColumns = ['name', 'email', 'student_number'];
  const missing = requiredColumns.filter((c) => !header.includes(c));
  if (missing.length > 0) {
    return res.status(400).json({ error: `Missing required columns: ${missing.join(', ')}` });
  }

  const bcrypt = require('bcryptjs');
  const results = { imported: 0, errors: [] };

  await runSql('BEGIN TRANSACTION');
  try {
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const values = line.split(',').map((v) => v.trim());
      const row = {};
      header.forEach((col, idx) => {
        row[col] = values[idx] || '';
      });

      const rowNum = i + 1;
      const { name, email, student_number, status } = row;

      if (!name || !email || !student_number) {
        results.errors.push({ row: rowNum, error: 'Missing required field(s)' });
        continue;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        results.errors.push({ row: rowNum, error: 'Invalid email format' });
        continue;
      }

      // Check duplicates
      const existingEmail = await getSql('SELECT id FROM users WHERE email = ?', [email]);
      if (existingEmail) {
        results.errors.push({ row: rowNum, error: 'Email already exists' });
        continue;
      }
      const existingSn = await getSql('SELECT id FROM students WHERE student_number = ?', [student_number]);
      if (existingSn) {
        results.errors.push({ row: rowNum, error: 'Student number already exists' });
        continue;
      }

      const hashed = await bcrypt.hash('defaultpass123', 10);
      const userResult = await runSql(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        [name, email, hashed, 'student']
      );
      await runSql(
        'INSERT INTO students (user_id, student_number, status) VALUES (?, ?, ?)',
        [userResult.id, student_number, status || 'active']
      );

      results.imported++;
    }
    await runSql('COMMIT');
  } catch (err) {
    await runSql('ROLLBACK');
    return res.status(500).json({ error: 'CSV import failed' });
  }

  res.json({
    message: `Import complete: ${results.imported} students imported`,
    ...results,
  });
});

module.exports = router;
