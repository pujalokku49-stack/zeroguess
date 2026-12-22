import { FormEvent, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  AlertTriangle,
  RefreshCw,
  MessageSquare,
  CheckCircle2,
  Clock,
  Lock,
} from 'lucide-react';
import { apiFetch } from '../../api/client';
import { Layout } from '../../components/Layout';
import { StatusBadge } from '../../components/StatusBadge';
import { BriefPrintable } from '../../components/BriefPrintable';
import { AnalysisSkeleton } from '../../components/Skeletons';
import { useToast } from '../../context/ToastContext';
import { ClientRequestDetailData } from '../../types';

const STATUS_STEPS = ['SUBMITTED', 'ANALYZED', 'AWAITING_CLIENT', 'UNDER_REVIEW', 'APPROVED'];

export function ClientRequestDetail() {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();

  const [request, setRequest] = useState<ClientRequestDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  async function loadDetail() {
    if (!id) return;
    try {
      const res = await apiFetch<{ request: ClientRequestDetailData }>(`/api/requests/${id}`);
      setRequest(res.request);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load request', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleAnswer(e: FormEvent, questionId: string) {
    e.preventDefault();
    const answerText = (answers[questionId] || '').trim();
    if (answerText.length < 2) {
      showToast('Please write a clear answer before submitting.', 'error');
      return;
    }

    setSubmittingId(questionId);
    try {
      await apiFetch(`/api/questions/${questionId}/answer`, {
        method: 'POST',
        body: JSON.stringify({ answerText }),
      });
      showToast('Answer submitted!', 'success');
      setAnswers((prev) => ({ ...prev, [questionId]: '' }));
      await loadDetail();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit answer', 'error');
    } finally {
      setSubmittingId(null);
    }
  }

  async function handleRetryAnalysis() {
    if (!id) return;
    setRetrying(true);
    try {
      await apiFetch(`/api/requests/${id}/retry-analysis`, { method: 'POST' });
      showToast('Analysis completed successfully!', 'success');
      await loadDetail();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Retry failed', 'error');
    } finally {
      setRetrying(false);
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="animate-pulse space-y-4">
          <div className="h-6 w-40 rounded bg-slate-200" />
          <div className="h-32 rounded-2xl bg-white border border-slate-200" />
        </div>
      </Layout>
    );
  }

  if (!request) {
    return (
      <Layout>
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <h1 className="text-lg font-bold text-slate-900">Request not found</h1>
          <Link to="/client" className="mt-4 inline-block text-sm font-semibold text-purple-600">
            ← Back to Dashboard
          </Link>
        </div>
      </Layout>
    );
  }

  const pendingQuestions = request.questions.filter((q) => q.status === 'PENDING');
  const answeredQuestions = request.questions.filter((q) => q.status === 'ANSWERED');
  const currentStepIdx = STATUS_STEPS.indexOf(request.status);

  return (
    <Layout>
      <Link
        to="/client"
        className="no-print inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-purple-700 transition"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Requests
      </Link>

      {/* Header & Progress */}
      <div className="no-print mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">{request.title}</h1>
              <StatusBadge status={request.status} />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Submitted {new Date(request.createdAt).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Status progress */}
        {request.status !== 'ANALYSIS_FAILED' && (
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-5 gap-2">
            {STATUS_STEPS.map((step, idx) => {
              const active = idx <= currentStepIdx;
              return (
                <div key={step} className="flex flex-col gap-1">
                  <div
                    className={`h-1.5 rounded-full ${
                      active ? 'bg-purple-600' : 'bg-slate-200'
                    }`}
                  />
                  <span
                    className={`text-[11px] font-semibold ${
                      active ? 'text-purple-700' : 'text-slate-400'
                    }`}
                  >
                    {step.replace('_', ' ')}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Analysis Failed Recovery */}
        {request.status === 'ANALYSIS_FAILED' && (
          <div className="mt-5">
            {retrying ? (
              <AnalysisSkeleton message="Retrying AI analysis..." />
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4">
                <div className="flex items-start gap-2.5 text-sm text-red-900">
                  <AlertTriangle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
                  <div>
                    <p className="font-semibold">AI analysis failed</p>
                    <p className="text-xs text-red-700 mt-0.5">
                      Your original request is safely saved. Retry the analysis to generate your structured brief.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRetryAnalysis}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 transition cursor-pointer"
                >
                  <RefreshCw className="h-4 w-4" />
                  Retry Analysis
                </button>
              </div>
            )}
          </div>
        )}

        {/* Original Request Text */}
        <div className="mt-6 border-t border-slate-200 pt-5">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Lock className="h-3.5 w-3.5" />
            Original Request (Immutable)
          </div>
          <p className="mt-2 rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700 whitespace-pre-wrap">
            {request.originalText}
          </p>
        </div>
      </div>

      {/* Approved Final Brief */}
      {request.approvedBrief && (
        <section className="mt-6">
          <BriefPrintable
            title={request.title}
            originalText={request.originalText}
            brief={request.approvedBrief}
          />
        </section>
      )}

      {/* Pending Clarification Questions */}
      {pendingQuestions.length > 0 && (
        <section className="no-print mt-6 rounded-2xl border border-amber-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-amber-800 font-bold">
            <MessageSquare className="h-5 w-5" />
            Pending Clarification Questions ({pendingQuestions.length})
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Your project manager needs these details to finalize the brief without guessing.
          </p>

          <div className="mt-5 space-y-5">
            {pendingQuestions.map((q) => (
              <form
                key={q.id}
                onSubmit={(e) => handleAnswer(e, q.id)}
                className="rounded-xl border border-amber-200 bg-amber-50/40 p-4"
              >
                <p className="text-sm font-semibold text-slate-900">{q.question}</p>
                <textarea
                  rows={3}
                  required
                  value={answers[q.id] || ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                  }
                  placeholder="Type your answer clearly..."
                  className="mt-2.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200"
                />
                <div className="mt-3 flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingId === q.id}
                    className="rounded-lg bg-purple-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-purple-700 disabled:opacity-60 transition cursor-pointer"
                  >
                    {submittingId === q.id ? 'Submitting...' : 'Submit Answer'}
                  </button>
                </div>
              </form>
            ))}
          </div>
        </section>
      )}

      {/* Waiting message when no pending questions & not yet approved */}
      {!request.approvedBrief &&
        pendingQuestions.length === 0 &&
        request.status !== 'ANALYSIS_FAILED' && (
          <div className="no-print mt-6 flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600 shadow-sm">
            <Clock className="h-5 w-5 shrink-0 text-purple-600" />
            <span>
              Your project manager is reviewing the structured brief. You’ll see clarification
              questions here if anything needs confirmation, or the finalized brief once approved.
            </span>
          </div>
        )}

      {/* Answered Questions History */}
      {answeredQuestions.length > 0 && (
        <section className="no-print mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Answered Questions ({answeredQuestions.length})
          </div>
          <div className="mt-4 space-y-3">
            {answeredQuestions.map((q) => (
              <div
                key={q.id}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <p className="text-sm font-semibold text-slate-900">{q.question}</p>
                {q.response && (
                  <p className="mt-2 text-sm text-slate-700 bg-white rounded-lg border border-slate-200 p-3">
                    {q.response.answerText}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </Layout>
  );
}
