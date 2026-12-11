const db = require('./database');

/**
 * MySQL DDL matching database/schema.sql (the Phase 1 blueprint).
 * Runs once at startup to ensure all tables/views exist.
 * Uses CREATE TABLE IF NOT EXISTS so re-running is safe.
 */
const schema = `
-- 1. Users & RBAC
CREATE TABLE IF NOT EXISTS users (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email         VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name     VARCHAR(150) NOT NULL,
  role          ENUM('student','admin') NOT NULL DEFAULT 'student',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_email (email),
  KEY idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Subjects
CREATE TABLE IF NOT EXISTS subjects (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100) NOT NULL,
  code        VARCHAR(20)  NOT NULL,
  description TEXT,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_subject_name (name),
  UNIQUE KEY uq_subject_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Assessments
CREATE TABLE IF NOT EXISTS assessments (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  subject_id   BIGINT UNSIGNED NOT NULL,
  title        VARCHAR(200) NOT NULL,
  max_score    DECIMAL(6,2) NOT NULL,
  weight       DECIMAL(3,2) NOT NULL DEFAULT 1.00,
  assessed_at  DATE NOT NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_subject_date (subject_id, assessed_at),
  CONSTRAINT fk_assessment_subject FOREIGN KEY (subject_id) REFERENCES subjects (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Scores
CREATE TABLE IF NOT EXISTS scores (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id     BIGINT UNSIGNED NOT NULL,
  assessment_id  BIGINT UNSIGNED NOT NULL,
  score          DECIMAL(6,2) NOT NULL,
  submitted_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_student_assessment (student_id, assessment_id),
  KEY idx_student_date (student_id, submitted_at),
  KEY idx_assessment (assessment_id),
  CONSTRAINT fk_score_student FOREIGN KEY (student_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_score_assessment FOREIGN KEY (assessment_id) REFERENCES assessments (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. AI Feedback Logs
CREATE TABLE IF NOT EXISTS ai_feedback_logs (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id        BIGINT UNSIGNED NOT NULL,
  request_payload   JSON NOT NULL,
  response_payload  JSON,
  model             VARCHAR(100),
  status            ENUM('success','fallback','error') NOT NULL,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_student_created (student_id, created_at),
  CONSTRAINT fk_ai_log_student FOREIGN KEY (student_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Practice Questions
CREATE TABLE IF NOT EXISTS practice_questions (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  subject_id      BIGINT UNSIGNED NOT NULL,
  difficulty      ENUM('easy','medium','hard') NOT NULL,
  question_text   TEXT NOT NULL,
  options_json    JSON NOT NULL,
  correct_index   TINYINT UNSIGNED NOT NULL,
  explanation     TEXT,
  source          ENUM('ai','seed') NOT NULL DEFAULT 'ai',
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_subject_difficulty (subject_id, difficulty),
  CONSTRAINT fk_pq_subject FOREIGN KEY (subject_id) REFERENCES subjects (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Practice Attempts
CREATE TABLE IF NOT EXISTS practice_attempts (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id      BIGINT UNSIGNED NOT NULL,
  question_id     BIGINT UNSIGNED NOT NULL,
  selected_index  TINYINT UNSIGNED NOT NULL,
  is_correct      BOOLEAN NOT NULL,
  attempted_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_student_date (student_id, attempted_at),
  KEY idx_question (question_id),
  CONSTRAINT fk_attempt_student FOREIGN KEY (student_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_attempt_question FOREIGN KEY (question_id) REFERENCES practice_questions (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

async function runSchema() {
  // Split the multi-statement SQL into individual statements
  const statements = schema
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));

  for (const stmt of statements) {
    await db.query(stmt + ';');
  }
  console.log('✓ Database schema initialized successfully');
}

module.exports = { runSchema };
