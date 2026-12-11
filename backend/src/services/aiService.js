/**
 * AI service (OpenAI-compatible). Server-side only.
 * - Uses real provider when AI_API_KEY is configured.
 * - Validates structured JSON outputs before returning.
 * - Falls back to deterministic, clearly-labeled output on any failure.
 */
const PASS_THRESHOLD = 50;

const AI_API_KEY = process.env.AI_API_KEY || process.env.GROQ_API_KEY || '';
const AI_BASE_URL = (process.env.AI_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, '');
const AI_MODEL = process.env.AI_MODEL || process.env.GROQ_MODEL || 'llama-3.1-8b-instant';
const AI_TIMEOUT_MS = parseInt(process.env.AI_TIMEOUT_MS || '15000', 10);
const AI_MAX_TOKENS = parseInt(process.env.AI_MAX_TOKENS || '1200', 10);
const AI_TEMPERATURE = Number(process.env.AI_TEMPERATURE || '0.2');

function hasProvider() {
  return Boolean(AI_API_KEY && AI_BASE_URL);
}

async function chatJson(systemPrompt, userPrompt) {
  if (!hasProvider()) {
    const err = new Error('AI provider not configured (missing AI_API_KEY)');
    err.code = 'AI_NOT_CONFIGURED';
    throw err;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
  try {
    const resp = await fetch(`${AI_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${AI_API_KEY}`,
      },
      body: JSON.stringify({
        model: AI_MODEL,
        temperature: AI_TEMPERATURE,
        max_tokens: AI_MAX_TOKENS,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        response_format: { type: 'json_object' },
      }),
      signal: controller.signal,
    });

    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      const err = new Error(`AI provider error (${resp.status})`);
      err.code = resp.status === 429 ? 'AI_RATE_LIMIT' : (resp.status === 401 ? 'AI_AUTH' : 'AI_UPSTREAM');
      err.detail = text.slice(0, 300);
      throw err;
    }
    const data = await resp.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content || typeof content !== 'string') throw Object.assign(new Error('AI returned empty content'), { code: 'AI_BAD_RESPONSE' });
    return extractJson(content);
  } catch (e) {
    if (e.name === 'AbortError') throw Object.assign(new Error('AI request timed out'), { code: 'AI_TIMEOUT' });
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

function extractJson(text) {
  const trimmed = String(text).trim();
  try { return JSON.parse(trimmed); } catch (_) { /* fall through to extraction */ }
  const match = trimmed.match(/\{[\s\S]*\}/);
  if (match) {
    try { return JSON.parse(match[0]); } catch (_) { /* fall through to error */ }
  }
  const err = new Error('AI returned malformed JSON');
  err.code = 'AI_BAD_JSON';
  throw err;
}

function normalizeSubjectName(name) { return String(name || '').trim().toLowerCase(); }

// ---------------- Feedback (Module 4) ----------------
function buildFeedbackFallback({ studentName, subjectAverages, overallAverage }) {
  const strengths = subjectAverages.filter((s) => Number(s.average_percentage) >= PASS_THRESHOLD)
    .map((s) => ({ subject: s.subject_name, reason: `Average is ${Number(s.average_percentage).toFixed(2)}% (>= ${PASS_THRESHOLD}% threshold).` }));
  const weaknesses = subjectAverages.filter((s) => Number(s.average_percentage) < PASS_THRESHOLD)
    .map((s) => ({ subject: s.subject_name, reason: `Average is ${Number(s.average_percentage).toFixed(2)}% (below ${PASS_THRESHOLD}% threshold).`, evidence: 'Based on subject-level assessment averages only.' }));
  const recommendations = weaknesses.map((w) => ({
    subject: w.subject,
    action: `Review ${w.subject} fundamentals, practice past questions, and focus on weak assessment areas identified by your teacher. Use the practice generator for ${w.subject}.`,
    priority: 'high',
  }));
  if (recommendations.length === 0 && strengths.length > 0) {
    recommendations.push({ subject: strengths[0].subject, action: 'Maintain performance with spaced revision and mixed practice questions.', priority: 'low' });
  }
  return {
    summary: `${studentName} has an overall average of ${Number(overallAverage).toFixed(2)}%. ${weaknesses.length ? `Support is recommended in: ${weaknesses.map(w=>w.subject).join(', ')}.` : 'No subjects are below the 50% support threshold.'}`,
    strengths,
    weaknesses,
    recommendations,
    disclaimer: 'AI-generated advisory (deterministic fallback based on provided subject scores).',
    source: 'fallback',
    model: 'rule-based',
  };
}

function validateFeedback(payload, subjectAverages) {
  const allowed = new Set(subjectAverages.map((s) => normalizeSubjectName(s.subject_name)));
  if (!payload || typeof payload !== 'object') return 'Feedback is not an object';
  if (typeof payload.summary !== 'string' || !payload.summary.trim()) return 'summary is required';
  if (!Array.isArray(payload.strengths) || !Array.isArray(payload.weaknesses) || !Array.isArray(payload.recommendations)) return 'strengths/weaknesses/recommendations must be arrays';
  for (const item of [...payload.strengths, ...payload.weaknesses, ...payload.recommendations]) {
    if (!item || typeof item !== 'object' || typeof item.subject !== 'string') return 'Each feedback item must include subject';
    if (!allowed.has(normalizeSubjectName(item.subject))) return `Feedback references unknown subject: ${item.subject}`;
  }
  for (const w of payload.weaknesses) {
    if (typeof w.reason !== 'string' || !w.reason.trim()) return 'Weakness reason is required';
    // Guardrail: no invented topic-level claims when only subject scores exist.
    const reason = w.reason.toLowerCase();
    const topicHints = ['algebra', 'calculus', 'geometry', 'grammar', 'essay', 'thermodynamics', 'mechanics', 'optics', 'organic', 'genetics', 'ecology'];
    if (topicHints.some((t) => reason.includes(t))) return 'Weakness reason contains topic-level claim not supported by subject-only scores';
  }
  for (const r of payload.recommendations) {
    if (typeof r.action !== 'string' || !r.action.trim()) return 'Recommendation action is required';
    if (!['high', 'medium', 'low'].includes(String(r.priority || '').toLowerCase())) return 'Recommendation priority must be high|medium|low';
  }
  return null;
}

async function generateFeedback({ studentName, subjectAverages, overallAverage }) {
  const fallback = () => buildFeedbackFallback({ studentName, subjectAverages, overallAverage });
  if (!subjectAverages || subjectAverages.length === 0) {
    return { ...fallback(), summary: `${studentName} has no recorded scores yet. Import or add scores to generate feedback.` };
  }
  if (!hasProvider()) return fallback();

  const system = `You are an educational analytics assistant. You MUST return ONLY valid JSON.
Rules:
- Use ONLY the subject-level averages provided. Do NOT invent topic-level weaknesses (no mentioning algebra/calculus/grammar/etc.).
- Do NOT calculate averages; use the numbers given.
- Be constructive and specific to subjects.
- Output schema:
{"summary":string,"strengths":[{"subject":string,"reason":string}],"weaknesses":[{"subject":string,"reason":string,"evidence":"Based on subject-level assessment averages only."}],"recommendations":[{"subject":string,"action":string,"priority":"high|medium|low"}],"disclaimer":"AI-generated advisory based on provided subject scores."}`;
  const user = JSON.stringify({ studentName, overallAverage, passThreshold: PASS_THRESHOLD, subjectAverages });

  try {
    const parsed = await chatJson(system, user);
    const err = validateFeedback(parsed, subjectAverages);
    if (err) throw Object.assign(new Error(err), { code: 'AI_INVALID_SCHEMA' });
    parsed.source = 'ai';
    parsed.model = AI_MODEL;
    parsed.disclaimer = parsed.disclaimer || 'AI-generated advisory based on provided subject scores.';
    // normalize priorities
    parsed.recommendations = parsed.recommendations.map((r) => ({ ...r, priority: String(r.priority).toLowerCase() }));
    return parsed;
  } catch (e) {
    console.error('AI feedback fallback:', e.code || e.message);
    const fb = fallback();
    fb.warning = friendlyAiError(e);
    return fb;
  }
}

// ---------------- Practice (Module 5) ----------------
function buildPracticeFallback({ subjectName, difficulty, count = 5 }) {
  const bank = {
    Mathematics: [
      { q: 'What is the value of x if 2x + 6 = 14?', options: ['3', '4', '5', '6'], correctIndex: 1, explanation: '2x = 8, so x = 4.' },
      { q: 'What is 15% of 200?', options: ['15', '20', '30', '45'], correctIndex: 2, explanation: '15% of 200 = 0.15 × 200 = 30.' },
      { q: 'Which is a prime number?', options: ['9', '15', '17', '21'], correctIndex: 2, explanation: '17 has only factors 1 and 17.' },
      { q: 'Solve: 3/4 + 1/4 = ?', options: ['1', '3/8', '4/8', '2'], correctIndex: 0, explanation: 'Same denominator: (3+1)/4 = 1.' },
      { q: 'What is the area of a rectangle with length 8 and width 3?', options: ['11', '22', '24', '26'], correctIndex: 2, explanation: 'Area = length × width = 8 × 3 = 24.' },
    ],
    Physics: [
      { q: 'What is the SI unit of force?', options: ['Joule', 'Newton', 'Watt', 'Pascal'], correctIndex: 1, explanation: 'Force is measured in Newtons (N).' },
      { q: 'Speed is calculated as?', options: ['Distance × Time', 'Distance / Time', 'Time / Distance', 'Mass × Acceleration'], correctIndex: 1, explanation: 'Speed = distance divided by time.' },
      { q: 'Which quantity has both magnitude and direction?', options: ['Speed', 'Mass', 'Velocity', 'Temperature'], correctIndex: 2, explanation: 'Velocity is a vector quantity.' },
      { q: 'What is the acceleration due to gravity on Earth (approx.)?', options: ['5.8 m/s²', '9.8 m/s²', '11.2 m/s²', '15 m/s²'], correctIndex: 1, explanation: 'Standard gravity is approximately 9.8 m/s².' },
      { q: 'Ohm’s law is?', options: ['V = IR', 'P = mv', 'F = ma', 'E = mc²'], correctIndex: 0, explanation: 'Voltage equals current times resistance.' },
    ],
    Chemistry: [
      { q: 'What is the chemical symbol for water?', options: ['O2', 'H2O', 'CO2', 'NaCl'], correctIndex: 1, explanation: 'Water is composed of two hydrogen atoms and one oxygen atom.' },
      { q: 'Which particle has a negative charge?', options: ['Proton', 'Neutron', 'Electron', 'Nucleus'], correctIndex: 2, explanation: 'Electrons carry negative charge.' },
      { q: 'pH less than 7 indicates a(n)?', options: ['Base', 'Acid', 'Neutral solution', 'Salt'], correctIndex: 1, explanation: 'Acids have pH below 7.' },
      { q: 'What is NaCl commonly known as?', options: ['Sugar', 'Baking soda', 'Table salt', 'Vinegar'], correctIndex: 2, explanation: 'NaCl is sodium chloride (table salt).' },
      { q: 'Which gas do plants absorb for photosynthesis?', options: ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Hydrogen'], correctIndex: 2, explanation: 'Plants absorb carbon dioxide and release oxygen.' },
    ],
    Biology: [
      { q: 'What is the powerhouse of the cell?', options: ['Nucleus', 'Mitochondria', 'Ribosome', 'Cell wall'], correctIndex: 1, explanation: 'Mitochondria produce ATP energy.' },
      { q: 'DNA carries?', options: ['Water', 'Genetic information', 'Oxygen', 'Minerals'], correctIndex: 1, explanation: 'DNA stores genetic instructions.' },
      { q: 'Which organ pumps blood?', options: ['Lungs', 'Liver', 'Heart', 'Kidney'], correctIndex: 2, explanation: 'The heart pumps blood through the body.' },
      { q: 'Photosynthesis mainly occurs in?', options: ['Roots', 'Leaves', 'Stem', 'Seeds'], correctIndex: 1, explanation: 'Leaves contain chloroplasts for photosynthesis.' },
      { q: 'Humans have how many chromosomes in most cells?', options: ['23', '44', '46', '48'], correctIndex: 2, explanation: 'Most human cells have 46 chromosomes.' },
    ],
    'English Language': [
      { q: 'Which word is a noun?', options: ['Quickly', 'Happiness', 'Run', 'Blue'], correctIndex: 1, explanation: 'Happiness names a thing/idea.' },
      { q: 'Choose the correct sentence.', options: ['She go to school.', 'She goes to school.', 'She going to school.', 'She gone to school.'], correctIndex: 1, explanation: 'Subject-verb agreement: She goes.' },
      { q: 'What is a synonym for "happy"?', options: ['Sad', 'Joyful', 'Angry', 'Tired'], correctIndex: 1, explanation: 'Joyful means happy.' },
      { q: 'Which punctuation ends a question?', options: ['Period', 'Comma', 'Question mark', 'Exclamation mark'], correctIndex: 2, explanation: 'Questions end with a question mark.' },
      { q: 'Identify the verb: "They played football."', options: ['They', 'played', 'football', 'None'], correctIndex: 1, explanation: '"Played" is the action.' },
    ],
    History: [
      { q: 'In which year did World War II end?', options: ['1918', '1939', '1945', '1963'], correctIndex: 2, explanation: 'World War II ended in 1945.' },
      { q: 'The Cold War was primarily between the USA and which other superpower?', options: ['China', 'Germany', 'The Soviet Union', 'Japan'], correctIndex: 2, explanation: 'The Cold War was mainly a US–Soviet rivalry.' },
      { q: 'Who was the first President of the United States?', options: ['Thomas Jefferson', 'George Washington', 'Abraham Lincoln', 'John Adams'], correctIndex: 1, explanation: 'George Washington served as the first US President.' },
      { q: 'The Great Wall was built in which country?', options: ['India', 'China', 'Egypt', 'Greece'], correctIndex: 1, explanation: 'The Great Wall is in China.' },
      { q: 'What event began in 1789 in France?', options: ['Industrial Revolution', 'French Revolution', 'Renaissance', 'Reformation'], correctIndex: 1, explanation: 'The French Revolution began in 1789.' },
    ],
  };
  // Generic, subject-neutral fallback. Used when no subject-specific bank
  // exists so we never show questions for the wrong subject.
  const generic = [
    { q: 'Which study technique best supports long-term retention?', options: ['Passive rereading', 'Spaced retrieval practice', 'Highlighting only', 'Cramming once'], correctIndex: 1, explanation: 'Spaced retrieval practice strengthens long-term memory.' },
    { q: 'What is the best first step when tackling a difficult topic?', options: ['Skip it entirely', 'Break it into smaller parts', 'Memorise answers only', 'Wait until the exam'], correctIndex: 1, explanation: 'Breaking a topic into smaller parts makes it manageable.' },
    { q: 'Which is a reliable sign that you understand a concept?', options: ['You can explain it in your own words', 'You have highlighted the textbook', 'You copied the notes', 'You read it once'], correctIndex: 0, explanation: 'Explaining in your own words demonstrates understanding.' },
    { q: 'How often should you review material to combat forgetting?', options: ['Once only', 'At increasing intervals', 'Never', 'Only before the exam'], correctIndex: 1, explanation: 'Spaced review at increasing intervals reduces forgetting.' },
    { q: 'What should you do after getting a practice question wrong?', options: ['Ignore it', 'Study the explanation and retry later', 'Memorise the letter only', 'Give up'], correctIndex: 1, explanation: 'Reviewing the explanation and retrying reinforces learning.' },
  ];

  const lookup = Object.keys(bank).find((key) => key.toLowerCase() === String(subjectName).toLowerCase());
  const matched = lookup ? bank[lookup] : null;
  const base = matched || generic;
  const questions = base.slice(0, count).map((item, idx) => ({
    id: `q${idx + 1}`,
    question: item.q,
    options: item.options,
    correctIndex: item.correctIndex,
    explanation: item.explanation,
  }));
  const result = {
    subject: subjectName,
    difficulty,
    questions,
    source: 'fallback',
    model: 'rule-based',
    disclaimer: 'AI-generated practice (deterministic fallback).',
  };
  if (!matched) {
    result.warning = `No subject-specific fallback bank is available for "${subjectName}" yet. Showing general study-skills questions. Configure AI_API_KEY for subject-specific questions.`;
  }
  return result;
}

function validatePractice(payload, { subjectName, count }) {
  if (!payload || typeof payload !== 'object') return 'Practice payload is not an object';
  if (!Array.isArray(payload.questions)) return 'questions must be an array';
  if (payload.questions.length !== count) return `Expected exactly ${count} questions`;
  const seen = new Set();
  for (const [i, q] of payload.questions.entries()) {
    if (!q || typeof q !== 'object') return `Question ${i + 1} is invalid`;
    if (typeof q.question !== 'string' || !q.question.trim()) return `Question ${i + 1} missing text`;
    const key = q.question.trim().toLowerCase();
    if (seen.has(key)) return `Duplicate question text at ${i + 1}`;
    seen.add(key);
    if (!Array.isArray(q.options) || q.options.length !== 4) return `Question ${i + 1} must have 4 options`;
    if (q.options.some((o) => typeof o !== 'string' || !o.trim())) return `Question ${i + 1} has invalid option`;
    const optSet = new Set(q.options.map((o) => o.trim().toLowerCase()));
    if (optSet.size !== 4) return `Question ${i + 1} has duplicate options`;
    if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3) return `Question ${i + 1} correctIndex must be 0-3`;
    if (typeof q.explanation !== 'string' || !q.explanation.trim()) return `Question ${i + 1} missing explanation`;
  }
  // subject/difficulty are advisory; normalize
  if (payload.subject && normalizeSubjectName(payload.subject) !== normalizeSubjectName(subjectName)) {
    // allow but normalize
  }
  if (payload.difficulty && !['easy','medium','hard'].includes(String(payload.difficulty).toLowerCase())) return 'Invalid difficulty';
  return null;
}

async function generatePracticeQuestions({ subjectName, difficulty = 'easy', count = 5, performanceContext = '' }) {
  const fallback = () => buildPracticeFallback({ subjectName, difficulty, count });
  if (!hasProvider()) return fallback();
  const system = `You generate educational multiple-choice practice questions. Return ONLY valid JSON.
Rules:
- Generate exactly ${count} questions for the given subject and difficulty.
- Use only subject-level context; do NOT claim topic-level weaknesses.
- Each question must have exactly 4 options and one correct answer.
- Keep questions clear and age-appropriate.
Schema:
{"subject":string,"difficulty":"easy|medium|hard","questions":[{"question":string,"options":[string,string,string,string],"correctIndex":0,"explanation":string}]}`;
  const user = JSON.stringify({ subject: subjectName, difficulty, count, performanceContext: performanceContext || `Subject-level performance context only for ${subjectName}.` });

  try {
    const parsed = await chatJson(system, user);
    // normalize
    parsed.questions = (parsed.questions || []).map((q, i) => ({
      id: `q${i + 1}`,
      question: String(q.question || '').trim(),
      options: Array.isArray(q.options) ? q.options.map((o) => String(o).trim()) : [],
      correctIndex: Number(q.correctIndex),
      explanation: String(q.explanation || '').trim(),
    }));
    const err = validatePractice(parsed, { subjectName, difficulty, count });
    if (err) throw Object.assign(new Error(err), { code: 'AI_INVALID_SCHEMA' });
    parsed.subject = subjectName;
    parsed.difficulty = difficulty;
    parsed.source = 'ai';
    parsed.model = AI_MODEL;
    parsed.disclaimer = 'AI-generated practice questions based on selected subject and difficulty.';
    return parsed;
  } catch (e) {
    console.error('AI practice fallback:', e.code || e.message);
    const fb = fallback();
    fb.warning = [fb.warning, friendlyAiError(e)].filter(Boolean).join(' ');
    return fb;
  }
}

function friendlyAiError(e) {
  const code = e?.code;
  if (code === 'AI_NOT_CONFIGURED') return 'AI provider is not configured. Showing deterministic fallback.';
  if (code === 'AI_RATE_LIMIT') return 'AI provider rate limit reached. Showing deterministic fallback.';
  if (code === 'AI_TIMEOUT') return 'AI provider timed out. Showing deterministic fallback.';
  if (code === 'AI_AUTH') return 'AI provider authentication failed. Check API key. Showing deterministic fallback.';
  if (code === 'AI_BAD_JSON' || code === 'AI_INVALID_SCHEMA' || code === 'AI_BAD_RESPONSE') return 'AI returned invalid output. Showing deterministic fallback.';
  return 'AI service unavailable. Showing deterministic fallback.';
}

module.exports = { generateFeedback, generatePracticeQuestions, hasProvider, PASS_THRESHOLD, AI_MODEL };
