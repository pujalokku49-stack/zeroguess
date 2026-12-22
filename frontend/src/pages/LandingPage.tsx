import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  ShieldCheck,
  Sparkles,
  FileCheck2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LandingPage() {
  const { user } = useAuth();
  const dashboardPath = user
    ? user.role === 'EMPLOYEE' || user.role === 'DEMO_EMPLOYEE'
      ? '/employee'
      : '/client'
    : '/register';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 font-bold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-600 text-white shadow-sm">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-lg">
              Zero<span className="text-purple-600">Guess</span>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to={dashboardPath}
                className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-700 transition"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:text-purple-700 transition"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-purple-700 transition"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        {/* Hero */}
        <section className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Evidence-backed requirement analysis
          </span>
          <h1 className="mt-6 text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
            Turn vague client requests into{' '}
            <span className="text-purple-600">zero-guesswork</span> project briefs
          </h1>
          <p className="mt-5 text-lg text-slate-600 leading-relaxed">
            Clients say <em>“build me a modern website quickly.”</em> Developers need clear pages,
            payments, design, and deadlines. ZeroGuess separates facts, ambiguities, and missing
            decisions <strong>before</strong> a single line of code is written.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={dashboardPath}
              className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-purple-700 transition"
            >
              {user ? 'Open Dashboard' : 'Start Free Demo'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            {!user && (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Sign in with Demo Account
              </Link>
            )}
          </div>
        </section>

        {/* Three Buckets Differentiator */}
        <section className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">Confirmed Facts</h2>
            <p className="mt-2 text-sm text-slate-600">
              Only requirements explicitly stated by the client — every item is backed by a verbatim
              quote from the immutable original request.
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-white p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">Unclear Expectations</h2>
            <p className="mt-2 text-sm text-slate-600">
              Subjective words like <em>“modern”</em> or <em>“quickly”</em> are highlighted with
              their exact quote and why they create risk.
            </p>
          </div>

          <div className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-red-700">
              <HelpCircle className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">Missing Decisions</h2>
            <p className="mt-2 text-sm text-slate-600">
              Unmentioned pages, payments, budget, tech stack, and hosting are surfaced automatically
              with targeted clarification questions.
            </p>
          </div>
        </section>

        {/* Workflow */}
        <section className="mt-16 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-semibold text-purple-700">
            <FileCheck2 className="h-4 w-4" />
            How the collaboration loop works
          </div>
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Client submits', desc: 'Natural-language request stored immutably.' },
              { step: '02', title: 'AI structures', desc: 'Gemini extracts facts, gaps & questions.' },
              { step: '03', title: 'Team clarifies', desc: 'Employee edits brief & sends selected questions.' },
              { step: '04', title: 'Approve & ship', desc: 'Answers bump the brief version until approved.' },
            ].map((s) => (
              <div key={s.step}>
                <span className="text-xs font-bold text-purple-600">STEP {s.step}</span>
                <h3 className="mt-1 font-bold text-slate-900">{s.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
