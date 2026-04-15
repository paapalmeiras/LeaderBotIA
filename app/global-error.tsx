"use client";

// global-error must render its own <html> and <body> because it replaces the root layout

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="es" className="dark">
      <body style={{ background: "#0f1117", color: "#e8e9ed", margin: 0, fontFamily: "system-ui, sans-serif" }}>
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            padding: "24px",
          }}
        >
          {/* Icon */}
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              background: "rgba(239,68,68,0.1)",
              border: "1px solid rgba(239,68,68,0.2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 24,
            }}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" strokeWidth="3" />
            </svg>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 24 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: "#1e6deb", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: "bold", fontSize: 13 }}>
              LB
            </div>
            <span style={{ fontWeight: 600, fontSize: 18 }}>LeaderBot</span>
          </div>

          <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 8, margin: "0 0 8px" }}>
            Error crítico de la aplicación
          </h2>
          <p style={{ color: "#8b8fa3", fontSize: 14, marginBottom: 4, maxWidth: 360 }}>
            Ocurrió un error inesperado. Por favor recarga la página.
          </p>
          {error.digest && (
            <p style={{ color: "#6b6f82", fontSize: 12, fontFamily: "monospace", marginBottom: 28 }}>
              Error ID: {error.digest}
            </p>
          )}
          <div style={{ marginBottom: error.digest ? 0 : 28 }} />

          <div style={{ display: "flex", gap: 12 }}>
            <button
              onClick={reset}
              style={{
                padding: "10px 20px",
                background: "#1e6deb",
                color: "white",
                border: "none",
                borderRadius: 10,
                fontSize: 14,
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Reintentar
            </button>
            <a
              href="/"
              style={{
                padding: "10px 20px",
                background: "#1a1f2e",
                color: "#8b8fa3",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 10,
                fontSize: 14,
                fontWeight: 500,
                textDecoration: "none",
              }}
            >
              Ir al inicio
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
