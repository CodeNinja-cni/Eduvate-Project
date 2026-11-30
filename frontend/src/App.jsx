import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth';
import Navbar from '@/components/layout/Navbar';

// Lazy-loaded pages
const Login = React.lazy(() => import('@/pages/Login'));
const Register = React.lazy(() => import('@/pages/Register'));
const Dashboard = React.lazy(() => import('@/pages/Dashboard'));
const AdminDashboard = React.lazy(() => import('@/pages/AdminDashboard'));
const StudentDashboard = React.lazy(() => import('@/pages/StudentDashboard'));
const Practice = React.lazy(() => import('@/pages/Practice'));
const NotFound = React.lazy(() => import('@/pages/NotFound'));
const AdminStudents = React.lazy(() => import('@/pages/admin/Students'));
const AdminSubjects = React.lazy(() => import('@/pages/admin/Subjects'));
const AdminCsvImport = React.lazy(() => import('@/pages/admin/CsvImport'));

// Route guards
function AdminRoute({ children }) {
  const { user } = useAuthStore();
  return user?.role === 'admin' ? children : <Navigate to="/dashboard" replace />;
}

function StudentRoute({ children }) {
  const { user } = useAuthStore();
  return user?.role === 'student' ? children : <Navigate to="/dashboard" replace />;
}

function AuthRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuthStore();
  if (isLoading) return null;
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children;
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuthStore();
  if (isLoading) return null;
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function App() {
  const { isLoading } = useAuthStore();

  useEffect(() => {
    // Any global app init can go here
  }, []);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <main className="container mx-auto px-4 py-6">
          <Routes>
            <Route path="/login" element={<AuthRoute><Login /></AuthRoute>} />
            <Route path="/register" element={<AuthRoute><Register /></AuthRoute>} />
            <Route
              path="/admin/*"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <Routes>
                      <Route index element={<AdminDashboard />} />
                      <Route path="students" element={<AdminStudents />} />
                      <Route path="subjects" element={<AdminSubjects />} />
                      <Route path="import" element={<AdminCsvImport />} />
                    </Routes>
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/*"
              element={
                <ProtectedRoute>
                  <StudentRoute><StudentDashboard /></StudentRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/practice"
              element={
                <ProtectedRoute>
                  <StudentRoute><Practice /></StudentRoute>
                </ProtectedRoute>
              }
            />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
