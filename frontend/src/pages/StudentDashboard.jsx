import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import api from '@/services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import { BookOpen, Loader2, AlertTriangle, Sparkles, TrendingUp } from 'lucide-react';

export default function StudentDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [aiError, setAiError] = useState(null);

  useEffect(() => { load(); }, []);
  async function load() {
    try { setData((await api.get('/student/dashboard')).data); }
    catch (e) { setError(e.response?.data?.error || e.message); }
    finally { setLoading(false); }
  }

  async function generateFeedback() {
    setAiLoading(true); setAiError(null);
    try { setFeedback((await api.post('/ai/feedback')).data.feedback); }
    catch (e) { setAiError(e.response?.data?.error || e.message); }
    finally { setAiLoading(false); }
  }

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-brand-600" /></div>;
  if (error) return <div className="bg-rose-50 border border-rose-200 rounded-lg p-4 text-rose-800 text-sm">{error}</div>;

  const { subjectAverages = [], scores = [], overallAverage, weakSubjects = [], strongSubjects = [], trend = [], passThreshold } = data || {};
  const chartData = subjectAverages.map((s) => ({ subject: s.subject_code || s.subject_name, average: Number(s.average_percentage), fill: Number(s.average_percentage) < passThreshold ? '#f43f5e' : '#6366f1' }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Student Dashboard</h1>
          <p className="text-slate-500">Your performance, trends, and AI study guidance.</p>
        </div>
        <Link to="/practice" className="btn-primary">Practice weak subjects</Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Stat title="Overall Average" value={`${overallAverage ?? 0}%`} note="Across subject averages" />
        <Stat title="Subjects" value={subjectAverages.length} note="With recorded scores" />
        <Stat title="Assessments" value={scores.length} note="Total score records" />
        <Stat title="Needs Support" value={weakSubjects.length} note={`Below ${passThreshold}%`} danger={weakSubjects.length > 0} />
      </div>

      {weakSubjects.length > 0 && (
        <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          <AlertTriangle className="h-5 w-5 mt-0.5 shrink-0" />
          <div><span className="font-medium">Flagged for support:</span> {weakSubjects.join(', ')}. Focus practice and revision on these subjects.</div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Subject Averages</CardTitle></CardHeader>
          <CardContent>
            {chartData.length ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ left: 0, right: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="subject" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip formatter={(v) => [`${v}%`, 'Average']} />
                    <Bar dataKey="average" radius={[4,4,0,0]} fill="#6366f1" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : <EmptyState icon={BookOpen} text="No scores recorded yet." />}
            <p className="text-xs text-slate-500 mt-2">Red/blue meaning is based on the {passThreshold}% threshold (computed deterministically).</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5" />Progress Trend</CardTitle></CardHeader>
          <CardContent>
            {trend.length ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip formatter={(v) => [`${v}%`, 'Average']} />
                    <Legend />
                    <Line type="monotone" dataKey="average" stroke="#4f46e5" strokeWidth={2} dot />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : <EmptyState icon={TrendingUp} text="Trend appears after scores are recorded." />}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-brand-600" />AI Feedback & Recommendations</CardTitle>
            <p className="text-xs text-slate-500 mt-1">AI-generated advisory based on subject-level scores only. Scores/averages are calculated deterministically.</p>
          </div>
          <Button onClick={generateFeedback} disabled={aiLoading}>{aiLoading ? 'Generating...' : (feedback ? 'Refresh feedback' : 'Generate feedback')}</Button>
        </CardHeader>
        <CardContent>
          {aiError && <div className="mb-3 text-sm text-rose-700 bg-rose-50 border border-rose-100 rounded p-3">{aiError}</div>}
          {!feedback && <p className="text-sm text-slate-500">Click "Generate feedback" to get personalized study guidance.</p>}
          {feedback && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-xs px-2 py-1 rounded-full bg-brand-100 text-brand-700 font-medium">AI-Generated</span>
                <span className="text-xs px-2 py-1 rounded-full bg-slate-100 text-slate-700">Source: {feedback.source}</span>
                {feedback.model && <span className="text-xs px-2 py-1 rounded-full bg-slate-100 text-slate-700">Model: {feedback.model}</span>}
                {feedback.warning && <span className="text-xs px-2 py-1 rounded-full bg-amber-100 text-amber-800">{feedback.warning}</span>}
              </div>
              <p className="text-sm text-slate-800 leading-relaxed">{feedback.summary}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium text-emerald-700 mb-2">Strengths</h4>
                  <ul className="space-y-2 text-sm">{(feedback.strengths||[]).length ? feedback.strengths.map((s,i)=><li key={i} className="p-2 bg-emerald-50 rounded border border-emerald-100"><span className="font-medium">{s.subject}:</span> {s.reason}</li>) : <li className="text-slate-500">No strong subjects yet.</li>}</ul>
                </div>
                <div>
                  <h4 className="font-medium text-amber-700 mb-2">Needs support</h4>
                  <ul className="space-y-2 text-sm">{(feedback.weaknesses||[]).length ? feedback.weaknesses.map((w,i)=><li key={i} className="p-2 bg-amber-50 rounded border border-amber-100"><span className="font-medium">{w.subject}:</span> {w.reason}<div className="text-xs text-slate-500 mt-1">{w.evidence}</div></li>) : <li className="text-slate-500">No subjects below threshold.</li>}</ul>
                </div>
              </div>
              <div>
                <h4 className="font-medium text-slate-900 mb-2">Recommendations</h4>
                <ul className="space-y-2 text-sm">{(feedback.recommendations||[]).map((r,i)=><li key={i} className="p-3 bg-slate-50 rounded border flex gap-2"><span className={`text-xs px-2 py-0.5 rounded-full h-fit ${r.priority==='high'?'bg-rose-100 text-rose-700':r.priority==='medium'?'bg-amber-100 text-amber-700':'bg-emerald-100 text-emerald-700'}`}>{r.priority}</span><div><span className="font-medium">{r.subject}:</span> {r.action}</div></li>)}</ul>
              </div>
              <p className="text-xs text-slate-500">{feedback.disclaimer}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Recent Scores</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50"><tr><th className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">Subject</th><th className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">Assessment</th><th className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">Score</th><th className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">%</th><th className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">Date</th></tr></thead>
              <tbody className="divide-y divide-slate-200">
                {scores.slice(0, 12).map((s) => {
                  const pct = Number(s.percentage);
                  return (
                    <tr key={s.id}>
                      <td className="px-3 py-2">{s.subject_name}</td>
                      <td className="px-3 py-2">{s.assessment_title}</td>
                      <td className="px-3 py-2">{s.score}/{s.max_score}</td>
                      <td className={`px-3 py-2 font-medium ${pct < passThreshold ? 'text-rose-600' : 'text-emerald-700'}`}>{pct}%</td>
                      <td className="px-3 py-2 text-slate-500">{String(s.assessed_at).slice(0,10)}</td>
                    </tr>
                  );
                })}
                {scores.length === 0 && <tr><td colSpan={5} className="px-3 py-6 text-center text-slate-500">No scores yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ title, value, note, danger }) {
  return (
    <Card className="relative overflow-hidden">
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${danger ? 'from-rose-500 to-amber-500' : 'from-brand-500 to-violet-500'}`} />
      <CardContent className="p-5">
        <div className="text-sm text-slate-500">{title}</div>
        <div className={`mt-1 text-3xl font-bold ${danger ? 'text-rose-600' : 'text-slate-900'}`}>{value}</div>
        <div className="mt-1 text-xs text-slate-500">{note}</div>
      </CardContent>
    </Card>
  );
}
function EmptyState({ icon: Icon, text }) {
  return <div className="flex flex-col items-center justify-center py-12 text-slate-500"><Icon className="h-10 w-10 mb-2 opacity-40" /><p className="text-sm">{text}</p></div>;
}
