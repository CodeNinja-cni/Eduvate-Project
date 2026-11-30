import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function Practice() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Intelligent Practice</h1>
          <p className="text-gray-500">Practice MCQs and get AI-powered explanations</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Select Subject</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-500 text-sm">Subject selection coming on Day 6</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Questions</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-500 text-sm">MCQ retrieval coming on Day 6</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Results</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-500 text-sm">Scoring and AI explanations coming on Day 6</p>
          </CardContent>
        </Card>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-sm font-medium text-blue-900 mb-2">Day 1 Status</h3>
        <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
          <li>Practice route scaffolded</li>
          <li>MCQ retrieval & scoring: Day 6</li>
          <li>AI explanations: Day 5</li>
        </ul>
      </div>
    </div>
  );
}
