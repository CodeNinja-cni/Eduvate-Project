import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import api from '@/services/api';

export default function Login() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const formData = new FormData(e.target);
    try {
      const res = await api.post('/auth/login', { email: formData.get('email'), password: formData.get('password') });
      const { token, user } = res.data;
      setAuth(token, user);
      navigate(user.role === 'admin' ? '/admin' : '/student');
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Login failed.');
      localStorage.removeItem('token');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-violet-600 text-white shadow-glow">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <span className="text-xl font-extrabold tracking-tight text-slate-900">
            EDU<span className="text-brand-600">VATE</span>
          </span>
        </Link>

        <div className="animate-fadeIn rounded-2xl border border-slate-200/80 bg-white p-8 shadow-soft">
          <div className="mb-8 text-center">
            <h1 className="page-title">Welcome back</h1>
            <p className="mt-2 text-slate-500">Sign in to your EDUVATE account</p>
          </div>
          {error && <div className="mb-6 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Email address</label>
              <input name="email" type="email" required autoComplete="email" className="input" placeholder="admin@eduvate.edu" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
              <input name="password" type="password" required autoComplete="current-password" className="input" placeholder="••••••••" />
            </div>
            <button type="submit" disabled={loading} className="btn-primary flex w-full items-center justify-center gap-2 py-3 text-base disabled:opacity-70">
              {loading ? 'Signing in...' : 'Sign in'} <ArrowRight className="h-5 w-5" />
            </button>
          </form>
          <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
            <div className="mb-1 font-semibold text-slate-700">Test accounts</div>
            <div className="flex justify-between gap-2"><span className="text-slate-500">Admin</span><span className="font-mono">admin@eduvate.edu / Admin@123</span></div>
            <div className="flex justify-between gap-2"><span className="text-slate-500">Student</span><span className="font-mono">student01@test.edu / Student@123</span></div>
          </div>
          <p className="mt-6 text-center text-sm text-slate-600">
            No account? <Link to="/register" className="font-semibold text-brand-600 hover:underline">Create one</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
