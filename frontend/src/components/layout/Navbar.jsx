import { Link, NavLink as RouterNavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth';
import { LogOut, ShieldCheck, LayoutDashboard, Users, BookOpen, Upload, GraduationCap, Table2 } from 'lucide-react';

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U';
}

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const links = [
    { to: isAdmin ? '/admin' : '/student', icon: LayoutDashboard, label: 'Dashboard', end: true },
    ...(isAdmin
      ? [
          { to: '/admin/students', icon: Users, label: 'Students' },
          { to: '/admin/subjects', icon: BookOpen, label: 'Subjects' },
          { to: '/admin/import', icon: Upload, label: 'CSV Import' },
          { to: '/admin/scores', icon: Table2, label: 'Scores' },
        ]
      : [{ to: '/practice', icon: GraduationCap, label: 'Practice' }]),
  ];

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/80 backdrop-blur-lg">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link to={isAdmin ? '/admin' : '/student'} className="group flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-violet-600 text-white shadow-glow transition-transform group-hover:scale-105">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">
              EDU<span className="text-brand-600">VATE</span>
            </span>
          </Link>

          <div className="hidden items-center gap-1 md:flex">
            {links.map(({ to, icon, label, end }) => (
              <RouterNavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-brand-600'
                  }`
                }
              >
                <NavIcon icon={icon} /> {label}
              </RouterNavLink>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {user && (
              <div className="hidden items-center gap-2.5 sm:flex">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-violet-600 text-xs font-bold text-white">
                  {initials(user.name)}
                </span>
                <div className="hidden flex-col leading-tight lg:flex">
                  <span className="text-sm font-medium text-slate-800">{user.name}</span>
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-brand-600">{user.role}</span>
                </div>
              </div>
            )}
            {user ? (
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Sign out</span>
              </button>
            ) : (
              <Link to="/login" className="btn-primary">Sign in</Link>
            )}
          </div>
        </div>

        {/* mobile nav */}
        <div className="flex gap-2 overflow-x-auto pb-2 text-sm md:hidden">
          {links.map(({ to, icon, label, end }) => (
            <RouterNavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-full px-3 py-1.5 font-medium transition-colors ${
                  isActive ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'
                }`
              }
            >
              {label}
            </RouterNavLink>
          ))}
        </div>
      </div>
    </nav>
  );
}

function NavIcon({ icon: IconComponent }) {
  return <IconComponent className="h-4 w-4" />;
}
