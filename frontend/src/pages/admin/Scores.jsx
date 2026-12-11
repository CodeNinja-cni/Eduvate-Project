import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import api from '@/services/api';
import { Trash2, Save, AlertCircle, CheckCircle } from 'lucide-react';

export default function AdminScores() {
  const [scores, setScores] = useState([]);
  const [editing, setEditing] = useState(null);
  const [value, setValue] = useState('');
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);

  const load = async () => {
    try { setScores((await api.get('/admin/scores')).data.scores || []); }
    catch (e) { setErr(e.response?.data?.error || 'Failed to load scores'); }
  };
  useEffect(() => { load(); }, []);

  const save = async (row) => {
    setErr(null); setMsg(null);
    try {
      await api.put(`/admin/scores/${row.id}`, { score: Number(value) });
      setMsg('Score updated'); setEditing(null); load();
    } catch (e) { setErr(e.response?.data?.error || 'Update failed'); }
  };
  const del = async (id) => {
    if (!window.confirm('Delete this score record?')) return;
    setErr(null); setMsg(null);
    try { await api.delete(`/admin/scores/${id}`); setMsg('Score deleted'); load(); }
    catch (e) { setErr(e.response?.data?.error || 'Delete failed'); }
  };

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-slate-900">Score Management</h1><p className="text-slate-500">View, edit, or delete imported/result records.</p></div>
      {msg && <div className="flex items-center gap-2 px-4 py-3 rounded-md bg-emerald-50 border border-emerald-100 text-emerald-800 text-sm"><CheckCircle className="h-4 w-4" />{msg}</div>}
      {err && <div className="flex items-center gap-2 px-4 py-3 rounded-md bg-rose-50 border border-rose-100 text-rose-800 text-sm"><AlertCircle className="h-4 w-4" />{err}</div>}
      <Card><CardHeader><CardTitle>All Scores</CardTitle></CardHeader><CardContent>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50"><tr>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">Student</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">Subject</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">Assessment</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">Score</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">%</th>
              <th className="px-3 py-2 text-right text-xs font-medium text-slate-500 uppercase">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-200">
              {scores.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2"><div>{r.student_name}</div><div className="text-xs text-slate-500">{r.student_email}</div></td>
                  <td className="px-3 py-2">{r.subject_name}</td>
                  <td className="px-3 py-2"><div>{r.assessment_title}</div><div className="text-xs text-slate-500">{String(r.assessed_at).slice(0,10)}</div></td>
                  <td className="px-3 py-2">
                    {editing === r.id ? (
                      <div className="flex items-center gap-2">
                        <input type="number" min="0" max={r.max_score} step="0.01" className="input w-24" value={value} onChange={(e) => setValue(e.target.value)} />
                        <span className="text-slate-500">/ {r.max_score}</span>
                      </div>
                    ) : <span>{r.score} / {r.max_score}</span>}
                  </td>
                  <td className={`px-3 py-2 font-medium ${Number(r.percentage) < 50 ? 'text-rose-600' : 'text-emerald-700'}`}>{Number(r.percentage).toFixed(2)}%</td>
                  <td className="px-3 py-2 text-right space-x-2">
                    {editing === r.id ? (
                      <>
                        <Button size="sm" onClick={() => save(r)}><Save className="h-4 w-4 mr-1" />Save</Button>
                        <Button size="sm" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
                      </>
                    ) : (
                      <>
                        <Button size="sm" variant="outline" onClick={() => { setEditing(r.id); setValue(String(r.score)); }}>Edit</Button>
                        <Button size="sm" variant="destructive" onClick={() => del(r.id)}><Trash2 className="h-4 w-4" /></Button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {scores.length === 0 && <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-500">No scores found.</td></tr>}
            </tbody>
          </table>
        </div>
      </CardContent></Card>
    </div>
  );
}
