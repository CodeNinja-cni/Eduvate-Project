import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import api from '@/services/api';
import { Plus, Trash2, Edit3, X, AlertCircle, CheckCircle } from 'lucide-react';

const INITIAL = { name: '', email: '', password: '' };

export default function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(INITIAL);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try { setStudents((await api.get('/admin/students')).data.students || []); }
    catch (e) { setError(e.response?.data?.error || 'Failed to load students'); }
  };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault(); setSubmitting(true); setError(null);
    try {
      if (editing && form.id) {
        const payload = { name: form.name, email: form.email };
        if (form.password) payload.password = form.password;
        await api.put(`/admin/students/${form.id}`, payload);
        setSuccess('Student updated');
      } else {
        await api.post('/admin/students', form);
        setSuccess('Student created');
      }
      setOpen(false); setForm(INITIAL); setEditing(false); await load();
    } catch (err) { setError(err.response?.data?.error || 'Save failed'); }
    finally { setSubmitting(false); }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this student and all related scores?')) return;
    try { await api.delete(`/admin/students/${id}`); setSuccess('Student deleted'); await load(); }
    catch (err) { setError(err.response?.data?.error || 'Delete failed'); }
  };

  const openCreate = () => { setForm(INITIAL); setEditing(false); setOpen(true); setError(null); setSuccess(null); };
  const openEdit = (s) => { setForm({ id: s.id, name: s.name || '', email: s.email || '', password: '' }); setEditing(true); setOpen(true); setError(null); setSuccess(null); };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div><h1 className="text-2xl font-bold text-slate-900">Student Management</h1><p className="text-slate-500">Create, edit, and remove student accounts.</p></div>
        <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" /> Add Student</Button>
      </div>
      {success && <div className="flex items-center gap-2 px-4 py-3 rounded-md bg-emerald-50 border border-emerald-100 text-emerald-800 text-sm"><CheckCircle className="h-4 w-4" /> {success}</div>}
      {error && <div className="flex items-center gap-2 px-4 py-3 rounded-md bg-rose-50 border border-rose-100 text-rose-800 text-sm"><AlertCircle className="h-4 w-4" /> {error}</div>}

      <Card><CardHeader><CardTitle>Students</CardTitle></CardHeader><CardContent>
        <div className="overflow-x-auto"><table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50"><tr>
            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Name</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Email</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Overall Avg</th>
            <th className="px-4 py-3 text-right text-xs font-medium text-slate-500 uppercase">Actions</th>
          </tr></thead>
          <tbody className="bg-white divide-y divide-slate-200">
            {students.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3 font-medium text-slate-900">{s.name}</td>
                <td className="px-4 py-3 text-slate-500">{s.email}</td>
                <td className="px-4 py-3">{s.overall_average == null ? <span className="text-slate-400">No scores</span> : <span className={Number(s.overall_average) < 50 ? 'text-rose-600 font-medium' : 'text-emerald-700'}>{Number(s.overall_average).toFixed(2)}%</span>}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(s)}><Edit3 className="h-4 w-4 mr-1" />Edit</Button>
                  <Button variant="destructive" size="sm" onClick={() => remove(s.id)}><Trash2 className="h-4 w-4 mr-1" />Delete</Button>
                </td>
              </tr>
            ))}
            {students.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">No students found.</td></tr>}
          </tbody>
        </table></div>
      </CardContent></Card>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="relative bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">{editing ? 'Edit Student' : 'Add Student'}</h2>
              <Button variant="outline" size="sm" onClick={() => setOpen(false)}><X className="h-4 w-4" /></Button>
            </div>
            <form onSubmit={submit} className="space-y-4">
              <div><label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
              <div><label className="block text-sm font-medium text-slate-700 mb-1">Email</label><input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
              <div><label className="block text-sm font-medium text-slate-700 mb-1">{editing ? 'New Password (optional)' : 'Password'}</label><input type="password" className="input" minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required={!editing} placeholder={editing ? 'Leave blank to keep current' : 'Min 6 characters'} /></div>
              <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : (editing ? 'Update' : 'Create')}</Button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
