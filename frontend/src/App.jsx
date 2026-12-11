import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth';
import Navbar from '@/components/layout/Navbar';

const Landing = React.lazy(() => import('@/pages/Landing'));
const Login = React.lazy(() => import('@/pages/Login'));
const Register = React.lazy(() => import('@/pages/Register'));
const AdminDashboard = React.lazy(() => import('@/pages/AdminDashboard'));
const StudentDashboard = React.lazy(() => import('@/pages/StudentDashboard'));
const Practice = React.lazy(() => import('@/pages/Practice'));
const NotFound = React.lazy(() => import('@/pages/NotFound'));
const AdminStudents = React.lazy(() => import('@/pages/admin/Students'));
const AdminSubjects = React.lazy(() => import('@/pages/admin/Subjects'));
const AdminCsvImport = React.lazy(() => import('@/pages/admin/CsvImport'));
const AdminScores = React.lazy(() => import('@/pages/admin/Scores'));

function ProtectedRoute({ children, role }) {
  const { isAuthenticated, hasHydrated, user } = useAuthStore();
  if (!hasHydrated) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (role && user?.role !== role) return <Navigate to={user?.role === 'admin' ? '/admin' : '/student'} replace />;
  return children;
}

function AppLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="container mx-auto w-full flex-1 px-4 py-8">
        <div className="animate-fadeIn">{children}</div>
      </main>
      <footer className="border-t border-slate-200/70 bg-white/60">
        <div className="container mx-auto flex flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row">
          <span>© 2024 EDUVATE — Learning Analytics Platform</span>
          <span>Data shown is synthetic for demonstration.</span>
        </div>
      </footer>
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
    </div>
  );
}

export default function App() {
  const { hasHydrated, isAuthenticated, user } = useAuthStore();
  if (!hasHydrated) {
    return <Spinner />;
  }
  return (
    <BrowserRouter>
      <React.Suspense fallback={<Spinner />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={isAuthenticated ? <Navigate to={user?.role === 'admin' ? '/admin' : '/student'} replace /> : <Login />} />
          <Route path="/register" element={isAuthenticated ? <Navigate to={user?.role === 'admin' ? '/admin' : '/student'} replace /> : <Register />} />

          <Route path="/admin" element={<ProtectedRoute role="admin"><AppLayout><AdminDashboard /></AppLayout></ProtectedRoute>} />
          <Route path="/admin/students" element={<ProtectedRoute role="admin"><AppLayout><AdminStudents /></AppLayout></ProtectedRoute>} />
          <Route path="/admin/subjects" element={<ProtectedRoute role="admin"><AppLayout><AdminSubjects /></AppLayout></ProtectedRoute>} />
          <Route path="/admin/import" element={<ProtectedRoute role="admin"><AppLayout><AdminCsvImport /></AppLayout></ProtectedRoute>} />
          <Route path="/admin/scores" element={<ProtectedRoute role="admin"><AppLayout><AdminScores /></AppLayout></ProtectedRoute>} />

          <Route path="/student" element={<ProtectedRoute role="student"><AppLayout><StudentDashboard /></AppLayout></ProtectedRoute>} />
          <Route path="/practice" element={<ProtectedRoute role="student"><AppLayout><Practice /></AppLayout></ProtectedRoute>} />

          <Route path="/dashboard" element={<ProtectedRoute><Navigate to={user?.role === 'admin' ? '/admin' : '/student'} replace /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </React.Suspense>
    </BrowserRouter>
  );
}
