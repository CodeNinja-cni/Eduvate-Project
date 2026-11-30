import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function StudentDashboard() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Student Dashboard</h1>
          <p className="text-gray-500">View your scores and track your progress</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Average Score</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <div className="text-3xl font-bold text-gray-900">--</div>
            <p className="text-sm text-gray-500">No scores available yet</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Subjects</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <div className="text-3xl font-bold text-gray-900">--</div>
            <p className="text-sm text-gray-500">Coming soon</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Assessments</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <div className="text-3xl font-bold text-gray-900">--</div>
            <p className="text-sm text-gray-500">Coming soon</p>
          </CardContent>
        </Card>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-sm font-medium text-blue-900 mb-2">Day 1 Status</h3>
        <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
          <li>Frontend scaffolding ready (Vite + React + Tailwind)</li>
          <li>API client configured with axios</li>
          <li>Auth state management with Zustand</li>
          <li>Scores & charts: Day 4</li>
        </ul>
      </div>
    </div>
  );
}
