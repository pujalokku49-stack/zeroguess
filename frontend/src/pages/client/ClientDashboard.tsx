import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  MessageSquareWarning,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Inbox,
} from 'lucide-react';
import { apiFetch } from '../../api/client';
import { Layout } from '../../components/Layout';
import { StatusBadge } from '../../components/StatusBadge';
import { AnalysisSkeleton, CardListSkeleton } from '../../components/Skeletons';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ClientRequestSummary } from '../../types';

const EXAMPLE_PROMPT = 'I want a modern website for my business, quickly';

export function ClientDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const isDemoClient = user?.role === 'DEMO_CLIENT';

  const [requests, setRequests] = useState<ClientRequestSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [originalText, setOriginalText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function loadRequests() {
    try {
      const data = await apiFetch<{ requests: ClientRequestSummary[] }>('/api/requests');
      setRequests(data.requests);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load requests', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{ request: { id: string } }>('/api/requests', {
        method: 'POST',
        body: JSON.stringify({ title, originalText }),
      });
      showToast('Request submitted and analyzed!', 'success');
      setTitle('');
      setOriginalText('');
      setShowForm(false);
      navigate(`/client/requests/${res.request.id}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to submit request';
      showToast(msg, 'error');
      await loadRequests();
    } finally {
      setSubmitting(false);
    }
  }

  function applyExample() {
    setTitle('Modern business website');
    setOriginalText(EXAMPLE_PROMPT);
  }

  const pendingTotal = requests.reduce((sum, r) => sum + r.pendingQuestionsCount, 0);

  return (
    <Layout>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Your Project Requests</h1>
          <p className="mt-1 text-sm text-slate-600">
            Submit a project idea, answer clarification questions, and download your approved brief.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-purple-700 transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New Request
        </button>
      </div>

      {isDemoClient && (
        <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <strong>Shared demo account:</strong> requests and answers entered here are visible to
          anyone using the demo client or employee login. Use fictional information only; do not
          enter personal, confidential, or real project details.
        </p>
      )}

      {/* Pending questions banner */}
      {pendingTotal > 0 && (
        <div className="mt-6 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <MessageSquareWarning className="h-5 w-5 shrink-0 text-amber-600" />
          <span>
            You have <strong>{pendingTotal}</strong> pending clarification{' '}
            {pendingTotal === 1 ? 'question' : 'questions'} waiting for your answers. Open the
            highlighted request below to reply.
          </span>
        </div>
      )}

      {/* New Request Form */}
      {showForm && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">Submit a New Project Request</h2>
            <button
              type="button"
              onClick={applyExample}
              className="inline-flex items-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-100 transition cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Use example prompt
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Your original request text is stored immutably so nothing gets lost in translation.
          </p>

          {submitting ? (
            <div className="mt-5">
              <AnalysisSkeleton message="Submitting request & running ZeroGuess AI analysis..." />
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="req-title" className="block text-sm font-medium text-slate-700">
                  Project Title
                </label>
                <input
                  id="req-title"
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Modern business website"
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200"
                />
              </div>

              <div>
                <label htmlFor="req-text" className="block text-sm font-medium text-slate-700">
                  Describe what you want to build
                </label>
                <textarea
                  id="req-text"
                  required
                  minLength={10}
                  maxLength={5000}
                  rows={5}
                  value={originalText}
                  onChange={(e) => setOriginalText(e.target.value)}
                  placeholder="Write naturally — just like you would over email or WhatsApp. ZeroGuess will organize what's confirmed, unclear, or missing."
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200"
                />
                <p className="mt-1 text-xs text-slate-400 text-right">
                  {originalText.length} / 5000
                </p>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-purple-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-purple-700 transition cursor-pointer"
                >
                  Submit & Analyze
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* Requests List */}
      <section className="mt-8">
        {loading ? (
          <CardListSkeleton count={3} />
        ) : requests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Inbox className="mx-auto h-10 w-10 text-slate-400" />
            <h3 className="mt-4 text-base font-semibold text-slate-900">No project requests yet</h3>
            <p className="mt-1 text-sm text-slate-500">
              {isDemoClient
                ? 'The shared demo account is limited to the seeded fictional sample request.'
                : 'Submit your first request in natural language to get started.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setShowForm(true);
                applyExample();
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-700 transition cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              Try Example Request
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {requests.map((req) => (
              <Link
                key={req.id}
                to={`/client/requests/${req.id}`}
                className="block rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-purple-300 hover:shadow transition"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">{req.title}</h3>
                      <StatusBadge status={req.status} />
                      {req.pendingQuestionsCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                          <MessageSquareWarning className="h-3 w-3" />
                          {req.pendingQuestionsCount} to answer
                        </span>
                      )}
                      {req.hasApprovedBrief && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" />
                          Brief Ready
                        </span>
                      )}
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600">{req.originalText}</p>
                    <p className="mt-2 text-xs text-slate-400">
                      Submitted {new Date(req.createdAt).toLocaleDateString()}
                      {req.latestBriefVersion ? ` · Brief v${req.latestBriefVersion}` : ''}
                    </p>
                  </div>
                  <ArrowRight className="h-5 w-5 shrink-0 text-slate-400" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </Layout>
  );
}
