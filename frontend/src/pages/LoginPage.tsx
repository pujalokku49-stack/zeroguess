import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const employeeDemoCredentials =
    import.meta.env.DEV
      ? { email: 'employee@zeroguess.dev', password: 'Password123!' }
      : import.meta.env.VITE_DEMO_EMPLOYEE_EMAIL &&
          import.meta.env.VITE_DEMO_EMPLOYEE_PASSWORD
        ? {
            email: import.meta.env.VITE_DEMO_EMPLOYEE_EMAIL,
            password: import.meta.env.VITE_DEMO_EMPLOYEE_PASSWORD,
          }
        : null;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.name}!`, 'success');
      navigate(user.role === 'EMPLOYEE' || user.role === 'DEMO_EMPLOYEE' ? '/employee' : '/client');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Login failed', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(role: 'CLIENT' | 'EMPLOYEE') {
    if (role === 'CLIENT') {
      setEmail('client@zeroguess.dev');
      setPassword('Password123!');
    } else if (employeeDemoCredentials) {
      setEmail(employeeDemoCredentials.email);
      setPassword(employeeDemoCredentials.password);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link to="/" className="inline-flex items-center gap-2 font-bold text-slate-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-600 text-white">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="text-lg">
            Zero<span className="text-purple-600">Guess</span>
          </span>
        </Link>

        <h1 className="mt-6 text-2xl font-bold text-slate-900">Sign in to your account</h1>
        <p className="mt-1 text-sm text-slate-600">
          Continue reviewing requests and finalizing project briefs.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-purple-700 disabled:opacity-60 transition cursor-pointer"
          >
            {submitting ? 'Signing in...' : 'Sign in'}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-200 pt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Demo Login
          </p>
          <div className={`mt-2.5 grid gap-2 ${employeeDemoCredentials ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <button
              type="button"
              onClick={() => fillDemo('CLIENT')}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-700 transition cursor-pointer"
            >
              Fill Client Demo
            </button>
            {employeeDemoCredentials && (
              <button
                type="button"
                onClick={() => fillDemo('EMPLOYEE')}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-700 transition cursor-pointer"
              >
                Fill Employee Demo
              </button>
            )}
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-slate-600">
          Don’t have an account?{' '}
          <Link to="/register" className="font-semibold text-purple-600 hover:text-purple-700">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
