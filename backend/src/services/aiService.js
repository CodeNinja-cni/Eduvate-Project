const Groq = require('groq-sdk');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY || '' });

const MODEL = process.env.GROQ_MODEL || 'llama-3.1-70b-versatile';

async function generateFeedback({ studentName, scores, subjectAverages }) {
  const prompt = `You are an educational advisor. Given the following student performance data, provide constructive, encouraging feedback in 2-3 short paragraphs. Be specific about strengths and areas for improvement. Label your response as "AI-Generated Advisory".

Student: ${studentName}
Overall Average: ${scores.length ? (scores.reduce((s, x) => s + (x.score / x.max_score) * 100, 0) / scores.length).toFixed(1) : 'N/A'}%
Subject Averages: ${subjectAverages.map((s) => `${s.subject_name}: ${((s.avg_score || 0) * 100).toFixed(1)}%`).join(', ')}

Recent Scores: ${scores.slice(0, 5).map((s) => `${s.subject_name || 'Unknown'}: ${s.score}/${s.max_score}`).join(', ')}`;

  try {
    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: 'You are a helpful educational advisor. Always label your output as AI-Generated Advisory.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 512,
    });
    const text = completion.choices?.[0]?.message?.content?.trim() || '';
    return { feedback: text, provider: 'groq', model: MODEL };
  } catch (err) {
    console.error('Groq API error:', err.message);
    // Fallback: rule-based feedback
    const avg = scores.length
      ? scores.reduce((s, x) => s + (x.score / x.max_score) * 100, 0) / scores.length
      : 0;
    const strengths = subjectAverages.filter((s) => (s.avg_score || 0) * 100 >= 70).map((s) => s.subject_name);
    const weaknesses = subjectAverages.filter((s) => (s.avg_score || 0) * 100 < 70).map((s) => s.subject_name);
    const feedback = `[AI-Generated Advisory — Fallback]\nOverall average: ${avg.toFixed(1)}%. ${
      strengths.length ? `Strengths: ${strengths.join(', ')}.` : ''
    } ${weaknesses.length ? `Areas for improvement: ${weaknesses.join(', ')}.` : ''} Keep practicing and seek help where needed.`;
    return { feedback, provider: 'fallback', model: 'rule-based' };
  }
}

async function generatePracticeQuestion({ subject, difficulty }) {
  const prompt = `Generate a single multiple-choice question for a ${difficulty} level ${subject} assessment. Return ONLY valid JSON with this exact shape:
{"question":"...","options":["A","B","C","D"],"correct_answer":"A","explanation":"..."}`;

  try {
    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: 'You are an educational content generator. Return only valid JSON.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.8,
      max_tokens: 512,
    });
    const text = completion.choices?.[0]?.message?.content?.trim() || '';
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found');
    const parsed = JSON.parse(jsonMatch[0]);
    return { ...parsed, provider: 'groq', model: MODEL };
  } catch (err) {
    console.error('Groq practice gen error:', err.message);
    return {
      question: `Sample ${difficulty} ${subject} question (fallback)`,
      options: ['Option A', 'Option B', 'Option C', 'Option D'],
      correct_answer: 'Option A',
      explanation: 'This is a fallback question generated without AI.',
      provider: 'fallback',
      model: 'rule-based',
    };
  }
}

module.exports = { generateFeedback, generatePracticeQuestion, MODEL };
EOF
echo "AI service created"