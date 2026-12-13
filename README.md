# EDUVATE — AI-Powered Student Performance & Learning Analytics System

Prototype built for the EDUVATE Computer-Based Technologies technical assessment. It provides role-based access for admins/students, MySQL-backed performance analytics, CSV result import with validation, AI-generated study feedback, and an AI-assisted practice quiz flow.

## Stack (and why)

- **Frontend:** React + Vite + Tailwind CSS + Recharts. Fast to build, easy to explain, responsive, and clear component structure.
- **Backend:** Node.js + Express (REST API). Chosen over PHP for this prototype because the existing codebase and AI JSON-validation flow are JavaScript end-to-end, reducing integration risk in a 7-day build. The same design can be ported to PHP 8.x (controllers/services/routes map cleanly).
- **Database:** MySQL 8 (InnoDB, normalized relational schema). `mysql2` used for parameterized queries.
- **Auth/Security:** JWT bearer auth, bcrypt password hashing, server-side RBAC (`admin`, `student`), input validation, env-based secrets.
- **AI:** Optional OpenAI-compatible Chat Completions API. Server-side only; API key never exposed to frontend. No provider is required for local deterministic fallbacks.

## What’s implemented (Modules 1–6)

### Module 1 — Authentication & Authorization
- Register/login (`/api/auth/register`, `/api/auth/login`, `/api/auth/me`)
- Passwords hashed with bcrypt
- JWT auth + role middleware
- Students can only access their own dashboard/scores/AI/practice endpoints
- Admin endpoints protected server-side (`/api/admin/*`)
- Public registration creates **student** accounts only (no role escalation)

### Module 2 — Administrator Dashboard
- Manage students (create/edit/delete)
- Manage subjects (create/edit/delete)
- Import exam results from CSV (`POST /api/admin/results/import`)
- CSV validation: required columns, email format, numeric/range checks (`0 <= score <= max_score`, `max_score > 0`), date format, unknown student/subject, duplicate row in file, duplicate DB record, assessment max-score mismatch
- Rejected rows reported with row number + reason; valid rows still import
- View/edit/delete score records (`/admin/scores`)
- Overview analytics + flagged students

### Module 3 — Student Dashboard
- Subject scores/percentages, per-subject averages, overall average
- Strengths/weaknesses (threshold-based)
- Progress trend chart across assessment dates
- Responsive charts (Recharts)

### Module 4 — AI Feedback & Recommendations
- `POST /api/ai/feedback` sends **subject-level synthetic performance data only** (no PII) to AI provider
- AI returns structured JSON (summary, strengths, weaknesses, recommendations)
- Validation rules:
  - JSON schema/required fields
  - subjects must match provided subjects
  - no topic-level weakness invention (guardrail rejects topic-specific claims like algebra/calculus/grammar when only subject-level scores exist)
- Graceful fallback (deterministic, labeled) on missing key, timeout, rate limit, auth/upstream errors, malformed JSON/invalid schema
- UI labels AI-generated content and shows source/model/warning

### Module 5 — Intelligent Practice System
- Student selects subject (weak subjects suggested) + difficulty
- Generates **5 MCQs** with 4 options, correct answer index, explanation
- AI output validated before display (count/options/correctIndex/explanation/duplicates)
- Student submits answers; score calculated deterministically on server
- Explanations shown for incorrect answers
- Fallback question set used when AI unavailable/invalid

### Module 6 — Academic Analytics
- Deterministic calculations only (SQL/JS): percentages, subject averages, overall average, pass/fail flag
- Flag rule (transparent): **below 50% = needs academic support** (per subject average; also flagged overall)
- Charts: subject averages, progress trend, admin class averages

## Example Scenario (included in seed data)
Student: `student01@test.edu` (Alice Johnson)
- Mathematics: 35%
- English Language: 78%
- Physics: 42%
- Chemistry: 65%
- Biology: 85%
- History: 70%

Computed overall average: **62.50%** (mean of all six subject averages; the five non-History subjects average 61.00%)  
Flagged for support (<50%): **Mathematics, Physics**

## Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── config/          # db pool + schema bootstrap
│   │   ├── controllers/     # auth controller
│   │   ├── middleware/      # JWT auth + RBAC
│   │   ├── routes/          # auth/admin/student/ai/practice routes
│   │   ├── services/        # analytics + AI provider/validation/fallback
│   │   ├── utils/           # CSV parser
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # layout/ui
│   │   ├── pages/           # admin/student/auth/practice pages
│   │   ├── services/        # axios API client
│   │   ├── stores/          # auth store (zustand)
│   │   └── App.jsx
│   ├── .env.example
│   └── package.json
├── database/
│   ├── schema.sql           # MySQL schema + views
│   ├── seed.sql             # synthetic seed data + test accounts
│   └── sample_results.csv   # CSV import sample (valid + invalid rows)
├── sample_results.csv       # copy for easy access
├── docker-compose.yml       # MySQL + phpMyAdmin
├── .env.example
└── README.md
```

## Setup (Local)

### Prerequisites
- Node.js 18+ (Node 20 recommended)
- Docker + Docker Compose (for MySQL) **or** a local MySQL 8 instance
- OpenAI-compatible API credentials (optional — deterministic fallbacks work without them)

### 1) Start MySQL
```bash
docker compose up -d
```
This starts MySQL on `localhost:3306` and phpMyAdmin on `http://localhost:8080`.
`database/schema.sql` and `database/seed.sql` are auto-run **only on first init** (empty volume).

> If you change the schema/seed, or are reusing an old volume and logins fail, reset the database:
> ```bash
> docker compose down -v && docker compose up -d
> ```

**Using a local MySQL 8 instead of Docker:** create the database, then import the SQL files (the connection user needs access to `eduvate`):
```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS eduvate CHARACTER SET utf8mb4;"
mysql -u root -p eduvate < database/schema.sql
mysql -u root -p eduvate < database/seed.sql
```
Make sure the credentials in `backend/.env` match your local MySQL.

### 2) Configure environment
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
Set `JWT_SECRET` to a long random value:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```
To enable real AI, optionally set `AI_API_KEY`, `AI_BASE_URL`, and `AI_MODEL`. The backend starts and all AI routes use deterministic fallbacks when these are unset.

### 3) Install dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 4) Run backend
```bash
cd backend
npm run dev
```
API: `http://localhost:3000/api` (health: `GET /api/health`)

### 5) Run frontend
```bash
cd frontend
npm run dev
```
App: `http://localhost:5173`

### 6) Verify it is running
```bash
curl http://localhost:3000/api/health
```
Then open `http://localhost:5173` and sign in with the seeded accounts below. The backend creates missing tables at startup; the demo accounts come from `database/seed.sql`.

## Linting, Tests, and Production Build

From `backend/`:
```bash
npm run lint     # ESLint
npm test         # Jest + Supertest (uses the configured MySQL; skips with a warning if the DB is unreachable)
```

From `frontend/`:
```bash
npm run lint
npm run build    # static production build in frontend/dist
npm run preview  # serve the production build locally
```

For production, set `NODE_ENV=production` and a strong `JWT_SECRET` (at least 32 characters) in `backend/.env`; the server refuses to start otherwise. Build the frontend with `VITE_API_BASE_URL` pointing at your deployed API.

## Troubleshooting
- **`caching_sha2_password` / public key retrieval error** — already handled in `backend/src/config/database.js` via `allowPublicKeyRetrieval` for local development. Use TLS for production.
- **Login fails with the seeded accounts** — the MySQL volume was initialized with an older seed. Run `docker compose down -v && docker compose up -d`.
- **Port already in use** — change `PORT` (backend), the Vite port, or the published ports in `docker-compose.yml`.
- **AI output says "fallback"** — `AI_API_KEY` is missing or rejected (e.g. `AI_AUTH` in the logs). The app still works using deterministic fallbacks.
- **Frontend shows API/network errors** — confirm `VITE_API_BASE_URL` and `CLIENT_URL` match the hosts you are actually using.

## Test Accounts (synthetic)
- **Admin:** `admin@eduvate.edu` / `Admin@123`
- **Student (example scenario):** `student01@test.edu` / `Student@123`
- Other students: `student02@test.edu` ... `student10@test.edu` / `Student@123`

The backend restores missing demo accounts, subjects, assessments, and scores at startup by default. This seeds both admin and student dashboards without deleting existing records, resetting passwords, or duplicating scores. Set `SEED_DEMO_DATA=false` to disable demo restoration when using real production data.

## CSV Import Format
Required columns:
```csv
student_email,subject_code,assessment_title,max_score,score,assessed_at
```
Example file: `sample_results.csv` (includes intentionally invalid rows to demonstrate validation/reporting).

Import behavior:
- Valid rows are inserted
- Invalid rows are rejected with reasons (no crash)
- Duplicates (same student + assessment) are rejected

## AI Provider Configuration

No AI provider is required. With no provider configuration, feedback and practice routes return deterministic fallback content.

To use an optional OpenAI-compatible provider, set all three values according to the provider's documentation:
```env
AI_API_KEY=your_api_key
AI_BASE_URL=https://your-provider.example/v1
AI_MODEL=your_model_name
```

### Prompt/Response Design
- **Feedback prompt input:** student name + subject averages + overall average + threshold (subject-level only).
- **Feedback output contract:** JSON with `summary`, `strengths[]`, `weaknesses[]`, `recommendations[]`, `disclaimer`.
- **Practice prompt input:** subject, difficulty, count=5, subject-level performance context only.
- **Practice output contract:** JSON with 5 questions, each having `question`, 4 `options`, `correctIndex`, `explanation`.
- **Validation:** server validates structure before returning to UI; invalid AI output triggers fallback.
- **Safety/accuracy rule:** AI never calculates grades/averages and must not invent topic-level weaknesses from subject-only scores.

## API Overview (main)
- Auth: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- Admin: `GET/POST/PUT/DELETE /api/admin/students`, `GET/POST/PUT/DELETE /api/admin/subjects`, `GET /api/admin/analytics/overview`, `POST /api/admin/results/import`, `GET/PUT/DELETE /api/admin/scores`
- Student: `GET /api/student/dashboard`, `GET /api/student/scores`
- AI: `POST /api/ai/feedback`, `GET /api/ai/feedback/history`
- Practice: `GET /api/practice/subjects`, `POST /api/practice/generate`, `POST /api/practice/submit`

## Known Limitations (prototype)
- JWT is stateless (no refresh-token rotation / token blacklist). Logout is client-side token removal.
- CSV import creates assessments automatically when missing (convenient for prototype); production should use stricter assessment pre-creation/approval.
- Practice quizzes are kept in an in-memory, single-instance store with a 2-hour TTL and are scored exactly once using the server-side answer key. Horizontal scaling would need Redis/DB-backed sessions. Practice attempts are not persisted as history (schema has `practice_attempts` for a future extension).
- AI topic-weakness guardrail is heuristic + prompt-constrained; production should add stricter structured tagging.
- No brute-force protection/rate limiting on auth endpoints yet (add `express-rate-limit` or enforce it at a gateway in production).
- Automated tests currently cover the auth flow (Jest + Supertest) and require MySQL; CI would need a MySQL service. Lint and production builds are available for both packages.

## Security Notes
- No real student data; all seed data is synthetic.
- No secrets committed; use `.env` files locally.
- Passwords hashed with bcrypt.
- RBAC enforced on server routes.
- SQL queries parameterized via `mysql2`.
- Practice answer keys never leave the server: the client receives only questions/options and submit scores against the stored key.
- In production the API refuses to start without a strong `JWT_SECRET`, and internal 5xx error details are not returned to clients.
