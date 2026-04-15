"use client";

interface HeaderProps {
  nombreUsuario: string;
  nombreEmpresa?: string;
  avatarUrl?: string | null;
}

export function Header({ nombreUsuario, nombreEmpresa, avatarUrl }: HeaderProps) {
  const initials = nombreUsuario
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <header
      className="h-14 flex items-center justify-between px-6 sticky top-0 z-20"
      style={{
        background: "#0f1117",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      {/* Left: breadcrumb placeholder */}
      <div />

      {/* Right: user info */}
      <div className="flex items-center gap-3">
        {nombreEmpresa && (
          <span className="text-sm" style={{ color: "#6b6f82" }}>
            {nombreEmpresa}
          </span>
        )}
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold"
            style={{
              background: avatarUrl ? "transparent" : "rgba(30,109,235,0.25)",
              color: "#4d94ff",
            }}
          >
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt={nombreUsuario} className="w-full h-full rounded-full object-cover" />
            ) : (
              initials
            )}
          </div>
          <span className="text-sm font-medium" style={{ color: "#e8e9ed" }}>
            {nombreUsuario}
          </span>
        </div>
      </div>
    </header>
  );
}
