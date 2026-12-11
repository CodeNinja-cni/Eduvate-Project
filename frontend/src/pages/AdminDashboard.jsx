import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import api from '@/services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Users, BookOpen, FileText, AlertTriangle, Loader2 } from 'lucide-react';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => { (async () => {
    try { setData((await api.get('/admin/analytics/overview')).data); }
    catch (e) { setError(e.response?.data?.error || e.message); }
    finally { setLoading(false); }
  })(); }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-brand-600" /></div>;
  if (error) return <div className="bg-rose-50 border border-rose-200 rounded-lg p-4 text-rose-800 text-sm">{error}</div>;

  const { counts = {}, subjectAverages = [], flaggedStudents = [], recentScores = [], passThreshold } = data || {};
  const chartData = subjectAverages.map((s) => ({ subject: s.subject_code, average: s.class_average == null ? 0 : Number(s.class_average) }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-slate-500">Class performance overview and academic support flags (threshold: {passThreshold}%).</p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/import" className="btn-primary">Import Results CSV</Link>
          <Link to="/admin/students" className="btn-outline">Manage Students</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Kpi icon={Users} label="Students" value={counts.students || 0} />
        <Kpi icon={BookOpen} label="Subjects" value={counts.subjects || 0} />
        <Kpi icon={FileText} label="Assessments" value={counts.assessments || 0} />
        <Kpi icon={AlertTriangle} label="Flagged Students" value={flaggedStudents.length} danger={flaggedStudents.length > 0} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Class Average by Subject</CardTitle></CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="subject" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip formatter={(v) => [`${v}%`, 'Class avg']} />
                  <Bar dataKey="average" fill="#4f46e5" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-amber-600" />Students Needing Support</CardTitle></CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead><tr className="text-left text-slate-500 border-b"><th className="py-2 pr-3">Student</th><th className="py-2 pr-3">Overall</th><th className="py-2">Flagged Subjects</th></tr></thead>
                <tbody>
                  {flaggedStudents.map((s) => (
                    <tr key={s.student_id} className="border-b last:border-0">
                      <td className="py-2 pr-3"><div className="font-medium text-slate-900">{s.full_name}</div><div className="text-xs text-slate-500">{s.email}</div></td>
                      <td className={`py-2 pr-3 font-medium ${Number(s.overall_average) < passThreshold ? 'text-rose-600' : 'text-amber-700'}`}>{Number(s.overall_average).toFixed(2)}%</td>
                      <td className="py-2 text-slate-700">{s.flagged_subjects?.length ? s.flagged_subjects.join(', ') : 'Overall below threshold'}</td>
                    </tr>
                  ))}
                  {flaggedStudents.length === 0 && <tr><td colSpan={3} className="py-6 text-center text-slate-500">No students currently flagged.</td></tr>}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Recent Score Records</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50"><tr>
                <th className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">Student</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">Subject</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">Assessment</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">Score</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">%</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">Date</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-200">
                {recentScores.map((r) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2">{r.student_name}</td>
                    <td className="px-3 py-2">{r.subject_name}</td>
                    <td className="px-3 py-2">{r.assessment_title}</td>
                    <td className="px-3 py-2">{r.score}/{r.max_score}</td>
                    <td className={`px-3 py-2 font-medium ${Number(r.percentage) < passThreshold ? 'text-rose-600' : 'text-emerald-700'}`}>{Number(r.percentage).toFixed(2)}%</td>
                    <td className="px-3 py-2 text-slate-500">{String(r.assessed_at).slice(0,10)}</td>
                  </tr>
                ))}
                {recentScores.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-500">No score records yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, danger }) {
  return (
    <Card className="relative overflow-hidden">
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${danger ? 'from-rose-500 to-amber-500' : 'from-brand-500 to-violet-500'}`} />
      <CardContent className="flex items-center gap-3 p-5">
        <div className={`rounded-xl p-2.5 ${danger ? 'bg-rose-50 text-rose-600' : 'bg-gradient-to-br from-brand-50 to-violet-50 text-brand-600'}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="text-xs text-slate-500">{label}</div>
          <div className={`text-2xl font-bold ${danger ? 'text-rose-600' : 'text-slate-900'}`}>{value}</div>
        </div>
      </CardContent>
    </Card>
  );
}
