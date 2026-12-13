require('dotenv').config();
const express = require('express');
const cors = require('cors');

const db = require('./config/database');
const { ensureSchema } = require('./config/schema');
const { ensureDemoData } = require('./config/demoData');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const studentRoutes = require('./routes/student');
const aiFeedbackRoutes = require('./routes/aiFeedback');
const practiceRoutes = require('./routes/practice');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));
app.get('/api', (_req, res) => res.json({ name: 'EDUVATE API', version: '1.0.0', status: 'running' }));

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/ai', aiFeedbackRoutes);
app.use('/api/practice', practiceRoutes);

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.status || 500;
  // Never leak internal error details in production.
  const message = process.env.NODE_ENV === 'production' && status >= 500
    ? 'Internal server error'
    : (err.message || 'Internal server error');
  res.status(status).json({ error: message });
});

function assertConfig() {
  const secret = process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') {
    if (!secret || secret === 'dev-secret-change-me' || secret.length < 32) {
      throw new Error('JWT_SECRET must be set to a strong value (at least 32 characters) in production');
    }
  } else if (!secret) {
    console.warn('⚠ JWT_SECRET is not set. Using an insecure development default; set it before deploying.');
  }
}

async function start() {
  assertConfig();
  await db.testConnection();
  console.log('✓ MySQL connection verified');
  await ensureSchema();
  // Demo mode is enabled by default for this assessment prototype. Set
  // SEED_DEMO_DATA=false when deploying with real users/data.
  if (process.env.SEED_DEMO_DATA !== 'false') {
    await ensureDemoData();
  }
  app.listen(PORT, () => console.log(`EDUVATE API running on http://localhost:${PORT}`));
}

if (require.main === module) {
  start().catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
}

module.exports = app;
