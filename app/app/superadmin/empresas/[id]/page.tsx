import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EmpresaDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: empresa }, { data: usuarios }, { data: programas }] = await Promise.all([
    supabase.from("empresas").select("*").eq("id", id).single(),
    supabase.from("usuarios").select("id, nombre, email, rol, activo").eq("empresa_id", id).order("nombre"),
    supabase.from("programas").select("id, nombre, activo, fecha_inicio, duracion_meses").eq("empresa_id", id).order("fecha_inicio", { ascending: false }),
  ]);

  if (!empresa) notFound();

  const ROL_COLOR: Record<string, { bg: string; text: string }> = {
    superadmin: { bg: "rgba(167,139,250,0.15)", text: "#a78bfa" },
    admin_empresa: { bg: "rgba(77,148,255,0.15)", text: "#4d94ff" },
    lider: { bg: "rgba(34,197,94,0.15)", text: "#22c55e" },
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* Back */}
      <Link
        href="/app/superadmin/empresas"
        className="text-sm flex items-center gap-1 w-fit"
        style={{ color: "#6b6f82" }}
      >
        ← Volver a empresas
      </Link>

      {/* Header */}
      <div className="flex items-start gap-4">
        {empresa.logo_url ? (
          <img
            src={empresa.logo_url}
            alt={empresa.nombre}
            className="w-16 h-16 rounded-2xl object-contain"
            style={{ background: "rgba(255,255,255,0.05)", padding: "6px" }}
          />
        ) : (
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold shrink-0"
            style={{ background: "rgba(30,109,235,0.2)", color: "#4d94ff" }}
          >
            {empresa.nombre[0].toUpperCase()}
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>{empresa.nombre}</h1>
          <div className="flex items-center gap-3 mt-1 text-sm" style={{ color: "#6b6f82" }}>
            <span>Creada: {new Date(empresa.created_at).toLocaleDateString("es-CL", { day: "numeric", month: "long", year: "numeric" })}</span>
            <span
              className="text-xs px-2 py-0.5 rounded-full"
              style={{
                background: empresa.activa ? "rgba(34,197,94,0.15)" : "rgba(107,111,130,0.15)",
                color: empresa.activa ? "#22c55e" : "#6b6f82",
              }}
            >
              {empresa.activa ? "Activa" : "Inactiva"}
            </span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        {[
          { label: "Usuarios", value: usuarios?.length ?? 0, icon: "👥", color: "#4d94ff" },
          { label: "Programas", value: programas?.length ?? 0, icon: "📋", color: "#f59e0b" },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-xl p-5"
            style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
          >
            <p className="text-2xl mb-1">{s.icon}</p>
            <p className="text-3xl font-bold" style={{ color: s.color }}>{s.value}</p>
            <p className="text-sm mt-0.5" style={{ color: "#8b8fa3" }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Programas */}
      <div
        className="rounded-2xl p-6 space-y-4"
        style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        <h2 className="font-semibold" style={{ color: "#e8e9ed" }}>Programas</h2>
        {!programas || programas.length === 0 ? (
          <p className="text-sm" style={{ color: "#6b6f82" }}>Sin programas asignados</p>
        ) : (
          <div className="space-y-2">
            {programas.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl px-4 py-3"
                style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}
              >
                <div>
                  <p className="text-sm font-medium" style={{ color: "#e8e9ed" }}>{p.nombre}</p>
                  <p className="text-xs mt-0.5" style={{ color: "#6b6f82" }}>
                    Inicio: {new Date(p.fecha_inicio).toLocaleDateString("es-CL", { month: "long", year: "numeric" })}
                    {" · "}{p.duracion_meses} meses
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="text-xs px-2 py-0.5 rounded-full"
                    style={{
                      background: p.activo ? "rgba(34,197,94,0.15)" : "rgba(107,111,130,0.15)",
                      color: p.activo ? "#22c55e" : "#6b6f82",
                    }}
                  >
                    {p.activo ? "Activo" : "Inactivo"}
                  </span>
                  <Link
                    href={`/app/superadmin/programas/${p.id}`}
                    className="text-xs px-3 py-1.5 rounded-lg"
                    style={{ background: "rgba(30,109,235,0.12)", color: "#4d94ff" }}
                  >
                    Ver
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Usuarios */}
      <div
        className="rounded-2xl p-6 space-y-4"
        style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        <h2 className="font-semibold" style={{ color: "#e8e9ed" }}>Usuarios ({usuarios?.length ?? 0})</h2>
        {!usuarios || usuarios.length === 0 ? (
          <p className="text-sm" style={{ color: "#6b6f82" }}>Sin usuarios en esta empresa</p>
        ) : (
          <div className="space-y-2">
            {usuarios.map((u) => {
              const rolStyle = ROL_COLOR[u.rol] ?? { bg: "rgba(107,111,130,0.15)", text: "#6b6f82" };
              const initials = u.nombre.split(" ").slice(0, 2).map((w: string) => w[0]).join("").toUpperCase();
              return (
                <div
                  key={u.id}
                  className="flex items-center gap-3 rounded-xl px-4 py-3"
                  style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                    style={{ background: rolStyle.bg, color: rolStyle.text }}
                  >
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium" style={{ color: "#e8e9ed" }}>{u.nombre}</p>
                    <p className="text-xs" style={{ color: "#6b6f82" }}>{u.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{ background: rolStyle.bg, color: rolStyle.text }}
                    >
                      {u.rol}
                    </span>
                    <span
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{
                        background: u.activo ? "rgba(34,197,94,0.1)" : "rgba(107,111,130,0.1)",
                        color: u.activo ? "#22c55e" : "#6b6f82",
                      }}
                    >
                      {u.activo ? "Activo" : "Inactivo"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
