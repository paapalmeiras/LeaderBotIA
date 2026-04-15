import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function LiderPrograma() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: inscripcion } = await supabase
    .from("inscripciones")
    .select("programa_id, estado, fecha_inscripcion, programas(nombre, descripcion, fecha_inicio, duracion_meses)")
    .eq("usuario_id", user!.id)
    .eq("estado", "activa")
    .single();

  const programa = inscripcion?.programas as unknown as {
    nombre: string; descripcion: string | null;
    fecha_inicio: string; duracion_meses: number;
  } | null;

  const { data: temas } = inscripcion?.programa_id
    ? await supabase
        .from("programa_temas")
        .select("*, temas(id, nombre, descripcion, icono, criterios, duracion_max_min)")
        .eq("programa_id", inscripcion.programa_id)
        .order("mes")
    : { data: [] };

  const { data: progresos } = await supabase
    .from("progreso_mensual")
    .select("*")
    .eq("usuario_id", user!.id);

  // Sesiones recientes por tema
  const { data: sesiones } = await supabase
    .from("sesiones")
    .select("tema_id, puntaje_global, estado, created_at")
    .eq("usuario_id", user!.id)
    .eq("estado", "completada");

  const progresoMap = new Map((progresos ?? []).map((p) => [p.programa_tema_id, p]));

  // Mejor puntaje por tema
  const puntajeMap = new Map<string, number>();
  for (const s of sesiones ?? []) {
    if (s.puntaje_global !== null) {
      const actual = puntajeMap.get(s.tema_id) ?? 0;
      if (Number(s.puntaje_global) > actual) puntajeMap.set(s.tema_id, Number(s.puntaje_global));
    }
  }

  const hoy = new Date();

  const totalCompletados = (progresos ?? []).filter((p) => p.completado).length;
  const totalTemas = temas?.length ?? 0;
  const progresoGlobal = totalTemas > 0 ? Math.round((totalCompletados / totalTemas) * 100) : 0;

  if (!programa) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center space-y-3">
          <p className="text-4xl">📋</p>
          <p className="font-medium" style={{ color: "#e8e9ed" }}>Sin programa activo</p>
          <p className="text-sm" style={{ color: "#8b8fa3" }}>Contacta a tu administrador.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>Mi programa</h1>
        <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>
          {programa.nombre}
        </p>
      </div>

      {/* Info + progreso global */}
      <div
        className="rounded-2xl p-6"
        style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            {programa.descripcion && (
              <p className="text-sm mb-3" style={{ color: "#8b8fa3" }}>{programa.descripcion}</p>
            )}
            <div className="flex items-center gap-4 text-sm" style={{ color: "#6b6f82" }}>
              <span>📅 Inicio: {new Date(programa.fecha_inicio).toLocaleDateString("es-CL", { month: "long", year: "numeric" })}</span>
              <span>⏱ {programa.duracion_meses} meses</span>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-3xl font-bold" style={{ color: progresoGlobal === 100 ? "#22c55e" : "#4d94ff" }}>
              {progresoGlobal}%
            </p>
            <p className="text-xs mt-0.5" style={{ color: "#6b6f82" }}>completado</p>
          </div>
        </div>
        <div className="h-2 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${progresoGlobal}%`,
              background: progresoGlobal === 100 ? "#22c55e" : "linear-gradient(90deg, #1e6deb, #4d94ff)",
            }}
          />
        </div>
        <p className="text-xs mt-2" style={{ color: "#6b6f82" }}>
          {totalCompletados} de {totalTemas} temas completados
        </p>
      </div>

      {/* Timeline */}
      <div className="space-y-3">
        {(temas ?? []).map((pt) => {
          const tema = pt.temas as {
            id: string; nombre: string; descripcion: string | null;
            icono: string | null; criterios: { nombre: string; peso: number }[];
            duracion_max_min: number;
          } | null;

          const progreso = progresoMap.get(pt.id);
          const desbloqueado = pt.fecha_desbloqueo ? new Date(pt.fecha_desbloqueo) <= hoy : true;
          const completado = progreso?.completado ?? false;
          const esCurrent = desbloqueado && !completado;
          const puntaje = tema ? puntajeMap.get(tema.id) : undefined;
          const intentos = progreso?.intentos ?? 0;

          const fechaLabel = pt.fecha_desbloqueo
            ? new Date(pt.fecha_desbloqueo).toLocaleDateString("es-CL", { month: "short", year: "numeric" })
            : null;

          let borderColor = "rgba(255,255,255,0.06)";
          let bgColor = "#1a1f2e";
          if (completado) { borderColor = "rgba(34,197,94,0.3)"; bgColor = "rgba(34,197,94,0.04)"; }
          else if (esCurrent) { borderColor = "rgba(30,109,235,0.35)"; bgColor = "rgba(30,109,235,0.06)"; }

          return (
            <div
              key={pt.id}
              className="rounded-2xl p-5 transition-all"
              style={{ background: bgColor, border: `1px solid ${borderColor}`, opacity: desbloqueado ? 1 : 0.55 }}
            >
              <div className="flex items-start gap-4">
                {/* Mes + estado */}
                <div className="flex flex-col items-center gap-1 shrink-0 w-12">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm"
                    style={{
                      background: completado
                        ? "rgba(34,197,94,0.2)"
                        : esCurrent
                        ? "rgba(30,109,235,0.2)"
                        : "rgba(255,255,255,0.05)",
                      color: completado ? "#22c55e" : esCurrent ? "#4d94ff" : "#6b6f82",
                    }}
                  >
                    {completado ? "✓" : pt.mes}
                  </div>
                  {fechaLabel && (
                    <span className="text-xs text-center" style={{ color: "#6b6f82", fontSize: "10px" }}>
                      {fechaLabel}
                    </span>
                  )}
                </div>

                {/* Contenido */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    {esCurrent && (
                      <span
                        className="text-xs px-2 py-0.5 rounded-full font-medium"
                        style={{ background: "rgba(30,109,235,0.2)", color: "#4d94ff" }}
                      >
                        Mes actual
                      </span>
                    )}
                    {completado && (
                      <span
                        className="text-xs px-2 py-0.5 rounded-full"
                        style={{ background: "rgba(34,197,94,0.15)", color: "#22c55e" }}
                      >
                        Completado
                      </span>
                    )}
                    {!desbloqueado && (
                      <span
                        className="text-xs px-2 py-0.5 rounded-full"
                        style={{ background: "rgba(107,111,130,0.15)", color: "#6b6f82" }}
                      >
                        🔒 Bloqueado
                      </span>
                    )}
                  </div>

                  {tema ? (
                    <>
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{tema.icono ?? "📚"}</span>
                        <p className="font-semibold" style={{ color: "#e8e9ed" }}>{tema.nombre}</p>
                      </div>
                      {tema.descripcion && (
                        <p className="text-sm mt-1 truncate" style={{ color: "#8b8fa3" }}>
                          {tema.descripcion}
                        </p>
                      )}
                      {desbloqueado && (
                        <div className="flex items-center gap-3 mt-2 text-xs" style={{ color: "#6b6f82" }}>
                          <span>{tema.criterios.length} criterios</span>
                          <span>·</span>
                          <span>{tema.duracion_max_min} min máx</span>
                          {intentos > 0 && (
                            <>
                              <span>·</span>
                              <span>{intentos} intento{intentos !== 1 ? "s" : ""}</span>
                            </>
                          )}
                          {progreso?.contenido_visto && (
                            <>
                              <span>·</span>
                              <span style={{ color: "#22c55e" }}>✓ Leído</span>
                            </>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-sm italic" style={{ color: "#6b6f82" }}>Sin tema asignado</p>
                  )}
                </div>

                {/* Puntaje + acciones */}
                {desbloqueado && tema && (
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    {puntaje !== undefined && (
                      <div className="text-right">
                        <p
                          className="text-xl font-bold"
                          style={{ color: puntaje >= 7 ? "#22c55e" : puntaje >= 5 ? "#f59e0b" : "#ef4444" }}
                        >
                          {puntaje.toFixed(1)}
                        </p>
                        <p className="text-xs" style={{ color: "#6b6f82" }}>mejor</p>
                      </div>
                    )}
                    <div className="flex gap-2">
                      <Link
                        href={`/app/lider/tema/${tema.id}`}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium"
                        style={{ background: "rgba(255,255,255,0.06)", color: "#8b8fa3" }}
                      >
                        Ver tema
                      </Link>
                      <Link
                        href={`/app/lider/desafio/${tema.id}`}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium"
                        style={{ background: esCurrent ? "#1e6deb" : "rgba(30,109,235,0.12)", color: esCurrent ? "#fff" : "#4d94ff" }}
                      >
                        {completado ? "Repasar" : "Practicar"}
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* Barra de criterios si completado */}
              {completado && tema && puntaje !== undefined && (
                <div
                  className="mt-4 pt-4"
                  style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}
                >
                  <div className="flex gap-2">
                    {tema.criterios.map((c, i) => (
                      <div key={i} className="flex-1 space-y-1">
                        <p className="text-xs truncate" style={{ color: "#6b6f82" }}>{c.nombre}</p>
                        <div className="h-1 rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${(puntaje / 10) * 100}%`, background: "#22c55e" }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
