import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ClipboardCheck,
  GitCompare,
  GitBranchPlus,
} from 'lucide-react';
import { apiFetch } from '../../api/client';
import { Layout } from '../../components/Layout';
import { StatusBadge } from '../../components/StatusBadge';
import { AnalysisSkeleton } from '../../components/Skeletons';
import { BriefPrintable } from '../../components/BriefPrintable';
import { SourceQuoteViewer } from '../../components/employee/SourceQuoteViewer';
import { BucketColumns } from '../../components/employee/BucketColumns';
import { QuestionSelector } from '../../components/employee/QuestionSelector';
import { StructuredBriefPanel } from '../../components/employee/StructuredBriefPanel';
import { RiskAnalysisPanel } from '../../components/employee/RiskAnalysisPanel';
import { VersionDiffModal } from '../../components/employee/VersionDiffModal';
import { computeCompletenessScore } from '../../lib/completeness';
import { useToast } from '../../context/ToastContext';
import { AdminRequestDetailData, BriefContent, BriefData } from '../../types';

export function BriefReviewPage() {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();

  const [request, setRequest] = useState<AdminRequestDetailData | null>(null);
  const [selectedBriefId, setSelectedBriefId] = useState<string | null>(null);
  const [draftContent, setDraftContent] = useState<BriefContent | null>(null);
  const [dirty, setDirty] = useState(false);

  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [activeTone, setActiveTone] = useState<'confirmed' | 'unclear' | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingQuestions, setSendingQuestions] = useState(false);
  const [reanalyzing, setReanalyzing] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [approving, setApproving] = useState(false);
  const [showDiffModal, setShowDiffModal] = useState(false);
  const [showNewVersionModal, setShowNewVersionModal] = useState(false);
  const [changeSummary, setChangeSummary] = useState('');
  const [creatingVersion, setCreatingVersion] = useState(false);

  async function handleCreateNewVersion() {
    if (!activeBrief || !draftContent) return;
    if (changeSummary.trim().length < 3) {
      showToast('Please describe what changed in at least 3 characters.', 'error');
      return;
    }
    setCreatingVersion(true);
    try {
      const res = await apiFetch<{ message: string; brief: BriefData }>(
        `/api/briefs/${activeBrief.id}/versions`,
        {
          method: 'POST',
          body: JSON.stringify({
            content: draftContent,
            changeSummary: changeSummary.trim(),
          }),
        }
      );
      showToast(res.message, 'success');
      setShowNewVersionModal(false);
      setChangeSummary('');
      await loadDetail(res.brief.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create version', 'error');
    } finally {
      setCreatingVersion(false);
    }
  }

  async function loadDetail(focusBriefId?: string) {
    if (!id) return;
    try {
      const res = await apiFetch<{ request: AdminRequestDetailData }>(`/api/admin/requests/${id}`);
      setRequest(res.request);
      const targetBrief =
        (focusBriefId && res.request.briefs.find((b) => b.id === focusBriefId)) ||
        res.request.briefs[0] ||
        null;
      if (targetBrief) {
        setSelectedBriefId(targetBrief.id);
        setDraftContent(targetBrief.content);
        setDirty(false);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load request', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const activeBrief: BriefData | null =
    request?.briefs.find((b) => b.id === selectedBriefId) ?? request?.briefs[0] ?? null;

  const isLatestVersion = activeBrief ? activeBrief.id === request?.briefs[0]?.id : false;
  const isApproved = activeBrief?.status === 'APPROVED';
  const readOnly = isApproved || !isLatestVersion;

  const totalAnsweredCount =
    request?.briefs.reduce(
      (sum, b) => sum + (b.questions?.filter((q) => q.status === 'ANSWERED').length ?? 0),
      0
    ) ?? 0;

  function handleSelectBrief(brief: BriefData) {
    setSelectedBriefId(brief.id);
    setDraftContent(brief.content);
    setDirty(false);
    setActiveQuote(null);
    setActiveTone(null);
  }

  async function handleSave() {
    if (!activeBrief || !draftContent) return;
    setSaving(true);
    try {
      await apiFetch(`/api/briefs/${activeBrief.id}`, {
        method: 'PUT',
        body: JSON.stringify({ content: draftContent }),
      });
      showToast('Brief changes saved.', 'success');
      setDirty(false);
      await loadDetail(activeBrief.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save changes', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleSendQuestions(
    questionIds: string[],
    customQuestions: Array<{ question: string; relatedItemId: string }>
  ) {
    if (!activeBrief) return;
    setSendingQuestions(true);
    try {
      const res = await apiFetch<{ message: string }>(
        `/api/briefs/${activeBrief.id}/questions/send`,
        {
          method: 'POST',
          body: JSON.stringify({ questionIds, customQuestions }),
        }
      );
      showToast(res.message, 'success');
      await loadDetail(activeBrief.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to send questions', 'error');
    } finally {
      setSendingQuestions(false);
    }
  }

  async function handleReanalyze() {
    if (!activeBrief) return;
    setReanalyzing(true);
    try {
      const res = await apiFetch<{ message: string; brief: BriefData }>(
        `/api/briefs/${activeBrief.id}/reanalyze`,
        { method: 'POST' }
      );
      showToast(res.message, 'success');
      await loadDetail(res.brief.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Re-analysis failed', 'error');
    } finally {
      setReanalyzing(false);
    }
  }

  async function handleRetryInitial() {
    if (!request) return;
    setRetrying(true);
    try {
      await apiFetch(`/api/admin/requests/${request.id}/retry-analysis`, { method: 'POST' });
      showToast('Analysis completed successfully!', 'success');
      await loadDetail();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Retry failed', 'error');
    } finally {
      setRetrying(false);
    }
  }

  async function handleApprove() {
    if (!activeBrief) return;
    setApproving(true);
    try {
      await apiFetch(`/api/briefs/${activeBrief.id}/approve`, { method: 'POST' });
      showToast('Brief approved and published to client!', 'success');
      setShowApproveModal(false);
      await loadDetail(activeBrief.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Approval failed', 'error');
    } finally {
      setApproving(false);
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="animate-pulse space-y-4">
          <div className="h-6 w-40 rounded bg-slate-200" />
          <div className="h-40 rounded-2xl bg-white border border-slate-200" />
        </div>
      </Layout>
    );
  }

  if (!request) {
    return (
      <Layout>
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <h1 className="text-lg font-bold text-slate-900">Request not found</h1>
          <Link to="/employee" className="mt-4 inline-block text-sm font-semibold text-purple-600">
            ← Back to Employee Dashboard
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <Link
        to="/employee"
        className="no-print inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-purple-700 transition"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to All Requests
      </Link>

      {/* Top Header & Actions */}
      <div className="no-print mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">{request.title}</h1>
              <StatusBadge status={request.status} />
              {draftContent && (
                <span className="inline-flex items-center rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-xs font-bold text-purple-700">
                  {computeCompletenessScore(draftContent).score}% Complete
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Client: <span className="font-medium text-slate-700">{request.client.name}</span> (
              {request.client.email}) · Submitted {new Date(request.createdAt).toLocaleString()}
            </p>
            {request.briefs.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-500 mr-1">Versions:</span>
                {request.briefs.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => handleSelectBrief(b)}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold border cursor-pointer transition ${
                      b.id === activeBrief?.id
                        ? 'border-purple-600 bg-purple-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-purple-300'
                    }`}
                  >
                    v{b.version}
                    {b.status === 'APPROVED' ? ' (Approved)' : ''}
                  </button>
                ))}
                {request.briefs.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setShowDiffModal(true)}
                    className="ml-2 inline-flex items-center gap-1 rounded-full border border-purple-300 bg-purple-50 px-2.5 py-0.5 text-xs font-semibold text-purple-700 hover:bg-purple-100 cursor-pointer"
                  >
                    <GitCompare className="h-3 w-3" />
                    Compare Versions
                  </button>
                )}
              </div>
            )}
          </div>

          {activeBrief && (
            <div className="flex flex-wrap items-center gap-2">
              {!readOnly && (
                <button
                  type="button"
                  disabled={!dirty || saving}
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? 'Saving...' : dirty ? 'Save Changes' : 'Saved'}
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowNewVersionModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition cursor-pointer"
              >
                <GitBranchPlus className="h-3.5 w-3.5 text-purple-600" />
                Save as New Version
              </button>

              {!readOnly && (
                <>
                  <button
                    type="button"
                    disabled={reanalyzing || totalAnsweredCount === 0}
                    title={
                      totalAnsweredCount === 0
                        ? 'Wait for the client to answer clarification questions before re-analyzing'
                        : 'Re-analyze request with client answers to create a new version'
                    }
                    onClick={handleReanalyze}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-purple-300 bg-purple-50 px-3.5 py-2 text-xs font-semibold text-purple-800 hover:bg-purple-100 disabled:opacity-50 transition cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {reanalyzing ? 'Re-analyzing...' : 'Re-analyze w/ Answers'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowApproveModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve Brief
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {draftContent && !isApproved && (
          <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
              <span>{draftContent.projectType}</span>
              <span>·</span>
              <span>Brief v{activeBrief?.version}</span>
            </div>
            <p className="mt-1 text-sm text-slate-800">{draftContent.projectSummary}</p>
          </div>
        )}
      </div>

      {/* Analysis Failed state */}
      {request.status === 'ANALYSIS_FAILED' && (
        <div className="mt-6">
          {retrying ? (
            <AnalysisSkeleton message="Retrying initial AI analysis..." />
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-5">
              <div className="flex items-start gap-2.5 text-sm text-red-900">
                <AlertTriangle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
                <div>
                  <p className="font-semibold">Initial AI analysis failed</p>
                  <p className="text-xs text-red-700 mt-0.5">
                    Retry to generate the structured 3-bucket brief for this request.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRetryInitial}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 transition cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                Retry Analysis
              </button>
            </div>
          )}
        </div>
      )}

      {/* Re-analyzing skeleton */}
      {reanalyzing && (
        <div className="mt-6">
          <AnalysisSkeleton message="Re-analyzing original request with client answers..." />
        </div>
      )}

      {/* Approved Printable Brief */}
      {isApproved && activeBrief && (
        <section className="mt-6">
          <BriefPrintable
            title={request.title}
            originalText={request.originalText}
            brief={activeBrief}
          />
        </section>
      )}

      {/* Side-by-side editor for Draft / Under Review / Awaiting Client */}
      {!isApproved && activeBrief && draftContent && !reanalyzing && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: immutable original request quote highlighter */}
          <div className="lg:col-span-4">
            <SourceQuoteViewer
              originalText={request.originalText}
              activeQuote={activeQuote}
              activeTone={activeTone}
            />
          </div>

          {/* Right: 3-bucket columns + questions + checklist */}
          <div className="lg:col-span-8 space-y-6">
            <BucketColumns
              content={draftContent}
              readOnly={readOnly}
              onChange={(updated) => {
                setDraftContent(updated);
                setDirty(true);
              }}
              onSelectQuote={(quote, tone) => {
                setActiveQuote(quote);
                setActiveTone(tone);
              }}
            />

            <QuestionSelector
              questions={activeBrief.questions ?? []}
              readOnly={readOnly}
              sending={sendingQuestions}
              onSend={handleSendQuestions}
            />

            {draftContent.checklist.length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <ClipboardCheck className="h-4 w-4 text-purple-600" />
                  Developer Checklist ({draftContent.checklist.length})
                </div>
                <ul className="mt-3 space-y-2">
                  {draftContent.checklist.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                    >
                      <span className="mt-0.5 h-4 w-4 shrink-0 rounded border border-slate-300 bg-white" />
                      <div>
                        <p className="text-slate-800">{item.task}</p>
                        <span className="text-[11px] font-medium uppercase text-slate-500">
                          {item.category}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      )}

      {/* Round 3.1 & 3.3 Panels */}
      {activeBrief && !reanalyzing && (
        <div className="no-print mt-6 space-y-6">
          <StructuredBriefPanel
            briefId={activeBrief.id}
            initialBrief={activeBrief.structuredBrief}
            readOnly={readOnly}
            onUpdated={(sb) =>
              setRequest((prev) =>
                prev
                  ? {
                      ...prev,
                      briefs: prev.briefs.map((b) =>
                        b.id === activeBrief.id ? { ...b, structuredBrief: sb } : b
                      ),
                    }
                  : prev
              )
            }
          />
          <RiskAnalysisPanel
            briefId={activeBrief.id}
            initialAnalysis={activeBrief.riskAnalysis}
            onUpdated={(ra) =>
              setRequest((prev) =>
                prev
                  ? {
                      ...prev,
                      briefs: prev.briefs.map((b) =>
                        b.id === activeBrief.id ? { ...b, riskAnalysis: ra } : b
                      ),
                    }
                  : prev
              )
            }
          />
        </div>
      )}

      {/* Version Diff Modal */}
      {showDiffModal && request && (
        <VersionDiffModal
          requestId={request.id}
          briefs={request.briefs}
          onClose={() => setShowDiffModal(false)}
        />
      )}

      {/* Save as New Version Modal */}
      {showNewVersionModal && activeBrief && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">
              Save as New Version (v{(request.briefs[0]?.version ?? activeBrief.version) + 1})
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Retains v{activeBrief.version} in history and records your revision with change
              attribution.
            </p>
            <textarea
              rows={3}
              value={changeSummary}
              onChange={(e) => setChangeSummary(e.target.value)}
              placeholder="Briefly describe what changed (e.g., Added payment gateway scope after client call)..."
              className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewVersionModal(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={creatingVersion}
                onClick={handleCreateNewVersion}
                className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-700 disabled:opacity-60 cursor-pointer"
              >
                {creatingVersion ? 'Saving...' : 'Create Version'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Approve Confirmation Modal */}
      {showApproveModal && activeBrief && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Approve Brief v{activeBrief.version}?</h2>
            <p className="mt-2 text-sm text-slate-600">
              Once approved, this brief becomes read-only and immediately visible to the client as
              the finalized, printable project scope.
            </p>
            {dirty && (
              <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800">
                You have unsaved edits. Save your changes first if you want them included in the
                approved brief.
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowApproveModal(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
            <button
              type="button"
              disabled={approving}
              onClick={handleApprove}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
            >
              {approving ? 'Approving...' : 'Confirm & Approve'}
            </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
