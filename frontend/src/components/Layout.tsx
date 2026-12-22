import { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to={
              user
                ? user.role === 'EMPLOYEE' || user.role === 'DEMO_EMPLOYEE'
                  ? '/employee'
                  : '/client'
                : '/'
            }
            className="flex items-center gap-2.5 font-bold tracking-tight text-slate-900"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-600 text-white shadow-sm">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-lg">
              Zero<span className="text-purple-600">Guess</span>
            </span>
          </Link>

          <nav className="flex items-center gap-3">
            {user ? (
              <>
                <span className="hidden sm:inline-flex items-center rounded-full bg-purple-50 border border-purple-200 px-2.5 py-0.5 text-xs font-semibold text-purple-700">
                  {user.role === 'EMPLOYEE'
                    ? 'Employee / PM'
                    : user.role === 'DEMO_EMPLOYEE'
                      ? 'Demo Employee'
                      : user.role === 'DEMO_CLIENT'
                        ? 'Demo Client'
                        : 'Client'}
                </span>
                <span className="hidden md:inline text-sm font-medium text-slate-700">
                  {user.name}
                </span>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:text-purple-700 transition"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-purple-600 px-4 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-purple-700 transition"
                >
                  Get Started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
