"use client";

interface PageErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
  backHref?: string;
  backLabel?: string;
}

export function PageError({
  error,
  reset,
  backHref = "/",
  backLabel = "Ir al inicio",
}: PageErrorProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      {/* Icon */}
      <div className="w-16 h-16 rounded-2xl bg-[#ef4444]/10 border border-[#ef4444]/20 flex items-center justify-center mb-6">
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#ef4444"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" strokeWidth="3" />
        </svg>
      </div>

      <h2 className="text-xl font-semibold text-[#e8e9ed] mb-2">
        Algo salió mal
      </h2>
      <p className="text-[#8b8fa3] text-sm mb-1 max-w-sm">
        Ocurrió un error inesperado al cargar esta página.
      </p>
      {error.digest && (
        <p className="text-[#6b6f82] text-xs mb-6 font-mono">
          Error ID: {error.digest}
        </p>
      )}
      {!error.digest && <div className="mb-6" />}

      <div className="flex items-center gap-3">
        <button
          onClick={reset}
          className="px-5 py-2.5 bg-[#1e6deb] hover:bg-[#1a5fd4] text-white text-sm font-medium rounded-lg transition-colors"
        >
          Intentar de nuevo
        </button>
        <a
          href={backHref}
          className="px-5 py-2.5 bg-[#1a1f2e] hover:bg-[#1e2436] border border-white/8 text-[#8b8fa3] text-sm font-medium rounded-lg transition-colors"
        >
          {backLabel}
        </a>
      </div>
    </div>
  );
}
