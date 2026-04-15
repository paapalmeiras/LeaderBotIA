// Reusable loading skeleton that renders inside the AppShell main area

function SkeletonBlock({ className = "" }: { className?: string }) {
  return (
    <div
      className={`bg-[#1a1f2e] rounded-xl animate-pulse ${className}`}
    />
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <SkeletonBlock className="h-7 w-48" />
          <SkeletonBlock className="h-4 w-72" />
        </div>
        <SkeletonBlock className="h-9 w-28 rounded-lg" />
      </div>

      {/* Stat cards row */}
      <div className="grid grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="bg-[#1a1f2e] rounded-xl p-5 border border-white/5 space-y-3"
          >
            <SkeletonBlock className="h-4 w-24" />
            <SkeletonBlock className="h-8 w-16" />
            <SkeletonBlock className="h-3 w-32" />
          </div>
        ))}
      </div>

      {/* Main content area */}
      <div className="bg-[#1a1f2e] rounded-xl border border-white/5 overflow-hidden">
        {/* Table header */}
        <div className="flex items-center gap-4 px-5 py-4 border-b border-white/5">
          <SkeletonBlock className="h-4 w-32" />
          <SkeletonBlock className="h-4 w-24" />
          <SkeletonBlock className="h-4 w-28" />
          <div className="ml-auto">
            <SkeletonBlock className="h-4 w-20" />
          </div>
        </div>

        {/* Table rows */}
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-4 px-5 py-4 border-b border-white/5 last:border-0"
            style={{ opacity: 1 - i * 0.15 }}
          >
            <SkeletonBlock className="h-8 w-8 rounded-full flex-shrink-0" />
            <SkeletonBlock className="h-4 w-40" />
            <SkeletonBlock className="h-4 w-28" />
            <SkeletonBlock className="h-4 w-20" />
            <div className="ml-auto flex gap-2">
              <SkeletonBlock className="h-7 w-16 rounded-md" />
              <SkeletonBlock className="h-7 w-7 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Lighter skeleton for detail/single-record pages
export function PageSkeletonDetail() {
  return (
    <div className="space-y-6">
      {/* Back link + heading */}
      <div className="space-y-3">
        <SkeletonBlock className="h-4 w-24" />
        <SkeletonBlock className="h-8 w-64" />
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-4">
          <div className="bg-[#1a1f2e] rounded-xl border border-white/5 p-6 space-y-4">
            <SkeletonBlock className="h-5 w-32" />
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-3/4" />
            <SkeletonBlock className="h-4 w-5/6" />
          </div>
          <div className="bg-[#1a1f2e] rounded-xl border border-white/5 p-6 space-y-3">
            <SkeletonBlock className="h-5 w-40" />
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 py-2 border-b border-white/5 last:border-0">
                <SkeletonBlock className="h-4 w-32" />
                <SkeletonBlock className="h-4 w-20" />
                <div className="ml-auto">
                  <SkeletonBlock className="h-6 w-16 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <div className="bg-[#1a1f2e] rounded-xl border border-white/5 p-5 space-y-3">
            <SkeletonBlock className="h-4 w-20" />
            <SkeletonBlock className="h-12 w-12 rounded-xl" />
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-3/4" />
          </div>
        </div>
      </div>
    </div>
  );
}
