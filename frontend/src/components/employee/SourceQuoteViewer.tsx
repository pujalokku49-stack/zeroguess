import { Lock, Quote } from 'lucide-react';

interface SourceQuoteViewerProps {
  originalText: string;
  activeQuote: string | null;
  activeTone?: 'confirmed' | 'unclear' | null;
}

/**
 * Displays the immutable original client request side-by-side and highlights
 * the currently selected item's verbatim sourceQuote.
 */
export function SourceQuoteViewer({
  originalText,
  activeQuote,
  activeTone,
}: SourceQuoteViewerProps) {
  let content: React.ReactNode = originalText;
  let foundInOriginal = false;

  if (activeQuote && activeQuote.trim().length > 0) {
    const idx = originalText.toLowerCase().indexOf(activeQuote.trim().toLowerCase());
    if (idx !== -1) {
      foundInOriginal = true;
      const before = originalText.slice(0, idx);
      const match = originalText.slice(idx, idx + activeQuote.trim().length);
      const after = originalText.slice(idx + activeQuote.trim().length);
      const markClass =
        activeTone === 'confirmed'
          ? 'bg-emerald-200 text-emerald-950 ring-2 ring-emerald-400'
          : 'bg-amber-200 text-amber-950 ring-2 ring-amber-400';

      content = (
        <>
          {before}
          <mark className={`rounded px-1 py-0.5 font-medium ${markClass}`}>{match}</mark>
          {after}
        </>
      );
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-20">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <Lock className="h-3.5 w-3.5" />
          Original Request (Immutable)
        </div>
        {activeQuote && (
          <span
            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
              foundInOriginal
                ? 'bg-purple-50 text-purple-700 border border-purple-200'
                : 'bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            {foundInOriginal ? 'Matched in original' : 'From client answer'}
          </span>
        )}
      </div>

      <p className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap">
        {content}
      </p>

      {activeQuote ? (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-purple-50/70 border border-purple-100 p-3 text-xs text-purple-900">
          <Quote className="h-3.5 w-3.5 shrink-0 mt-0.5 text-purple-600" />
          <div>
            <span className="font-semibold">Selected source quote:</span> “{activeQuote}”
          </div>
        </div>
      ) : (
        <p className="mt-3 text-xs text-slate-500">
          Click any <strong>Confirmed</strong> or <strong>Unclear</strong> card to highlight its
          exact source quote here.
        </p>
      )}
    </div>
  );
}
