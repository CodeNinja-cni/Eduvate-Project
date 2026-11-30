const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10);
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * Hash a plaintext password using bcrypt.
 */
async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Compare a plaintext password against a bcrypt hash.
 */
async function comparePassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

/**
 * Sign a JWT access token.
 */
function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/**
 * Verify a JWT access token and return the decoded payload.
 */
function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

/**
 * POST /api/auth/register
 * Body: { name, email, password, role? }
 */
async function register(req, res) {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'name, email, and password are required' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  const userRole = role && ['admin', 'student'].includes(role) ? role : 'student';

  try {
    // Check if email already exists
    db.get(
      'SELECT id FROM users WHERE email = ?',
      [email],
      (err, row) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }
        if (row) {
          return res.status(409).json({ error: 'Email already registered' });
        }

        hashPassword(password).then((hashed) => {
          db.run(
            'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
            [name, email, hashed, userRole],
            function (err) {
              if (err) {
                return res.status(500).json({ error: 'Failed to create user' });
              }

              const userId = this.lastID;
              const token = signToken({ id: userId, email, role: userRole });

              // If student role, create a student record
              if (userRole === 'student') {
                db.run(
                  'INSERT INTO students (user_id, student_number, status) VALUES (?, ?, ?)',
                  [userId, `STU${String(userId).padStart(4, '0')}`, 'active'],
                  (err2) => {
                    if (err2) {
                      console.error('Failed to create student record:', err2.message);
                    }
                  }
                );
              }

              res.status(201).json({
                message: 'Registration successful',
                token,
                user: { id: userId, name, email, role: userRole },
              });
            }
          );
        });
      }
    );
  } catch (err) {
    res.status(500).json({ error: 'Registration failed' });
  }
}

/**
 * POST /api/auth/login
 * Body: { email, password }
 */
async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  db.get(
    'SELECT id, name, email, password, role FROM users WHERE email = ?',
    [email],
    (err, user) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      comparePassword(password, user.password).then((match) => {
        if (!match) {
          return res.status(401).json({ error: 'Invalid email or password' });
        }

        const token = signToken({ id: user.id, email: user.email, role: user.role });

        res.json({
          message: 'Login successful',
          token,
          user: { id: user.id, name: user.name, email: user.email, role: user.role },
        });
      });
    }
  );
}

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile.
 */
function me(req, res) {
  const userId = req.user.id;

  db.get(
    'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
    [userId],
    (err, user) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({ user });
    }
  );
}

module.exports = {
  register,
  login,
  me,
  hashPassword,
  comparePassword,
  signToken,
  verifyToken,
};
