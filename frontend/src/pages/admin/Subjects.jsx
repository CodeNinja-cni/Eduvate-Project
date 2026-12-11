import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import api from '@/services/api';
import { Plus, Trash2, Edit3, X, AlertCircle, CheckCircle } from 'lucide-react';

const INITIAL = { name: '', code: '', description: '' };

export default function AdminSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(INITIAL);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try { setSubjects((await api.get('/admin/subjects')).data.subjects || []); }
    catch (e) { setError(e.response?.data?.error || 'Failed to load subjects'); }
  };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault(); setSubmitting(true); setError(null);
    try {
      if (editing && form.id) { await api.put(`/admin/subjects/${form.id}`, form); setSuccess('Subject updated'); }
      else { await api.post('/admin/subjects', form); setSuccess('Subject created'); }
      setOpen(false); setForm(INITIAL); setEditing(false); await load();
    } catch (err) { setError(err.response?.data?.error || 'Save failed'); }
    finally { setSubmitting(false); }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this subject? Related assessments/scores will also be removed.')) return;
    try { await api.delete(`/admin/subjects/${id}`); setSuccess('Subject deleted'); await load(); }
    catch (err) { setError(err.response?.data?.error || 'Delete failed'); }
  };

  const openCreate = () => { setForm(INITIAL); setEditing(false); setOpen(true); setError(null); setSuccess(null); };
  const openEdit = (s) => { setForm({ id: s.id, name: s.name || '', code: s.code || '', description: s.description || '' }); setEditing(true); setOpen(true); setError(null); setSuccess(null); };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div><h1 className="text-2xl font-bold text-slate-900">Subject Management</h1><p className="text-slate-500">Manage subjects used for assessments, analytics, and practice.</p></div>
        <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" /> Add Subject</Button>
      </div>
      {success && <div className="flex items-center gap-2 px-4 py-3 rounded-md bg-emerald-50 border border-emerald-100 text-emerald-800 text-sm"><CheckCircle className="h-4 w-4" /> {success}</div>}
      {error && <div className="flex items-center gap-2 px-4 py-3 rounded-md bg-rose-50 border border-rose-100 text-rose-800 text-sm"><AlertCircle className="h-4 w-4" /> {error}</div>}

      <Card><CardHeader><CardTitle>Subjects</CardTitle></CardHeader><CardContent>
        <div className="overflow-x-auto"><table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50"><tr>
            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Name</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Code</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Description</th>
            <th className="px-4 py-3 text-right text-xs font-medium text-slate-500 uppercase">Actions</th>
          </tr></thead>
          <tbody className="bg-white divide-y divide-slate-200">
            {subjects.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3 font-medium text-slate-900">{s.name}</td>
                <td className="px-4 py-3 text-slate-500 font-mono">{s.code}</td>
                <td className="px-4 py-3 text-slate-500">{s.description || '—'}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(s)}><Edit3 className="h-4 w-4 mr-1" />Edit</Button>
                  <Button variant="destructive" size="sm" onClick={() => remove(s.id)}><Trash2 className="h-4 w-4 mr-1" />Delete</Button>
                </td>
              </tr>
            ))}
            {subjects.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">No subjects found.</td></tr>}
          </tbody>
        </table></div>
      </CardContent></Card>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="relative bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">{editing ? 'Edit Subject' : 'Add Subject'}</h2>
              <Button variant="outline" size="sm" onClick={() => setOpen(false)}><X className="h-4 w-4" /></Button>
            </div>
            <form onSubmit={submit} className="space-y-4">
              <div><label className="block text-sm font-medium text-slate-700 mb-1">Subject Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
              <div><label className="block text-sm font-medium text-slate-700 mb-1">Code</label><input className="input font-mono" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required placeholder="MATH" /></div>
              <div><label className="block text-sm font-medium text-slate-700 mb-1">Description (optional)</label><textarea className="input min-h-[80px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : (editing ? 'Update' : 'Create')}</Button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
