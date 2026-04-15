export default function AuthLoading() {
  return (
    <div className="min-h-screen bg-[#0f1117] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        {/* Logo placeholder */}
        <div className="w-10 h-10 rounded-xl bg-[#1e6deb]/20 animate-pulse" />
        {/* Form skeleton */}
        <div className="w-80 space-y-3 mt-4">
          <div className="h-4 w-32 bg-[#1a1f2e] rounded animate-pulse" />
          <div className="h-10 w-full bg-[#1a1f2e] rounded-lg animate-pulse" />
          <div className="h-4 w-24 bg-[#1a1f2e] rounded animate-pulse" />
          <div className="h-10 w-full bg-[#1a1f2e] rounded-lg animate-pulse" />
          <div className="h-10 w-full bg-[#1e6deb]/30 rounded-lg animate-pulse mt-2" />
        </div>
      </div>
    </div>
  );
}
