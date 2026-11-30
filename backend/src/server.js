require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const db = require('./config/database');
const { runSchema } = require('./config/schema');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const studentRoutes = require('./routes/student');
const aiFeedbackRoutes = require('./routes/aiFeedback');
const practiceRoutes = require('./routes/practice');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({ origin: process.env.CLIENT_URL || '*', credentials: true }));
app.use(express.json());

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes (placeholder — will be wired up Day 2+)
app.get('/api', (req, res) => {
  res.json({
    name: 'EDUVATE API',
    version: '1.0.0',
    status: 'running',
    modules: [
      'auth',
      'admin',
      'student',
      'ai_feedback',
      'practice',
      'analytics'
    ]
  });
});

// Auth routes
app.use('/api/auth', authRoutes);

// Admin routes (protected: admin only)
app.use('/api/admin', adminRoutes);

// Student routes (protected: student only)
app.use('/api/student', studentRoutes);

// Practice routes (protected: authenticated)
app.use('/api/practice', practiceRoutes);

// AI feedback routes (protected: student only)
app.use('/api/ai', aiFeedbackRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

// Initialize database schema then start the server (only when run directly)
runSchema()
  .then(() => {
    if (require.main === module) {
      app.listen(PORT, () => {
        console.log(`EDUVATE API running on http://localhost:${PORT}`);
      });
    }
  })
  .catch((err) => {
    console.error('Failed to initialize database schema:', err.message);
    process.exit(1);
  });

module.exports = app;
