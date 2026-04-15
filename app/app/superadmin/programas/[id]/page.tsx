import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { AsignarTemaBtn } from "@/components/programas/AsignarTemaBtn";
import { GestionInscripciones } from "@/components/programas/InscribirLiderBtn";
import { Tema } from "@/types";

interface Props {
  params: Promise<{ id: string }>;
}

function calcularEstadoMes(fechaDesbloqueo: string | null): "desbloqueado" | "proximo" | "bloqueado" {
  if (!fechaDesbloqueo) return "bloqueado";
  const hoy = new Date();
  const diff = Math.ceil((new Date(fechaDesbloqueo).getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
  if (diff <= 0) return "desbloqueado";
  if (diff <= 14) return "proximo";
  return "bloqueado";
}

export default async function DetalleProgramaPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: programa } = await supabase
    .from("programas")
    .select("*, empresas(id, nombre)")
    .eq("id", id)
    .single();

  if (!programa) notFound();

  const empresa = programa.empresas as { id: string; nombre: string } | null;

  // Temas con contenido completo
  const { data: programaTemas } = await supabase
    .from("programa_temas")
    .select("*, temas(id, nombre, icono, descripcion, criterios, duracion_max_min, contenido_teorico, contexto_lider)")
    .eq("programa_id", id)
    .order("mes");

  const { data: todosLosTemas } = await supabase
    .from("temas")
    .select("id, nombre, icono")
    .order("nombre");

  const { data: lideresEmpresa } = empresa
    ? await supabase
        .from("usuarios")
        .select("id, nombre, email")
        .eq("empresa_id", empresa.id)
        .eq("rol", "lider")
        .eq("activo", true)
    : { data: [] };

  const { data: inscripciones } = await supabase
    .from("inscripciones")
    .select("id, usuario_id, estado, usuarios(nombre, email)")
    .eq("programa_id", id);

  // Progreso de cada inscrito por programa_tema
  const inscritosActivos = (inscripciones ?? []).filter((i) => i.estado === "activa");
  const programaTemaIds = (programaTemas ?? []).map((pt) => pt.id);

  const { data: todosProgresos } = programaTemaIds.length > 0
    ? await supabase
        .from("progreso_mensual")
        .select("usuario_id, programa_tema_id, completado, mejor_puntaje, intentos")
        .in("programa_tema_id", programaTemaIds)
    : { data: [] };

  // Map: usuarioId -> Set de programa_tema_ids completados
  const progresoMap = new Map<string, Map<string, { completado: boolean; mejor_puntaje: number | null; intentos: number }>>();
  for (const p of todosProgresos ?? []) {
    if (!progresoMap.has(p.usuario_id)) progresoMap.set(p.usuario_id, new Map());
    progresoMap.get(p.usuario_id)!.set(p.programa_tema_id, p);
  }

  const mesMap = new Map((programaTemas ?? []).map((pt) => [pt.mes, pt]));
  const meses = Array.from({ length: programa.duracion_meses }, (_, i) => {
    const mes = i + 1;
    const pt = mesMap.get(mes);
    const tema = pt?.temas as (Tema | null);
    const estado = calcularEstadoMes(pt?.fecha_desbloqueo ?? null);
    const fechaStr = pt?.fecha_desbloqueo
      ? new Date(pt.fecha_desbloqueo).toLocaleDateString("es-CL", { month: "short", year: "numeric" })
      : null;
    return { mes, pt, tema, estado, fechaStr };
  });

  const estadoColor = {
    desbloqueado: { bg: "rgba(34,197,94,0.08)", border: "rgba(34,197,94,0.2)", badge: "#22c55e", label: "Activo" },
    proximo: { bg: "rgba(245,158,11,0.08)", border: "rgba(245,158,11,0.2)", badge: "#f59e0b", label: "Próximo" },
    bloqueado: { bg: "rgba(255,255,255,0.02)", border: "rgba(255,255,255,0.06)", badge: "#6b6f82", label: "Bloqueado" },
  };

  const progresoGlobal = (usuario_id: string) => {
    const ups = progresoMap.get(usuario_id);
    if (!ups) return 0;
    const completados = [...ups.values()].filter((v) => v.completado).length;
    return programaTemas?.length ? Math.round((completados / programaTemas.length) * 100) : 0;
  };

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Header */}
      <div>
        <Link href="/app/superadmin/programas" className="text-sm flex items-center gap-1 mb-4 w-fit" style={{ color: "#6b6f82" }}>
          ← Volver a programas
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>{programa.nombre}</h1>
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              <span className="text-sm" style={{ color: "#8b8fa3" }}>{empresa?.nombre}</span>
              <span style={{ color: "#6b6f82" }}>·</span>
              <span className="text-sm" style={{ color: "#8b8fa3" }}>
                {programa.duracion_meses} meses · inicio {new Date(programa.fecha_inicio).toLocaleDateString("es-CL", { month: "long", year: "numeric" })}
              </span>
              <span
                className="text-xs px-2 py-0.5 rounded-full"
                style={{
                  background: programa.activo ? "rgba(34,197,94,0.15)" : "rgba(107,111,130,0.15)",
                  color: programa.activo ? "#22c55e" : "#6b6f82",
                }}
              >
                {programa.activo ? "Activo" : "Inactivo"}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={`/app/superadmin/analytics?programa=${id}`}
              className="px-4 py-2 rounded-xl text-sm font-medium"
              style={{ background: "rgba(77,148,255,0.12)", color: "#4d94ff", border: "1px solid rgba(77,148,255,0.2)" }}
            >
              📊 Analytics
            </Link>
            <Link
              href={`/app/superadmin/programas/${id}/editar`}
              className="px-4 py-2 rounded-xl text-sm font-medium"
              style={{ background: "rgba(255,255,255,0.06)", color: "#8b8fa3" }}
            >
              Editar
            </Link>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Temas asignados", value: `${programaTemas?.length ?? 0} / ${programa.duracion_meses}`, color: "#4d94ff" },
          { label: "Líderes inscritos", value: inscritosActivos.length, color: "#22c55e" },
          { label: "Meses desbloqueados", value: meses.filter((m) => m.estado === "desbloqueado").length, color: "#f59e0b" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl p-4" style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}>
            <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
            <p className="text-xs mt-1" style={{ color: "#8b8fa3" }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Timeline de temas */}
      <section>
        <h2 className="font-semibold mb-4" style={{ color: "#e8e9ed" }}>Temas por mes</h2>
        <div className="space-y-3">
          {meses.map(({ mes, tema, estado, fechaStr, pt }) => {
            const c = estadoColor[estado];
            const secciones = tema?.contenido_teorico?.secciones ?? [];
            const criterios = tema?.criterios ?? [];

            return (
              <div
                key={mes}
                className="rounded-2xl overflow-hidden"
                style={{ background: c.bg, border: `1px solid ${c.border}` }}
              >
                {/* Fila principal */}
                <div className="flex items-center gap-4 p-4">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0"
                    style={{ background: "rgba(0,0,0,0.2)", color: c.badge }}
                  >
                    {mes}
                  </div>

                  <div className="flex-1 min-w-0">
                    {tema ? (
                      <>
                        <div className="flex items-center gap-2">
                          <span className="text-base">{tema.icono ?? "📚"}</span>
                          <p className="font-semibold text-sm" style={{ color: "#e8e9ed" }}>{tema.nombre}</p>
                        </div>
                        {tema.descripcion && (
                          <p className="text-xs mt-0.5 truncate" style={{ color: "#8b8fa3" }}>{tema.descripcion}</p>
                        )}
                      </>
                    ) : (
                      <p className="text-sm italic" style={{ color: "#6b6f82" }}>Sin tema asignado</p>
                    )}
                    {fechaStr && (
                      <p className="text-xs mt-0.5" style={{ color: c.badge }}>
                        {c.label} · {fechaStr}
                      </p>
                    )}
                  </div>

                  {/* Indicadores de las dos partes */}
                  {tema && (
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className="text-xs px-2.5 py-1 rounded-lg flex items-center gap-1"
                        style={{ background: "rgba(77,148,255,0.12)", color: "#4d94ff", border: "1px solid rgba(77,148,255,0.2)" }}
                      >
                        📖 {secciones.length > 0 ? `${secciones.length} secc.` : "Sin contenido"}
                      </span>
                      <span
                        className="text-xs px-2.5 py-1 rounded-lg flex items-center gap-1"
                        style={{ background: "rgba(167,139,250,0.12)", color: "#a78bfa", border: "1px solid rgba(167,139,250,0.2)" }}
                      >
                        🎯 {criterios.length} criterio{criterios.length !== 1 ? "s" : ""}
                      </span>
                      <span
                        className="text-xs px-2.5 py-1 rounded-lg"
                        style={{ background: "rgba(107,111,130,0.12)", color: "#6b6f82" }}
                      >
                        {tema.duracion_max_min} min
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 shrink-0">
                    {tema && (
                      <Link
                        href={`/app/superadmin/temas/${tema.id}/editar`}
                        className="text-xs px-3 py-1.5 rounded-lg"
                        style={{ background: "rgba(167,139,250,0.1)", color: "#a78bfa", border: "1px solid rgba(167,139,250,0.2)" }}
                      >
                        ✏️ Editar tema
                      </Link>
                    )}
                    <AsignarTemaBtn
                      programaId={id}
                      fechaInicio={programa.fecha_inicio}
                      mes={mes}
                      temaActual={tema ? { id: tema.id, nombre: tema.nombre, icono: tema.icono } : null}
                      temas={(todosLosTemas ?? []) as Pick<Tema, "id" | "nombre" | "icono">[]}
                    />
                  </div>
                </div>

                {/* Detalle expandido: dos partes */}
                {tema && (secciones.length > 0 || criterios.length > 0) && (
                  <div
                    className="grid grid-cols-2 gap-0"
                    style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}
                  >
                    {/* Parte 1: Contenido */}
                    <div
                      className="p-4 space-y-2"
                      style={{ borderRight: "1px solid rgba(255,255,255,0.05)" }}
                    >
                      <p className="text-xs font-semibold uppercase tracking-wide flex items-center gap-1.5" style={{ color: "#4d94ff" }}>
                        <span>📄</span> Parte 1 · Contenido
                      </p>
                      {secciones.length > 0 ? (
                        <div className="space-y-1">
                          {secciones.map((s, i) => (
                            <div key={i} className="flex items-center gap-2">
                              <span className="text-xs" style={{ color: "#6b6f82" }}>📄</span>
                              <p className="text-xs truncate" style={{ color: "#8b8fa3" }}>
                                {s.titulo || s.nombre_archivo || "PDF sin título"}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs italic" style={{ color: "#6b6f82" }}>Sin PDFs cargados</p>
                      )}
                    </div>

                    {/* Parte 2: Ejercicio de roleplay */}
                    <div className="p-4 space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wide flex items-center gap-1.5" style={{ color: "#a78bfa" }}>
                        <span>🎯</span> Parte 2 · Ejercicio de roleplay
                      </p>
                      <div className="space-y-1">
                        {criterios.map((cr, i) => (
                          <div key={i} className="flex items-center justify-between">
                            <p className="text-xs truncate" style={{ color: "#8b8fa3" }}>{cr.nombre}</p>
                            <span
                              className="text-xs px-1.5 py-0.5 rounded ml-2 shrink-0"
                              style={{ background: "rgba(167,139,250,0.1)", color: "#a78bfa" }}
                            >
                              {cr.peso}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Progreso de inscritos en este tema */}
                {pt && inscritosActivos.length > 0 && (
                  <div
                    className="px-4 pb-3 pt-2"
                    style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}
                  >
                    <p className="text-xs mb-2" style={{ color: "#6b6f82" }}>Progreso de líderes inscritos</p>
                    <div className="flex flex-wrap gap-2">
                      {inscritosActivos.map((insc) => {
                        const usuario = insc.usuarios as unknown as { nombre: string } | null;
                        const p = progresoMap.get(insc.usuario_id)?.get(pt.id);
                        const initials = (usuario?.nombre ?? "?")
                          .split(" ")
                          .slice(0, 2)
                          .map((w: string) => w[0])
                          .join("")
                          .toUpperCase();
                        return (
                          <div
                            key={insc.usuario_id}
                            className="flex items-center gap-1.5 text-xs px-2 py-1 rounded-lg"
                            style={{ background: "rgba(255,255,255,0.04)", color: "#8b8fa3" }}
                            title={usuario?.nombre ?? insc.usuario_id}
                          >
                            <div
                              className="w-5 h-5 rounded-full flex items-center justify-center font-bold"
                              style={{
                                background: p?.completado ? "rgba(34,197,94,0.2)" : "rgba(107,111,130,0.2)",
                                color: p?.completado ? "#22c55e" : "#6b6f82",
                                fontSize: "9px",
                              }}
                            >
                              {initials}
                            </div>
                            <span>
                              {p?.completado
                                ? `✓ ${Number(p.mejor_puntaje ?? 0).toFixed(1)}`
                                : p?.intentos
                                ? `${p.intentos} int.`
                                : "Pendiente"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Inscripciones + progreso global */}
      <section>
        <h2 className="font-semibold mb-4" style={{ color: "#e8e9ed" }}>Líderes inscritos</h2>
        <div className="rounded-xl" style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}>
          {/* Progreso global por inscrito */}
          {inscritosActivos.length > 0 && (programaTemas?.length ?? 0) > 0 && (
            <div className="p-5 space-y-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              <p className="text-sm font-medium" style={{ color: "#e8e9ed" }}>Progreso general</p>
              {inscritosActivos.map((insc) => {
                const usuario = insc.usuarios as unknown as { nombre: string; email: string } | null;
                const pct = progresoGlobal(insc.usuario_id);
                const completados = progresoMap.get(insc.usuario_id)
                  ? [...progresoMap.get(insc.usuario_id)!.values()].filter((v) => v.completado).length
                  : 0;
                const initials = (usuario?.nombre ?? "?")
                  .split(" ")
                  .slice(0, 2)
                  .map((w: string) => w[0])
                  .join("")
                  .toUpperCase();
                return (
                  <div key={insc.usuario_id} className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                      style={{ background: "rgba(34,197,94,0.15)", color: "#22c55e" }}
                    >
                      {initials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between text-xs mb-1">
                        <span style={{ color: "#e8e9ed" }}>{usuario?.nombre}</span>
                        <span style={{ color: "#6b6f82" }}>{completados} / {programaTemas?.length ?? 0} temas</span>
                      </div>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                            background: pct === 100 ? "#22c55e" : "linear-gradient(90deg, #1e6deb, #4d94ff)",
                          }}
                        />
                      </div>
                    </div>
                    <span className="text-xs font-semibold shrink-0" style={{ color: pct === 100 ? "#22c55e" : "#4d94ff" }}>
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="p-5">
            <GestionInscripciones
              programaId={id}
              lideresDisponibles={(lideresEmpresa ?? []) as { id: string; nombre: string; email: string }[]}
              inscripciones={
                (inscripciones ?? []).map((i) => ({
                  id: i.id,
                  usuario_id: i.usuario_id,
                  estado: i.estado,
                  usuarios: i.usuarios as unknown as { nombre: string; email: string } | null,
                }))
              }
            />
          </div>
        </div>
      </section>
    </div>
  );
}
