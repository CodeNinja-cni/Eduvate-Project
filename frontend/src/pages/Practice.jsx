import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import api from '@/services/api';
import { Loader2, RefreshCw, Sparkles, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

export default function Practice() {
  const [subject, setSubject] = useState('Mathematics');
  const [difficulty, setDifficulty] = useState('easy');
  const [question, setQuestion] = useState(null);
  const [loading, setLoading] = useState(false);
  const [answering, setAnswering] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [result, setResult] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await api.get('/practice/stats');
      setStats(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const generateQuestion = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    setSelectedAnswer('');
    try {
      const res = await api.post('/practice/generate', { subject, difficulty });
      setQuestion(res.data.question);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate question');
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (!selectedAnswer || !question) return;
    setAnswering(true);
    try {
      const res = await api.post('/practice/submit', { questionId: question.id, answer: selectedAnswer });
      setResult(res.data);
      if (res.data.correct) setSuccess('Correct! Well done.');
      else setError('Incorrect. ' + res.data.explanation);
      fetchStats();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit');
    } finally {
      setAnswering(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Intelligent Practice System</h1>
          <p className="text-gray-500">Generate AI-powered questions and test your knowledge</p>
        </div>
        <div className="flex items-center gap-4 text-sm text-gray-600">
          <span>Accuracy: {stats?.accuracy ?? '--'}%</span>
          <span>({stats?.correct ?? 0}/{stats?.total ?? 0})</span>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-blue-600" />
            <CardTitle>Generate Question</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
              <select
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                <option value="Mathematics">Mathematics</option>
                <option value="Physics">Physics</option>
                <option value="Chemistry">Chemistry</option>
                <option value="Biology">Biology</option>
                <option value="English">English</option>
                <option value="History">History</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Difficulty</label>
              <select
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div className="flex items-end">
              <Button onClick={generateQuestion} disabled={loading} className="w-full">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Generate'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-md bg-red-50 border border-red-100 text-red-800 text-sm">
          <XCircle className="h-4 w-4" /> {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-md bg-green-50 border border-green-100 text-green-800 text-sm">
          <CheckCircle className="h-4 w-4" /> {success}
        </div>
      )}

      {question && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Question</CardTitle>
              <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700 capitalize">
                {question.difficulty}
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-lg text-gray-900">{question.question}</p>
            <div className="space-y-2">
              {question.options.map((opt, i) => (
                <label
                  key={i}
                  className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                    selectedAnswer === opt
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="answer"
                    value={opt}
                    checked={selectedAnswer === opt}
                    onChange={() => {
                      setSelectedAnswer(opt);
                      setError(null);
                      setSuccess(null);
                    }}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-gray-700">{opt}</span>
                </label>
              ))}
            </div>
            {result ? (
              <div className={`p-4 rounded-lg ${result.correct ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                <div className="flex items-center gap-2 mb-2">
                  {result.correct ? <CheckCircle className="h-5 w-5 text-green-600" /> : <XCircle className="h-5 w-5 text-red-600" />}
                  <span className="font-medium">{result.correct ? 'Correct!' : 'Incorrect'}</span>
                </div>
                <p className="text-sm text-gray-700"><strong>Answer:</strong> {result.correct_answer}</p>
                <p className="text-sm text-gray-700"><strong>Explanation:</strong> {result.explanation}</p>
              </div>
            ) : (
              <Button onClick={submitAnswer} disabled={!selectedAnswer || answering} className="w-full">
                {answering ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Submit Answer'}
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
