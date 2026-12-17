export function LoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading Chess.com profile">
      {/* Profile skeleton */}
      <div className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-slate-200 dark:bg-[#1F2630]" />
            <div className="space-y-2.5">
              <div className="h-5 w-44 rounded bg-slate-200 dark:bg-[#1F2630]" />
              <div className="h-3.5 w-64 rounded bg-slate-200 dark:bg-[#1F2630]" />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-24 rounded-lg bg-slate-200 dark:bg-[#1F2630]" />
            <div className="h-9 w-28 rounded-lg bg-slate-200 dark:bg-[#1F2630]" />
          </div>
        </div>
        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-[#252B36] grid grid-cols-2 sm:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <div className="h-3 w-20 rounded bg-slate-200 dark:bg-[#1F2630]" />
              <div className="h-4 w-28 rounded bg-slate-200 dark:bg-[#1F2630]" />
            </div>
          ))}
        </div>
      </div>

      {/* 4 Rating Cards skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-16 rounded bg-slate-200 dark:bg-[#1F2630]" />
              <div className="h-4 w-12 rounded bg-slate-200 dark:bg-[#1F2630]" />
            </div>
            <div className="h-8 w-24 rounded bg-slate-200 dark:bg-[#1F2630]" />
            <div className="h-2 w-full rounded bg-slate-200 dark:bg-[#1F2630]" />
            <div className="h-3.5 w-36 rounded bg-slate-200 dark:bg-[#1F2630]" />
          </div>
        ))}
      </div>

      {/* Charts skeleton */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="h-80 rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D]" />
        <div className="h-80 rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D]" />
      </div>
    </div>
  );
}
