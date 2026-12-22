export function CardListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="animate-pulse rounded-xl border border-slate-200 bg-white p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="h-5 w-48 rounded bg-slate-200" />
            <div className="h-5 w-24 rounded-full bg-slate-200" />
          </div>
          <div className="h-4 w-full rounded bg-slate-100" />
          <div className="h-4 w-2/3 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export function AnalysisSkeleton({ message = 'Analyzing your request with AI...' }: { message?: string }) {
  return (
    <div className="rounded-2xl border border-purple-200 bg-purple-50/70 p-6">
      <div className="flex items-center gap-3">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-purple-300 border-t-purple-700" />
        <p className="text-sm font-semibold text-purple-900">{message}</p>
      </div>
      <p className="mt-1.5 text-xs text-purple-700">
        Extracting confirmed facts, flagging ambiguities, and identifying missing decisions. This usually takes a few seconds.
      </p>
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 animate-pulse">
        <div className="h-16 rounded-xl bg-white/80 border border-purple-100" />
        <div className="h-16 rounded-xl bg-white/80 border border-purple-100" />
        <div className="h-16 rounded-xl bg-white/80 border border-purple-100" />
      </div>
    </div>
  );
}
