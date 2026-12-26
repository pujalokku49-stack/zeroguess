import { useEffect, useState } from 'react';
import { ShieldAlert, Sparkles, Check, XCircle, RotateCcw, Info } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { RiskAnalysis, RiskStatus } from '../../types';

interface RiskAnalysisPanelProps {
  briefId: string;
  initialAnalysis: RiskAnalysis | null | undefined;
  onUpdated: (analysis: RiskAnalysis) => void;
}

const SEVERITY_BADGE: Record<string, string> = {
  high: 'bg-red-100 text-red-800 border-red-200',
  medium: 'bg-amber-100 text-amber-800 border-amber-200',
  low: 'bg-slate-100 text-slate-700 border-slate-200',
};

const TYPE_LABEL: Record<string, string> = {
  scope_conflict: 'Scope Conflict',
  dependency: 'Dependency',
  timeline_concern: 'Timeline Concern',
  budget_concern: 'Budget Concern',
  ambiguity_risk: 'Ambiguity Risk',
};

export function RiskAnalysisPanel({
  briefId,
  initialAnalysis,
  onUpdated,
}: RiskAnalysisPanelProps) {
  const { showToast } = useToast();
  const [analysis, setAnalysis] = useState<RiskAnalysis | null>(initialAnalysis ?? null);
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<'ALL' | RiskStatus>('ALL');

  useEffect(() => {
    setAnalysis(initialAnalysis ?? null);
  }, [briefId, initialAnalysis]);

  async function handleRun() {
    setRunning(true);
    try {
      const res = await apiFetch<{ riskAnalysis: RiskAnalysis }>(
        `/api/briefs/${briefId}/risks/analyze`,
        { method: 'POST' }
      );
      setAnalysis(res.riskAnalysis);
      onUpdated(res.riskAnalysis);
      showToast('Scope & risk analysis completed.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Risk analysis failed', 'error');
    } finally {
      setRunning(false);
    }
  }

  async function persistAnalysis(next: RiskAnalysis) {
    setAnalysis(next);
    setSaving(true);
    try {
      await apiFetch(`/api/briefs/${briefId}/risks`, {
        method: 'PUT',
        body: JSON.stringify({ riskAnalysis: next }),
      });
      onUpdated(next);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update risk status', 'error');
    } finally {
      setSaving(false);
    }
  }

  function updateRiskStatus(riskId: string, status: RiskStatus) {
    if (!analysis) return;
    persistAnalysis({
      ...analysis,
      risks: analysis.risks.map((r) => (r.id === riskId ? { ...r, status } : r)),
    });
  }

  const visibleRisks = analysis
    ? analysis.risks.filter((r) => filter === 'ALL' || r.status === filter)
    : [];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <ShieldAlert className="h-4 w-4 text-purple-600" />
            AI Scope & Risk Analysis
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Flags potential conflicts, dependencies, and tight timelines for human review.
          </p>
        </div>

        <button
          type="button"
          disabled={running || saving}
          onClick={handleRun}
          className="inline-flex items-center gap-1.5 rounded-lg bg-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-purple-700 disabled:opacity-60 cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {running ? 'Analyzing...' : analysis ? 'Re-run Risk Check' : 'Run Risk Check'}
        </button>
      </div>

      {running && (
        <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-purple-200 bg-purple-50 p-4 text-xs font-medium text-purple-800">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-purple-300 border-t-purple-700" />
          Checking for potential scope conflicts, dependencies, and timeline risks...
        </div>
      )}

      {!analysis && !running ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
          No risk analysis has been run on this version yet. Click{' '}
          <strong>Run Risk Check</strong> to flag potential concerns.
        </div>
      ) : (
        analysis &&
        !running && (
          <div className="mt-4 space-y-4">
            {/* Explicit Uncertainty Disclaimer */}
            <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-xs text-indigo-900">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-indigo-600" />
              <div>
                <p className="font-semibold">{analysis.overallAssessment}</p>
                <p className="mt-1 text-indigo-800">{analysis.uncertaintyNote}</p>
              </div>
            </div>

            {/* Status filter */}
            <div className="flex flex-wrap gap-1.5">
              {(['ALL', 'OPEN', 'ACKNOWLEDGED', 'DISMISSED'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setFilter(s)}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer transition ${
                    filter === s
                      ? 'border-purple-600 bg-purple-600 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-purple-300'
                  }`}
                >
                  {s === 'ALL' ? `All (${analysis.risks.length})` : s}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {visibleRisks.length === 0 ? (
                <p className="text-xs italic text-slate-500">No risk items match this filter.</p>
              ) : (
                visibleRisks.map((risk) => (
                  <div
                    key={risk.id}
                    className={`rounded-xl border p-4 transition ${
                      risk.status === 'DISMISSED'
                        ? 'border-slate-200 bg-slate-50 opacity-70'
                        : risk.status === 'ACKNOWLEDGED'
                        ? 'border-emerald-200 bg-emerald-50/30'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                            SEVERITY_BADGE[risk.severity] || SEVERITY_BADGE.low
                          }`}
                        >
                          {risk.severity}
                        </span>
                        <span className="text-[11px] font-semibold text-purple-700">
                          {TYPE_LABEL[risk.type] || risk.type}
                        </span>
                        {risk.status !== 'OPEN' && (
                          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                            {risk.status}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {risk.status !== 'ACKNOWLEDGED' && (
                          <button
                            type="button"
                            onClick={() => updateRiskStatus(risk.id, 'ACKNOWLEDGED')}
                            className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                          >
                            <Check className="h-3 w-3" /> Acknowledge
                          </button>
                        )}
                        {risk.status !== 'DISMISSED' ? (
                          <button
                            type="button"
                            onClick={() => updateRiskStatus(risk.id, 'DISMISSED')}
                            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                          >
                            <XCircle className="h-3 w-3" /> Dismiss
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => updateRiskStatus(risk.id, 'OPEN')}
                            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" /> Restore
                          </button>
                        )}
                      </div>
                    </div>

                    <h4 className="mt-2 text-sm font-bold text-slate-900">{risk.title}</h4>
                    <p className="mt-1 text-xs text-slate-700">{risk.explanation}</p>
                    <p className="mt-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-800">
                      <span className="font-semibold text-purple-700">Suggested action:</span>{' '}
                      {risk.suggestedAction}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )
      )}
    </section>
  );
}
