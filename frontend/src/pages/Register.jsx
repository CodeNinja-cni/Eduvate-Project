import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth';
import { ShieldCheck, UserPlus } from 'lucide-react';
import api from '@/services/api';

export default function Register() {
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
      const res = await api.post('/auth/register', {
        name: formData.get('name'),
        email: formData.get('email'),
        password: formData.get('password'),
      });
      const { token, user } = res.data;
      setAuth(token, user);
      navigate(user.role === 'admin' ? '/admin' : '/student');
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Registration failed.');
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
            <h1 className="page-title">Create account</h1>
            <p className="mt-2 text-slate-500">Student account for EDUVATE analytics</p>
          </div>
          {error && <div className="mb-6 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Full name</label>
              <input name="name" required autoComplete="name" className="input" placeholder="Jane Doe" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Email address</label>
              <input name="email" type="email" required autoComplete="email" className="input" placeholder="you@example.com" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
              <input name="password" type="password" required minLength={6} autoComplete="new-password" className="input" placeholder="Min 6 characters" />
            </div>
            <p className="text-xs text-slate-500">
              Public registration creates a student account. Admin accounts are provisioned by an administrator.
            </p>
            <button type="submit" disabled={loading} className="btn-primary flex w-full items-center justify-center gap-2 py-3 text-base disabled:opacity-70">
              {loading ? 'Creating account...' : 'Create account'} <UserPlus className="h-5 w-5" />
            </button>
          </form>
          <p className="mt-8 text-center text-sm text-slate-600">
            Already have an account? <Link to="/login" className="font-semibold text-brand-600 hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
