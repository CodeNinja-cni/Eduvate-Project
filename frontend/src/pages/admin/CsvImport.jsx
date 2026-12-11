import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import api from '@/services/api';
import { AlertCircle, CheckCircle, FileText } from 'lucide-react';

const EXAMPLE_CSV = `student_email,subject_code,assessment_title,max_score,score,assessed_at
student01@test.edu,MATH,Algebra Midterm,80,28,2024-11-15
student01@test.edu,MATH,Calculus Quiz,50,18,2024-11-20
student01@test.edu,MATH,Geometry Test,100,35,2024-12-02
student01@test.edu,ENG,Literature Analysis,100,78,2024-11-12
student01@test.edu,PHY,Mechanics Quiz,40,17,2024-11-10
student01@test.edu,PHY,Thermodynamics Lab,60,25,2024-11-18
student01@test.edu,CHM,Organic Chemistry Test,80,52,2024-11-08
student01@test.edu,BIO,Cell Biology Exam,100,85,2024-11-05
bad-email,MATH,Algebra Midterm,80,28,2024-11-15
student01@test.edu,MATH,Algebra Midterm,80,200,2024-11-15`;

export default function AdminCsvImport() {
  const [csvText, setCsvText] = useState(EXAMPLE_CSV);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleImport = async (e) => {
    e.preventDefault();
    setLoading(true); setResult(null); setError(null);
    try {
      const res = await api.post('/admin/results/import', { csv: csvText });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Import failed');
    } finally { setLoading(false); }
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">CSV Import — Examination Results</h1>
        <p className="text-slate-500 mt-1">Required columns: <code>student_email, subject_code, assessment_title, max_score, score, assessed_at</code>. Invalid rows are rejected with reasons; valid rows are imported.</p>
      </div>

      {error && <div className="flex items-center gap-2 px-4 py-3 rounded-md bg-rose-50 border border-rose-100 text-rose-800 text-sm"><AlertCircle className="h-4 w-4" /> {error}</div>}
      {result && (
        <div className={`px-4 py-3 rounded-md border text-sm ${result.rejectedCount ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-emerald-50 border-emerald-100 text-emerald-800'}`}>
          <div className="flex items-center gap-2 font-medium"><CheckCircle className="h-4 w-4" /> {result.message}</div>
          <div className="mt-1 text-xs">Imported: {result.importedCount} | Rejected: {result.rejectedCount}</div>
        </div>
      )}

      <Card>
        <CardHeader><CardTitle>Upload / Paste CSV</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <input type="file" accept=".csv,text/csv" onChange={onFile} className="text-sm" />
            <Button type="button" variant="outline" size="sm" onClick={() => setCsvText(EXAMPLE_CSV)}>Load example</Button>
          </div>
          <form onSubmit={handleImport} className="space-y-4">
            <textarea value={csvText} onChange={(e) => setCsvText(e.target.value)} rows={14} className="w-full font-mono text-sm border border-slate-300 rounded-md p-3 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50" />
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs text-slate-500 flex items-center gap-1"><FileText className="h-4 w-4" /> Dates use YYYY-MM-DD. Scores must be 0..max_score.</div>
              <Button type="submit" disabled={loading}>{loading ? 'Importing...' : 'Import Results'}</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {result?.errors?.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-rose-700">Rejected Rows ({result.errors.length})</CardTitle></CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead><tr className="text-left text-slate-500 border-b"><th className="py-2 pr-3">Row</th><th className="py-2 pr-3">Email</th><th className="py-2 pr-3">Subject</th><th className="py-2 pr-3">Assessment</th><th className="py-2">Reason</th></tr></thead>
                <tbody>
                  {result.errors.map((err, i) => (
                    <tr key={i} className="border-b last:border-0">
                      <td className="py-2 pr-3">{err.row}</td>
                      <td className="py-2 pr-3 font-mono text-xs">{err.email}</td>
                      <td className="py-2 pr-3">{err.subjectCode}</td>
                      <td className="py-2 pr-3">{err.title}</td>
                      <td className="py-2 text-rose-700">{err.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
