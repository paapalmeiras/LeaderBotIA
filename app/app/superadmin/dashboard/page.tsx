import { createClient } from "@/lib/supabase/server";

export default async function SuperadminDashboard() {
  const supabase = await createClient();

  const [
    { count: totalEmpresas },
    { count: totalUsuarios },
    { count: totalSesiones },
    { count: totalProgramas },
  ] = await Promise.all([
    supabase.from("empresas").select("*", { count: "exact", head: true }),
    supabase.from("usuarios").select("*", { count: "exact", head: true }),
    supabase.from("sesiones").select("*", { count: "exact", head: true }).eq("estado", "completada"),
    supabase.from("programas").select("*", { count: "exact", head: true }),
  ]);

  const metrics = [
    { label: "Empresas", value: totalEmpresas ?? 0, color: "#4d94ff", icon: "🏢" },
    { label: "Usuarios", value: totalUsuarios ?? 0, color: "#22c55e", icon: "👥" },
    { label: "Sesiones completadas", value: totalSesiones ?? 0, color: "#f59e0b", icon: "✅" },
    { label: "Programas activos", value: totalProgramas ?? 0, color: "#a78bfa", icon: "📅" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>Dashboard global</h1>
        <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>Métricas de toda la plataforma</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m) => (
          <div
            key={m.label}
            className="rounded-xl p-6"
            style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
          >
            <p className="text-2xl mb-2">{m.icon}</p>
            <p className="text-3xl font-bold" style={{ color: m.color }}>{m.value}</p>
            <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>{m.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
