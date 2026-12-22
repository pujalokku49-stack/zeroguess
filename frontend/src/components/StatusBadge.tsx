import { BriefStatus, RequestStatus } from '../types';

const STATUS_STYLES: Record<string, { label: string; className: string }> = {
  SUBMITTED: {
    label: 'Submitted',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  ANALYZED: {
    label: 'Analyzed',
    className: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  ANALYSIS_FAILED: {
    label: 'Analysis Failed',
    className: 'bg-red-50 text-red-700 border-red-200',
  },
  AWAITING_CLIENT: {
    label: 'Awaiting Client',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  UNDER_REVIEW: {
    label: 'Under Review',
    className: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  APPROVED: {
    label: 'Approved',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  DRAFT: {
    label: 'Draft',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  READY_FOR_REVIEW: {
    label: 'Ready for Review',
    className: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
};

export function StatusBadge({ status }: { status: RequestStatus | BriefStatus }) {
  const cfg = STATUS_STYLES[status] ?? {
    label: status,
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}
