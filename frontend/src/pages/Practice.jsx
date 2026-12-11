import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import api from '@/services/api';
import { Loader2, Sparkles, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';

export default function Practice() {
  const [subjects, setSubjects] = useState([]);
  const [subjectId, setSubjectId] = useState('');
  const [difficulty, setDifficulty] = useState('easy');
  const [loading, setLoading] = useState(false);
  const [loadingSubjects, setLoadingSubjects] = useState(true);
  const [error, setError] = useState(null);
  const [quiz, setQuiz] = useState(null); // {questions, subject, ...}
  const [answers, setAnswers] = useState({}); // questionId -> selectedIndex
  const [result, setResult] = useState(null);

  useEffect(() => { (async () => {
    try {
      const res = await api.get('/practice/subjects');
      const list = res.data.subjects || [];
      setSubjects(list);
      const weak = list.find((s) => s.is_weak);
      setSubjectId(String((weak || list[0])?.id || ''));
    } catch (e) { setError(e.response?.data?.error || 'Failed to load subjects'); }
    finally { setLoadingSubjects(false); }
  })(); }, []);

  const generate = async () => {
    if (!subjectId) return;
    setLoading(true); setError(null); setResult(null); setAnswers({}); setQuiz(null);
    try {
      const res = await api.post('/practice/generate', { subjectId: Number(subjectId), difficulty, count: 5 });
      setQuiz(res.data);
    } catch (e) { setError(e.response?.data?.error || 'Failed to generate practice questions'); }
    finally { setLoading(false); }
  };

  const submit = async () => {
    if (!quiz) return;
    const unanswered = quiz.questions.filter((q) => answers[q.id] === undefined);
    if (unanswered.length) { setError(`Please answer all questions (${unanswered.length} remaining).`); return; }
    setLoading(true); setError(null);
    try {
      const payload = {
        quizId: quiz.quizId,
        subjectId: Number(subjectId),
        answers: Object.entries(answers).map(([questionId, selectedIndex]) => ({ questionId, selectedIndex })),
      };
      const res = await api.post('/practice/submit', payload);
      setResult(res.data);
    } catch (e) { setError(e.response?.data?.error || 'Failed to submit answers'); }
    finally { setLoading(false); }
  };

  const selectedSubject = subjects.find((s) => String(s.id) === String(subjectId));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Intelligent Practice System</h1>
        <p className="text-slate-500">Pick a subject (weak subjects are suggested), generate 5 MCQs, then get instant scoring and explanations.</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-brand-600" />Generate Practice</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {loadingSubjects ? <div className="text-sm text-slate-500 flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />Loading subjects...</div> : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
                <select className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.average_percentage == null ? '(no scores)' : `(${Number(s.average_percentage).toFixed(0)}%)`}{s.is_weak ? ' - needs support' : ''}
                    </option>
                  ))}
                </select>
                {selectedSubject?.is_weak && <p className="text-xs text-amber-700 mt-1 flex items-center gap-1"><AlertTriangle className="h-3 w-3" />Recommended: below 50% threshold.</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Difficulty</label>
                <select className="input" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                  <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
                </select>
              </div>
              <div className="flex items-end">
                <Button onClick={generate} disabled={loading || !subjectId} className="w-full">{loading && !quiz ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Generate 5 Questions'}</Button>
              </div>
            </div>
          )}
          <p className="text-xs text-slate-500">AI-generated content is labeled and validated before display. If AI is unavailable, a deterministic fallback is used.</p>
        </CardContent>
      </Card>

      {error && <div className="p-3 rounded-md bg-rose-50 border border-rose-100 text-rose-800 text-sm">{error}</div>}

      {quiz && (
        <Card>
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
              <div>
                <CardTitle>{quiz.subject} Practice ({quiz.difficulty})</CardTitle>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className="px-2 py-1 rounded-full bg-brand-100 text-brand-700 font-medium">AI-Generated</span>
                  <span className="px-2 py-1 rounded-full bg-slate-100 text-slate-700">Source: {quiz.source}</span>
                  {quiz.model && <span className="px-2 py-1 rounded-full bg-slate-100 text-slate-700">Model: {quiz.model}</span>}
                  {quiz.warning && <span className="px-2 py-1 rounded-full bg-amber-100 text-amber-800">{quiz.warning}</span>}
                </div>
              </div>
              <div className="text-sm text-slate-500">5 questions</div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {quiz.questions.map((q, idx) => {
              const detail = result?.details?.find((d) => d.questionId === q.id);
              return (
                <div key={q.id} className="border rounded-lg p-4">
                  <div className="font-medium text-slate-900 mb-3">{idx + 1}. {q.question}</div>
                  <div className="space-y-2">
                    {q.options.map((opt, i) => {
                      const selected = answers[q.id] === i;
                      const isCorrect = detail && i === detail.correctIndex;
                      const isWrongPick = detail && selected && !detail.isCorrect;
                      let cls = 'border-slate-200 hover:bg-slate-50';
                      if (selected && !detail) cls = 'border-brand-500 bg-brand-50';
                      if (isCorrect) cls = 'border-emerald-500 bg-emerald-50';
                      if (isWrongPick) cls = 'border-rose-400 bg-rose-50';
                      return (
                        <label key={i} className={`flex items-start gap-3 p-3 border rounded-lg cursor-pointer ${cls}`}>
                          <input type="radio" name={q.id} checked={selected} disabled={!!result} onChange={() => { setAnswers((p) => ({ ...p, [q.id]: i })); setError(null); }} className="mt-1" />
                          <span className="text-sm text-slate-800"><span className="font-medium mr-1">{String.fromCharCode(65 + i)}.</span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                  {detail && (
                    <div className={`mt-3 p-3 rounded-md text-sm ${detail.isCorrect ? 'bg-emerald-50 border border-emerald-200' : 'bg-rose-50 border border-rose-200'}`}>
                      <div className="flex items-center gap-2 font-medium mb-1">{detail.isCorrect ? <CheckCircle className="h-4 w-4 text-emerald-700" /> : <XCircle className="h-4 w-4 text-rose-700" />}{detail.isCorrect ? 'Correct' : 'Incorrect'}</div>
                      {!detail.isCorrect && <div className="text-slate-700"><span className="font-medium">Correct answer:</span> {String.fromCharCode(65 + detail.correctIndex)}. {q.options[detail.correctIndex]}</div>}
                      <div className="text-slate-700 mt-1"><span className="font-medium">Explanation:</span> {detail.explanation}</div>
                    </div>
                  )}
                </div>
              );
            })}

            {!result ? (
              <Button onClick={submit} disabled={loading} className="w-full">{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Submit Answers'}</Button>
            ) : (
              <div className="p-4 rounded-lg bg-brand-50 border border-brand-200">
                <div className="text-lg font-semibold text-brand-900">Score: {result.correct}/{result.total} ({result.percentage}%)</div>
                <p className="text-sm text-brand-800 mt-1">{result.percentage >= 70 ? 'Good work. Keep practicing to strengthen this subject.' : 'Review the explanations above and try another round on this subject.'}</p>
                <div className="mt-3 flex gap-2">
                  <Button onClick={generate} variant="outline">Generate New Questions</Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
