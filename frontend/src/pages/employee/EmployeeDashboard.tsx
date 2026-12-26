import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Inbox, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { Layout } from '../../components/Layout';
import { StatusBadge } from '../../components/StatusBadge';
import { CardListSkeleton } from '../../components/Skeletons';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AdminRequestSummary, RequestStatus } from '../../types';

const STATUS_FILTERS: Array<{ value: 'ALL' | RequestStatus; label: string }> = [
  { value: 'ALL', label: 'All Requests' },
  { value: 'ANALYZED', label: 'Analyzed' },
  { value: 'AWAITING_CLIENT', label: 'Awaiting Client' },
  { value: 'UNDER_REVIEW', label: 'Under Review' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'ANALYSIS_FAILED', label: 'Failed' },
];

export function EmployeeDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [requests, setRequests] = useState<AdminRequestSummary[]>([]);
  const [filter, setFilter] = useState<'ALL' | RequestStatus>('ALL');
  const [loading, setLoading] = useState(true);

  async function loadRequests(selectedFilter: 'ALL' | RequestStatus) {
    setLoading(true);
    try {
      const qs = selectedFilter === 'ALL' ? '' : `?status=${selectedFilter}`;
      const res = await apiFetch<{ requests: AdminRequestSummary[] }>(`/api/admin/requests${qs}`);
      setRequests(res.requests);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load requests', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  return (
    <Layout>
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Employee Review Dashboard</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review AI-structured briefs, verify verbatim quotes, send clarification questions, and
          approve finalized scopes.
        </p>
        {user?.role === 'DEMO_EMPLOYEE' && (
          <p className="mt-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
            Demo employee access is limited to fictional sample requests.
          </p>
        )}
      </div>

      {/* Status Filters */}
      <div className="mt-6 flex flex-wrap gap-2">
        {STATUS_FILTERS.map((f) => {
          const active = filter === f.value;
          return (
            <button
              key={f.value}
              type="button"
              onClick={() => setFilter(f.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer border ${
                active
                  ? 'border-purple-600 bg-purple-600 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-purple-300 hover:text-purple-700'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Requests Table / Cards */}
      <section className="mt-6">
        {loading ? (
          <CardListSkeleton count={4} />
        ) : requests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Inbox className="mx-auto h-10 w-10 text-slate-400" />
            <h3 className="mt-4 text-base font-semibold text-slate-900">
              No requests found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {filter === 'ALL'
                ? 'Client project requests will appear here once submitted.'
                : `No requests currently have status "${filter.replace('_', ' ')}".`}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Project</th>
                    <th className="px-5 py-3.5">Client</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Brief</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {requests.map((req) => (
                    <tr key={req.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">{req.title}</p>
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 max-w-sm">
                          {req.originalText}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">{req.client.name}</p>
                        <p className="text-xs text-slate-500">{req.client.email}</p>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={req.status} />
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600">
                        {req.latestBrief ? (
                          <div className="flex flex-col gap-1">
                            <span className="font-semibold text-slate-800">
                              v{req.latestBrief.version}
                              {typeof req.latestBrief.completenessScore === 'number' && (
                                <span className="ml-1.5 inline-flex items-center rounded-full bg-purple-50 border border-purple-200 px-2 py-0.5 text-[10px] font-bold text-purple-700">
                                  {req.latestBrief.completenessScore}%
                                </span>
                              )}
                            </span>
                            {req.latestBrief.answeredQuestionsCount > 0 && (
                              <span className="inline-flex items-center gap-1 text-indigo-700 font-medium">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {req.latestBrief.answeredQuestionsCount} answered
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          to={`/employee/requests/${req.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-purple-700 transition"
                        >
                          Review
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </Layout>
  );
}
