import { CheckCircle2, AlertTriangle, HelpCircle, Printer, ClipboardCheck } from 'lucide-react';
import { BriefData } from '../types';

export function BriefPrintable({
  title,
  originalText,
  brief,
}: {
  title: string;
  originalText: string;
  brief: BriefData;
}) {
  const { content } = brief;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm print:border-0 print:shadow-none print:p-0">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              Approved Final Brief · v{brief.version}
            </span>
            <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              {content.projectType}
            </span>
          </div>
          <h2 className="mt-3 text-2xl font-bold text-slate-900">{title}</h2>
          <p className="mt-2 text-sm text-slate-600 max-w-3xl">{content.projectSummary}</p>
          {brief.approvedAt && (
            <p className="mt-2 text-xs text-slate-500">
              Approved on {new Date(brief.approvedAt).toLocaleString()}
              {brief.approvedBy ? ` by ${brief.approvedBy.name}` : ''}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-purple-700 transition cursor-pointer"
        >
          <Printer className="h-4 w-4" />
          Download as PDF / Print
        </button>
      </div>

      {/* Original Request */}
      <section className="mt-6">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Original Client Request (Immutable)
        </h3>
        <blockquote className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 whitespace-pre-wrap">
          {originalText}
        </blockquote>
      </section>

      {/* Three Buckets */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-5 print:grid-cols-1">
        {/* Confirmed */}
        <section className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
          <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
            <CheckCircle2 className="h-4 w-4" />
            Confirmed ({content.confirmed.length})
          </div>
          <div className="mt-3 space-y-3">
            {content.confirmed.length === 0 ? (
              <p className="text-xs text-emerald-700/80">No confirmed requirements recorded.</p>
            ) : (
              content.confirmed.map((item) => (
                <div key={item.id} className="rounded-lg bg-white border border-emerald-100 p-3">
                  <span className="text-[11px] font-semibold uppercase text-emerald-700">
                    {item.category}
                  </span>
                  <p className="mt-1 text-sm text-slate-900">{item.requirement}</p>
                  <p className="mt-1.5 text-xs text-slate-500 italic">
                    “{item.sourceQuote}”
                  </p>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Unclear */}
        <section className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
          <div className="flex items-center gap-2 text-amber-800 font-semibold text-sm">
            <AlertTriangle className="h-4 w-4" />
            Unclear ({content.unclear.length})
          </div>
          <div className="mt-3 space-y-3">
            {content.unclear.length === 0 ? (
              <p className="text-xs text-amber-700/80">No remaining unclear items.</p>
            ) : (
              content.unclear.map((item) => (
                <div key={item.id} className="rounded-lg bg-white border border-amber-100 p-3">
                  <span className="text-[11px] font-semibold uppercase text-amber-700">
                    {item.category}
                  </span>
                  <p className="mt-1 text-sm text-slate-900">{item.requirement}</p>
                  <p className="mt-1 text-xs text-amber-800">{item.reason}</p>
                  <p className="mt-1 text-xs text-slate-500 italic">
                    “{item.sourceQuote}”
                  </p>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Missing */}
        <section className="rounded-xl border border-red-200 bg-red-50/40 p-4">
          <div className="flex items-center gap-2 text-red-800 font-semibold text-sm">
            <HelpCircle className="h-4 w-4" />
            Missing ({content.missing.length})
          </div>
          <div className="mt-3 space-y-3">
            {content.missing.length === 0 ? (
              <p className="text-xs text-red-700/80">No missing decisions remaining.</p>
            ) : (
              content.missing.map((item) => (
                <div key={item.id} className="rounded-lg bg-white border border-red-100 p-3">
                  <span className="text-[11px] font-semibold uppercase text-red-700">
                    {item.category}
                  </span>
                  <p className="mt-1 text-sm text-slate-900">{item.decisionNeeded}</p>
                  <p className="mt-1 text-xs text-red-700">{item.whyItMatters}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Structured Project Brief (Round 3.1) */}
      {brief.structuredBrief && (
        <section className="mt-8 border-t border-slate-200 pt-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Structured Project Brief</h3>
          <p className="text-sm text-slate-700 leading-relaxed">{brief.structuredBrief.overview}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {[
              { label: 'Objectives', items: brief.structuredBrief.objectives },
              { label: 'Confirmed Features', items: brief.structuredBrief.confirmedFeatures },
              { label: 'Deliverables', items: brief.structuredBrief.deliverables },
              { label: 'Agreed Deadlines', items: brief.structuredBrief.agreedDeadlines },
              { label: 'Constraints', items: brief.structuredBrief.constraints },
              { label: 'Dependencies', items: brief.structuredBrief.dependencies },
              { label: 'Acceptance Criteria', items: brief.structuredBrief.acceptanceCriteria },
            ]
              .filter((g) => g.items.length > 0)
              .map((g) => (
                <div key={g.label} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="font-bold uppercase text-slate-600">{g.label}</div>
                  <ul className="mt-1.5 list-disc list-inside space-y-1 text-slate-800">
                    {g.items.map((text, idx) => (
                      <li key={idx}>{text}</li>
                    ))}
                  </ul>
                </div>
              ))}
          </div>
          {brief.structuredBrief.unresolvedItems.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3.5 text-xs">
              <div className="font-bold uppercase text-amber-800">Unresolved Items</div>
              <ul className="mt-1.5 space-y-1 text-amber-900">
                {brief.structuredBrief.unresolvedItems.map((u) => (
                  <li key={u.id}>
                    <strong>[{u.status}] {u.topic}:</strong> {u.detail}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Developer Checklist */}
      {content.checklist.length > 0 && (
        <section className="mt-8 border-t border-slate-200 pt-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <ClipboardCheck className="h-4 w-4 text-purple-600" />
            Developer Checklist
          </div>
          <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {content.checklist.map((item) => (
              <li
                key={item.id}
                className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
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
  );
}
