import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import api from '@/services/api';
import { Upload, AlertCircle, CheckCircle, FileText } from 'lucide-react';

const EXAMPLE_CSV = `name,email,student_number,status
Jane Doe,jane.doe@example.edu,STU1001,active
John Smith,john.smith@example.edu,STU1002,active
Alice Johnson,alice.j@example.edu,STU1003,graduated`;

export default function AdminCsvImport() {
  const [csvText, setCsvText] = useState(EXAMPLE_CSV);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleImport = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      const res = await api.post('/admin/students/import', { csv: csvText });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Import failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">CSV Import — Students</h1>
        <p className="text-gray-500">
          Bulk-import students from CSV. Required columns: <code className="text-gray-700">name</code>,
          <code className="text-gray-700">email</code>, <code className="text-gray-700">student_number</code>.
          Optional: <code className="text-gray-700">status</code> (active/inactive/graduated).
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-md bg-red-50 border border-red-100 text-red-800 text-sm">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}
      {result && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-md bg-green-50 border border-green-100 text-green-800 text-sm">
          <CheckCircle className="h-4 w-4" /> {result.message} ({result.imported} imported)
          {result.errors && result.errors.length > 0 && (
            <span className="ml-3 text-xs text-red-600">— {result.errors.length} row(s) had errors</span>
          )}
        </div>
      )}
      {result?.errors && result.errors.length > 0 && (
        <Card className="mt-4">
          <CardHeader><CardTitle>Row Errors</CardTitle></CardHeader>
          <CardContent>
            <ul className="text-sm space-y-1 text-red-700 list-disc list-inside">
              {result.errors.map((err, i) => (
                <li key={i}>Row {err.row}: {err.error}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>CSV Editor</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleImport} className="space-y-4">
            <textarea
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              rows={10}
              className="w-full font-mono text-sm border border-gray-300 rounded-md p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50"
              placeholder="name,email,student_number,status"
            />
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs text-gray-500">
                <FileText className="h-4 w-4 mr-1 inline" /> Example format:
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setCsvText(EXAMPLE_CSV)}>
                  Load Example
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? 'Importing...' : 'Import Students'}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
