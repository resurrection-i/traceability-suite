function SkeletonBase({ className = '' }) {
  return (
    <div className={`bg-slate-200 rounded-lg relative overflow-hidden ${className}`}>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/40 to-transparent" />
    </div>
  );
}

export function SkeletonText({ lines = 1, className = '' }) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <SkeletonBase
          key={i}
          className={`h-4 ${i === lines - 1 && lines > 1 ? 'w-3/4' : 'w-full'}`}
        />
      ))}
    </div>
  );
}

export function SkeletonCard({ className = '' }) {
  return (
    <div className={`bg-white rounded-xl border border-slate-200 p-6 ${className}`}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1 space-y-2">
          <SkeletonBase className="h-5 w-1/3" />
          <SkeletonBase className="h-4 w-1/4" />
        </div>
        <SkeletonBase className="w-16 h-6 rounded-full" />
      </div>
      <SkeletonText lines={3} />
      <div className="flex gap-2 mt-4">
        <SkeletonBase className="h-9 w-20 rounded-lg" />
        <SkeletonBase className="h-9 w-20 rounded-lg" />
      </div>
    </div>
  );
}

export function SkeletonStats() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {[1, 2, 3].map(i => (
        <div key={i} className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <SkeletonBase className="h-3 w-20" />
              <SkeletonBase className="h-8 w-12" />
            </div>
            <SkeletonBase className="w-12 h-12 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5 }) {
  return (
    <div className="space-y-3">
      <div className="flex gap-4 pb-3 border-b border-slate-200">
        {[2, 3, 2, 2, 1].map((w, i) => (
          <SkeletonBase key={i} className={`h-3 flex-${w}`} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 items-center py-2">
          <SkeletonBase className="h-10 w-10 rounded-full flex-none" />
          <SkeletonBase className="h-4 flex-2" />
          <SkeletonBase className="h-4 flex-3" />
          <SkeletonBase className="h-4 flex-2" />
          <SkeletonBase className="h-6 w-16 rounded-full flex-none" />
          <SkeletonBase className="h-8 w-8 rounded flex-none" />
        </div>
      ))}
    </div>
  );
}

export default SkeletonBase;
