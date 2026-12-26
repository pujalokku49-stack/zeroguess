import { useEffect, useState } from 'react';
import { GitCompare, X } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { BriefData, BriefDiffResponse } from '../../types';

interface VersionDiffModalProps {
  requestId: string;
  briefs: BriefData[];
  onClose: () => void;
}

const SOURCE_LABELS: Record<string, string> = {
  INITIAL_ANALYSIS: 'Initial AI Analysis',
  CLIENT_RESPONSE: 'Client Response Re-analysis',
  EMPLOYEE_EDIT: 'Employee Manual Edit',
  AI_BRIEF_GENERATION: 'AI Brief Generation',
};

export function VersionDiffModal({ requestId, briefs, onClose }: VersionDiffModalProps) {
  const { showToast } = useToast();
  const sorted = [...briefs].sort((a, b) => a.version - b.version);

  const [fromVersion, setFromVersion] = useState<number>(sorted[0]?.version ?? 1);
  const [toVersion, setToVersion] = useState<number>(
    sorted[sorted.length - 1]?.version ?? 1
  );
  const [data, setData] = useState<BriefDiffResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (sorted.length < 2) return;
    setLoading(true);
    apiFetch<BriefDiffResponse>(
      `/api/admin/requests/${requestId}/diff?from=${fromVersion}&to=${toVersion}`
    )
      .then(setData)
      .catch((err) => {
        showToast(err instanceof Error ? err.message : 'Failed to compare versions', 'error');
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestId, fromVersion, toVersion]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <GitCompare className="h-5 w-5 text-purple-600" />
            Compare Brief Versions
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 bg-slate-50 px-6 py-3 text-sm">
          <label className="flex items-center gap-2 font-medium text-slate-700">
            From:
            <select
              value={fromVersion}
              onChange={(e) => setFromVersion(Number(e.target.value))}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold"
            >
              {sorted.map((b) => (
                <option key={b.id} value={b.version}>
                  v{b.version} {b.status === 'APPROVED' ? '(Approved)' : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 font-medium text-slate-700">
            To:
            <select
              value={toVersion}
              onChange={(e) => setToVersion(Number(e.target.value))}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold"
            >
              {sorted.map((b) => (
                <option key={b.id} value={b.version}>
                  v{b.version} {b.status === 'APPROVED' ? '(Approved)' : ''}
                </option>
              ))}
            </select>
          </label>

          {data && (
            <div className="ml-auto flex items-center gap-2 text-xs font-bold">
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-800">
                +{data.diff.summary.added} added
              </span>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-800">
                ~{data.diff.summary.modified} modified
              </span>
              <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-red-800">
                -{data.diff.summary.removed} removed
              </span>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">Computing version diff...</div>
          ) : !data ? (
            <div className="py-10 text-center text-sm text-slate-500">Select two versions to compare.</div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="font-bold text-slate-700">v{data.from.version}</div>
                  <div className="text-slate-500 mt-0.5">
                    Source: {SOURCE_LABELS[data.from.changeSource] || data.from.changeSource}
                  </div>
                  {data.from.changeSummary && (
                    <div className="mt-1 text-slate-700">{data.from.changeSummary}</div>
                  )}
                </div>
                <div className="rounded-xl border border-purple-200 bg-purple-50/50 p-3">
                  <div className="font-bold text-purple-900">v{data.to.version}</div>
                  <div className="text-purple-700 mt-0.5">
                    Source: {SOURCE_LABELS[data.to.changeSource] || data.to.changeSource}
                    {data.to.createdBy ? ` · ${data.to.createdBy.name}` : ''}
                  </div>
                  {data.to.changeSummary && (
                    <div className="mt-1 text-slate-800">{data.to.changeSummary}</div>
                  )}
                </div>
              </div>

              {data.diff.projectSummaryChanged && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 text-xs space-y-1.5">
                  <div className="font-bold uppercase text-amber-800">Project Summary Changed</div>
                  <p className="text-red-700 line-through">{data.diff.previousSummary}</p>
                  <p className="text-emerald-800 font-medium">{data.diff.currentSummary}</p>
                </div>
              )}

              {data.diff.entries.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  No requirement differences between v{fromVersion} and v{toVersion}.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {data.diff.entries.map((entry) => {
                    const styles =
                      entry.changeType === 'added'
                        ? 'border-emerald-200 bg-emerald-50/60'
                        : entry.changeType === 'modified'
                        ? 'border-amber-200 bg-amber-50/60'
                        : 'border-red-200 bg-red-50/60';
                    const badgeStyles =
                      entry.changeType === 'added'
                        ? 'bg-emerald-200 text-emerald-900'
                        : entry.changeType === 'modified'
                        ? 'bg-amber-200 text-amber-900'
                        : 'bg-red-200 text-red-900';

                    return (
                      <div
                        key={`${entry.bucket}-${entry.id}-${entry.changeType}`}
                        className={`rounded-xl border p-3.5 text-xs ${styles}`}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${badgeStyles}`}>
                            {entry.changeType}
                          </span>
                          <span className="font-bold uppercase text-slate-600">{entry.bucket}</span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-500">{entry.category}</span>
                        </div>
                        {entry.before && (
                          <p className="mt-1.5 text-red-800/90">
                            <span className="font-semibold">Before:</span> {entry.before}
                          </p>
                        )}
                        {entry.after && (
                          <p className="mt-1 text-slate-900">
                            <span className="font-semibold">After:</span> {entry.after}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
