import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { User, BookOpen, FileText, ShieldCheck } from 'lucide-react';

export default function AdminDashboard() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-500">Manage students, subjects, and bulk imports.</p>
        </div>
        <Link to="/admin/students" className="btn-primary">
          Go to Students
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <User className="h-6 w-6 text-blue-600" />
              <CardTitle>Students</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-6 pt-0">
            <p className="text-gray-500 text-sm mb-4">
              Create, edit, and deactivate student accounts.
            </p>
            <Link
              to="/admin/students"
              className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              Manage students <span aria-hidden="true">→</span>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <BookOpen className="h-6 w-6 text-blue-600" />
              <CardTitle>Subjects</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-6 pt-0">
            <p className="text-gray-500 text-sm mb-4">
              Create and manage academic subjects/courses.
            </p>
            <Link
              to="/admin/subjects"
              className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              Manage subjects <span aria-hidden="true">→</span>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <FileText className="h-6 w-6 text-blue-600" />
              <CardTitle>CSV Import</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-6 pt-0">
            <p className="text-gray-500 text-sm mb-4">
              Bulk-import students from a CSV file.
            </p>
            <Link
              to="/admin/import"
              className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              Import students <span aria-hidden="true">→</span>
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-sm font-medium text-blue-900 mb-2">Day 3 — Admin Dashboard</h3>
        <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
          <li>Student CRUD with validation</li>
          <li>Subject management</li>
          <li>CSV bulk import with row-level error reporting</li>
          <li>All admin routes protected (admin role required)</li>
        </ul>
      </div>
    </div>
  );
}
