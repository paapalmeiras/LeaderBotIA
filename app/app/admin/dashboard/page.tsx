import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function AdminDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: yo } = await supabase
    .from("usuarios")
    .select("empresa_id")
    .eq("id", user!.id)
    .single();

  const empresaId = yo?.empresa_id;

  if (!empresaId) {
    return (
      <div className="flex items-center justify-center h-64">
        <p style={{ color: "#8b8fa3" }}>No tienes empresa asignada.</p>
      </div>
    );
  }

  // Métricas principales
  const [
    { count: totalLideres },
    { count: lideresActivos },
    { data: sesiones },
    { data: programas },
  ] = await Promise.all([
    supabase.from("usuarios").select("*", { count: "exact", head: true })
      .eq("empresa_id", empresaId).eq("rol", "lider"),
    supabase.from("inscripciones").select("usuarios!inner(*)", { count: "exact", head: true })
      .eq("estado", "activa").eq("usuarios.empresa_id", empresaId),
    supabase.from("sesiones")
      .select("puntaje_global, created_at, usuarios!inner(empresa_id)")
      .eq("estado", "completada")
      .eq("usuarios.empresa_id", empresaId)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.from("programas")
      .select("id, nombre, fecha_inicio, duracion_meses")
      .eq("empresa_id", empresaId)
      .eq("activo", true),
  ]);

  const puntajes = (sesiones ?? [])
    .map((s) => s.puntaje_global)
    .filter((p): p is number => p !== null);

  const promedio = puntajes.length > 0
    ? (puntajes.reduce((a, b) => a + b, 0) / puntajes.length).toFixed(1)
    : "—";

  // Top líderes por puntaje
  const { data: topLideres } = await supabase
    .from("progreso_mensual")
    .select("mejor_puntaje, intentos, usuarios!inner(id, nombre, empresa_id)")
    .eq("usuarios.empresa_id", empresaId)
    .not("mejor_puntaje", "is", null)
    .order("mejor_puntaje", { ascending: false })
    .limit(5);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>Dashboard</h1>
        <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>
          Métricas de tu empresa
        </p>
      </div>

      {/* Métricas */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Líderes registrados", value: totalLideres ?? 0, color: "#4d94ff", icon: "👥" },
          { label: "Inscripciones activas", value: lideresActivos ?? 0, color: "#22c55e", icon: "✅" },
          { label: "Sesiones completadas", value: puntajes.length, color: "#f59e0b", icon: "🎯" },
          { label: "Puntaje promedio", value: promedio, color: "#a78bfa", icon: "⭐" },
        ].map((m) => (
          <div
            key={m.label}
            className="rounded-xl p-5"
            style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
          >
            <p className="text-2xl mb-1">{m.icon}</p>
            <p className="text-2xl font-bold" style={{ color: m.color }}>{m.value}</p>
            <p className="text-xs mt-1" style={{ color: "#8b8fa3" }}>{m.label}</p>
          </div>
        ))}
      </div>

      {/* Programas activos */}
      {programas && programas.length > 0 && (
        <div
          className="rounded-2xl p-6"
          style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
        >
          <h2 className="font-semibold mb-4" style={{ color: "#e8e9ed" }}>Programas activos</h2>
          <div className="space-y-3">
            {programas.map((p) => {
              const mesesTranscurridos = Math.max(1,
                Math.ceil((new Date().getTime() - new Date(p.fecha_inicio).getTime()) / (1000 * 60 * 60 * 24 * 30))
              );
              const progreso = Math.min(100, (mesesTranscurridos / p.duracion_meses) * 100);
              return (
                <div key={p.id}>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-sm font-medium" style={{ color: "#e8e9ed" }}>{p.nombre}</p>
                    <p className="text-xs" style={{ color: "#6b6f82" }}>
                      Mes {Math.min(mesesTranscurridos, p.duracion_meses)} / {p.duracion_meses}
                    </p>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${progreso}%`, background: "#1e6deb" }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Top líderes */}
      {topLideres && topLideres.length > 0 && (
        <div
          className="rounded-2xl p-6"
          style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold" style={{ color: "#e8e9ed" }}>Top líderes</h2>
            <Link href="/app/admin/lideres" className="text-sm" style={{ color: "#4d94ff" }}>
              Ver todos →
            </Link>
          </div>
          <div className="space-y-2">
            {topLideres.map((l, i) => {
              const usuario = l.usuarios as unknown as { id: string; nombre: string } | null;
              const initials = (usuario?.nombre ?? "?")
                .split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
              return (
                <div
                  key={i}
                  className="flex items-center gap-3 p-3 rounded-xl"
                  style={{ background: "rgba(255,255,255,0.03)" }}
                >
                  <span className="text-sm font-bold w-5 text-center" style={{ color: "#6b6f82" }}>
                    {i + 1}
                  </span>
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                    style={{ background: "rgba(30,109,235,0.2)", color: "#4d94ff" }}
                  >
                    {initials}
                  </div>
                  <p className="flex-1 text-sm font-medium" style={{ color: "#e8e9ed" }}>
                    {usuario?.nombre ?? "—"}
                  </p>
                  <span className="font-bold" style={{ color: "#4d94ff" }}>
                    {Number(l.mejor_puntaje).toFixed(1)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
