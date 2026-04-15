import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function LiderPerfilAdmin({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  // Verificar que el admin es de la misma empresa
  const { data: { user } } = await supabase.auth.getUser();
  const { data: yo } = await supabase
    .from("usuarios")
    .select("empresa_id, rol")
    .eq("id", user!.id)
    .single();

  const { data: lider } = await supabase
    .from("usuarios")
    .select("*, empresas(nombre)")
    .eq("id", id)
    .single();

  if (!lider) notFound();

  // Admin solo puede ver líderes de su empresa (superadmin ve todos)
  if (yo?.rol === "admin_empresa" && lider.empresa_id !== yo.empresa_id) notFound();

  // Datos del programa
  const { data: inscripcion } = await supabase
    .from("inscripciones")
    .select("estado, fecha_inscripcion, programas(id, nombre, duracion_meses, fecha_inicio)")
    .eq("usuario_id", id)
    .eq("estado", "activa")
    .single();

  const programa = inscripcion?.programas as unknown as {
    id: string; nombre: string; duracion_meses: number; fecha_inicio: string;
  } | null;

  // Temas del programa + progreso
  const { data: programaTemas } = programa
    ? await supabase
        .from("programa_temas")
        .select("*, temas(id, nombre, icono, criterios)")
        .eq("programa_id", programa.id)
        .order("mes")
    : { data: [] };

  const { data: progresos } = await supabase
    .from("progreso_mensual")
    .select("*")
    .eq("usuario_id", id);

  const progresoMap = new Map((progresos ?? []).map((p) => [p.programa_tema_id, p]));

  // Sesiones
  const { data: sesiones } = await supabase
    .from("sesiones")
    .select("id, puntaje_global, duracion_segundos, estado, created_at, temas(nombre, icono)")
    .eq("usuario_id", id)
    .order("created_at", { ascending: false });

  const sesionesCompletadas = (sesiones ?? []).filter((s) => s.estado === "completada");
  const puntajes = sesionesCompletadas.map((s) => s.puntaje_global).filter((p): p is number => p !== null);
  const promedio = puntajes.length ? puntajes.reduce((a, b) => a + b, 0) / puntajes.length : null;
  const mejorPuntaje = puntajes.length ? Math.max(...puntajes) : null;
  const totalCompletados = (progresos ?? []).filter((p) => p.completado).length;
  const totalTemas = programaTemas?.length ?? 0;
  const progresoGlobal = totalTemas > 0 ? Math.round((totalCompletados / totalTemas) * 100) : 0;

  const initials = lider.nombre.split(" ").slice(0, 2).map((w: string) => w[0]).join("").toUpperCase();

  return (
    <div className="max-w-3xl space-y-6">
      {/* Back */}
      <Link href="/app/admin/lideres" className="text-sm flex items-center gap-1 w-fit" style={{ color: "#6b6f82" }}>
        ← Volver a líderes
      </Link>

      {/* Header */}
      <div className="flex items-start gap-5">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold shrink-0"
          style={{ background: "rgba(30,109,235,0.2)", color: "#4d94ff" }}
        >
          {initials}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap mb-0.5">
            <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>{lider.nombre}</h1>
            <span
              className="text-xs px-2 py-0.5 rounded-full"
              style={{
                background: lider.activo ? "rgba(34,197,94,0.15)" : "rgba(107,111,130,0.15)",
                color: lider.activo ? "#22c55e" : "#6b6f82",
              }}
            >
              {lider.activo ? "Activo" : "Inactivo"}
            </span>
          </div>
          <p className="text-sm" style={{ color: "#8b8fa3" }}>{lider.email}</p>
          {programa && (
            <p className="text-xs mt-1" style={{ color: "#6b6f82" }}>
              📋 {programa.nombre} · inscrito desde{" "}
              {new Date(inscripcion!.fecha_inscripcion!).toLocaleDateString("es-CL", { month: "long", year: "numeric" })}
            </p>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "Temas completados", value: `${totalCompletados} / ${totalTemas}`, color: "#22c55e" },
          { label: "Sesiones", value: sesionesCompletadas.length, color: "#4d94ff" },
          { label: "Promedio", value: promedio != null ? `${promedio.toFixed(1)}` : "—", color: "#f59e0b" },
          { label: "Mejor puntaje", value: mejorPuntaje != null ? `${mejorPuntaje.toFixed(1)}` : "—", color: "#a78bfa" },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-xl p-4"
            style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
          >
            <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
            <p className="text-xs mt-1" style={{ color: "#8b8fa3" }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Progreso del programa */}
      {programa && totalTemas > 0 && (
        <div
          className="rounded-2xl p-6 space-y-5"
          style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-semibold" style={{ color: "#e8e9ed" }}>Progreso — {programa.nombre}</h2>
            <span className="text-2xl font-bold" style={{ color: progresoGlobal === 100 ? "#22c55e" : "#4d94ff" }}>
              {progresoGlobal}%
            </span>
          </div>

          {/* Barra global */}
          <div className="h-2 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
            <div
              className="h-full rounded-full"
              style={{
                width: `${progresoGlobal}%`,
                background: progresoGlobal === 100 ? "#22c55e" : "linear-gradient(90deg, #1e6deb, #4d94ff)",
              }}
            />
          </div>

          {/* Temas */}
          <div className="space-y-2">
            {(programaTemas ?? []).map((pt) => {
              const tema = pt.temas as { id: string; nombre: string; icono: string | null; criterios: { nombre: string; peso: number }[] } | null;
              const prog = progresoMap.get(pt.id);
              const desbloqueado = pt.fecha_desbloqueo ? new Date(pt.fecha_desbloqueo) <= new Date() : true;
              const completado = prog?.completado ?? false;

              return (
                <div
                  key={pt.id}
                  className="flex items-center gap-3 rounded-xl px-4 py-3"
                  style={{
                    background: completado
                      ? "rgba(34,197,94,0.06)"
                      : desbloqueado
                      ? "rgba(30,109,235,0.05)"
                      : "rgba(255,255,255,0.02)",
                    border: `1px solid ${completado ? "rgba(34,197,94,0.2)" : desbloqueado ? "rgba(30,109,235,0.15)" : "rgba(255,255,255,0.05)"}`,
                    opacity: desbloqueado ? 1 : 0.5,
                  }}
                >
                  {/* Número mes */}
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
                    style={{
                      background: completado ? "rgba(34,197,94,0.2)" : "rgba(255,255,255,0.06)",
                      color: completado ? "#22c55e" : "#6b6f82",
                    }}
                  >
                    {completado ? "✓" : pt.mes}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{tema?.icono ?? "📚"}</span>
                      <p className="text-sm font-medium truncate" style={{ color: "#e8e9ed" }}>
                        {tema?.nombre ?? "Sin tema"}
                      </p>
                    </div>
                    {prog && (
                      <p className="text-xs mt-0.5" style={{ color: "#6b6f82" }}>
                        {prog.intentos} intento{prog.intentos !== 1 ? "s" : ""}
                        {prog.contenido_visto && " · ✓ Contenido leído"}
                      </p>
                    )}
                  </div>

                  {/* Puntaje */}
                  <div className="shrink-0 text-right">
                    {prog?.mejor_puntaje != null ? (
                      <>
                        <p
                          className="text-lg font-bold"
                          style={{
                            color: Number(prog.mejor_puntaje) >= 7
                              ? "#22c55e"
                              : Number(prog.mejor_puntaje) >= 5
                              ? "#f59e0b"
                              : "#ef4444",
                          }}
                        >
                          {Number(prog.mejor_puntaje).toFixed(1)}
                        </p>
                        <p className="text-xs" style={{ color: "#6b6f82" }}>mejor</p>
                      </>
                    ) : (
                      !desbloqueado && <span className="text-lg">🔒</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Historial de sesiones */}
      <div
        className="rounded-2xl p-6"
        style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        <h2 className="font-semibold mb-4" style={{ color: "#e8e9ed" }}>
          Historial de sesiones ({sesionesCompletadas.length})
        </h2>

        {sesionesCompletadas.length === 0 ? (
          <p className="text-sm text-center py-6" style={{ color: "#6b6f82" }}>Sin sesiones completadas aún.</p>
        ) : (
          <div className="space-y-2">
            {sesionesCompletadas.map((s) => {
              const tema = s.temas as unknown as { nombre: string; icono: string | null } | null;
              const dur = s.duracion_segundos
                ? `${Math.floor(s.duracion_segundos / 60)}m ${s.duracion_segundos % 60}s`
                : null;
              const puntaje = s.puntaje_global != null ? Number(s.puntaje_global) : null;

              return (
                <div
                  key={s.id}
                  className="flex items-center gap-3 rounded-xl px-4 py-3"
                  style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}
                >
                  <span className="text-xl shrink-0">{tema?.icono ?? "💬"}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: "#e8e9ed" }}>{tema?.nombre ?? "—"}</p>
                    <p className="text-xs" style={{ color: "#6b6f82" }}>
                      {new Date(s.created_at).toLocaleDateString("es-CL", {
                        day: "numeric", month: "short", year: "numeric",
                      })}
                      {dur && ` · ${dur}`}
                    </p>
                  </div>
                  {puntaje != null && (
                    <div className="text-right shrink-0">
                      <p
                        className="font-bold"
                        style={{ color: puntaje >= 7 ? "#22c55e" : puntaje >= 5 ? "#f59e0b" : "#ef4444" }}
                      >
                        {puntaje.toFixed(1)}
                      </p>
                      <p className="text-xs" style={{ color: "#6b6f82" }}>/10</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
