import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function LiderDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Inscripción activa + programa
  const { data: inscripcion } = await supabase
    .from("inscripciones")
    .select("*, programas(id, nombre, fecha_inicio, duracion_meses)")
    .eq("usuario_id", user!.id)
    .eq("estado", "activa")
    .single();

  const programa = inscripcion?.programas as {
    id: string; nombre: string; fecha_inicio: string; duracion_meses: number;
  } | null;

  // Temas del programa + progreso
  const { data: programaTemas } = programa
    ? await supabase
        .from("programa_temas")
        .select("*, temas(id, nombre, icono, descripcion)")
        .eq("programa_id", programa.id)
        .eq("activo", true)
        .order("mes")
    : { data: [] };

  const { data: progresos } = await supabase
    .from("progreso_mensual")
    .select("*")
    .eq("usuario_id", user!.id);

  const progresoMap = new Map((progresos ?? []).map((p) => [p.programa_tema_id, p]));

  // Calcular mes actual del programa
  const hoy = new Date();
  const mesActualNum = programa
    ? Math.max(
        1,
        Math.ceil(
          (hoy.getTime() - new Date(programa.fecha_inicio).getTime()) /
            (1000 * 60 * 60 * 24 * 30)
        ) + 1
      )
    : 1;

  // Tema del mes actual
  const temaActual = (programaTemas ?? []).find((pt) => {
    const desbloqueado = pt.fecha_desbloqueo ? new Date(pt.fecha_desbloqueo) <= hoy : true;
    const nextPt = (programaTemas ?? []).find((p2) => p2.mes === pt.mes + 1);
    const nextDesbloqueado = nextPt?.fecha_desbloqueo ? new Date(nextPt.fecha_desbloqueo) <= hoy : false;
    return desbloqueado && !nextDesbloqueado;
  }) ?? (programaTemas ?? [])[0];

  // Stats globales
  const completados = (progresos ?? []).filter((p) => p.completado).length;
  const totalMeses = programaTemas?.length ?? 0;
  const ultimosPuntajes = (progresos ?? [])
    .filter((p) => p.mejor_puntaje !== null)
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 3);

  // Sesiones recientes
  const { data: sesionesRecientes } = await supabase
    .from("sesiones")
    .select("id, puntaje_global, created_at, estado, temas(nombre, icono)")
    .eq("usuario_id", user!.id)
    .eq("estado", "completada")
    .order("created_at", { ascending: false })
    .limit(3);

  const temaData = temaActual?.temas as { id: string; nombre: string; icono: string | null; descripcion: string | null } | null;
  const progresActual = temaActual ? progresoMap.get(temaActual.id) : null;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>Dashboard</h1>
        {programa && (
          <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>{programa.nombre}</p>
        )}
      </div>

      {!programa ? (
        <div
          className="rounded-2xl p-10 text-center"
          style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
        >
          <p className="text-4xl mb-3">📋</p>
          <p className="font-medium mb-1" style={{ color: "#e8e9ed" }}>Sin programa activo</p>
          <p className="text-sm" style={{ color: "#8b8fa3" }}>
            Contacta a tu administrador para que te inscriba en un programa.
          </p>
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            {[
              {
                label: "Meses completados",
                value: `${completados} / ${totalMeses}`,
                color: "#22c55e",
                icon: "✅",
              },
              {
                label: "Mes actual",
                value: temaActual ? `Mes ${temaActual.mes}` : "—",
                color: "#4d94ff",
                icon: "📅",
              },
              {
                label: "Último puntaje",
                value: ultimosPuntajes[0]?.mejor_puntaje != null
                  ? Number(ultimosPuntajes[0].mejor_puntaje).toFixed(1)
                  : "—",
                color: "#f59e0b",
                icon: "⭐",
              },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl p-5"
                style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
              >
                <p className="text-2xl mb-1">{s.icon}</p>
                <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
                <p className="text-xs mt-1" style={{ color: "#8b8fa3" }}>{s.label}</p>
              </div>
            ))}
          </div>

          {/* Tema del mes */}
          {temaActual && temaData && (
            <div
              className="rounded-2xl overflow-hidden"
              style={{ background: "#1a1f2e", border: "1px solid rgba(30,109,235,0.2)" }}
            >
              {/* Header */}
              <div className="p-5 flex items-start gap-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0"
                  style={{ background: "rgba(30,109,235,0.2)" }}
                >
                  {temaData.icono ?? "💬"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                    <span
                      className="text-xs px-2 py-0.5 rounded-full font-medium"
                      style={{ background: "rgba(30,109,235,0.2)", color: "#4d94ff" }}
                    >
                      Mes {temaActual.mes} · Tema actual
                    </span>
                    {progresActual?.completado && (
                      <span
                        className="text-xs px-2 py-0.5 rounded-full"
                        style={{ background: "rgba(34,197,94,0.15)", color: "#22c55e" }}
                      >
                        ✅ Completado
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-bold" style={{ color: "#e8e9ed" }}>{temaData.nombre}</h2>
                  {temaData.descripcion && (
                    <p className="text-sm mt-0.5 truncate" style={{ color: "#8b8fa3" }}>{temaData.descripcion}</p>
                  )}
                </div>
              </div>

              {/* Dos partes */}
              <div className="grid grid-cols-2 divide-x" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
                {/* Parte 1: Contenido */}
                <div className="p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                      style={{ background: "#1e6deb", color: "#fff" }}
                    >
                      1
                    </div>
                    <p className="text-sm font-semibold" style={{ color: "#4d94ff" }}>Contenido</p>
                  </div>
                  <p className="text-xs" style={{ color: "#8b8fa3" }}>
                    Material de aprendizaje, lecturas y recursos para prepararte.
                  </p>
                  <div className="flex items-center gap-2">
                    {progresActual?.contenido_visto ? (
                      <span className="text-xs flex items-center gap-1" style={{ color: "#22c55e" }}>
                        <span>✓</span> Leído
                      </span>
                    ) : (
                      <span className="text-xs" style={{ color: "#6b6f82" }}>Pendiente de leer</span>
                    )}
                  </div>
                  <Link
                    href={`/app/lider/tema/${temaData.id}`}
                    className="block w-full py-2 rounded-xl text-sm font-medium text-center transition-all"
                    style={{ background: "rgba(30,109,235,0.15)", color: "#4d94ff", border: "1px solid rgba(30,109,235,0.25)" }}
                  >
                    {progresActual?.contenido_visto ? "Revisar contenido" : "Ver contenido →"}
                  </Link>
                </div>

                {/* Parte 2: Ejercicio */}
                <div className="p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                      style={{
                        background: progresActual?.contenido_visto ? "#7c3aed" : "rgba(107,111,130,0.3)",
                        color: "#fff",
                      }}
                    >
                      2
                    </div>
                    <p
                      className="text-sm font-semibold"
                      style={{ color: progresActual?.contenido_visto ? "#a78bfa" : "#6b6f82" }}
                    >
                      Ejercicio
                    </p>
                  </div>
                  <p className="text-xs" style={{ color: "#8b8fa3" }}>
                    Practica con un liderado virtual y recibe feedback inmediato.
                  </p>
                  <div className="flex items-center gap-2">
                    {progresActual?.completado ? (
                      <span className="text-xs" style={{ color: "#22c55e" }}>
                        ✓ {Number(progresActual.mejor_puntaje ?? 0).toFixed(1)}/10 · {progresActual.intentos} intento{progresActual.intentos !== 1 ? "s" : ""}
                      </span>
                    ) : progresActual?.intentos ? (
                      <span className="text-xs" style={{ color: "#f59e0b" }}>
                        {progresActual.intentos} intento{progresActual.intentos !== 1 ? "s" : ""} realizados
                      </span>
                    ) : (
                      <span className="text-xs" style={{ color: "#6b6f82" }}>Sin intentos aún</span>
                    )}
                  </div>
                  <Link
                    href={`/app/lider/desafio/${temaData.id}`}
                    className="block w-full py-2 rounded-xl text-sm font-medium text-center transition-all"
                    style={{
                      background: progresActual?.contenido_visto ? "#7c3aed" : "rgba(107,111,130,0.1)",
                      color: progresActual?.contenido_visto ? "#fff" : "#6b6f82",
                    }}
                  >
                    {progresActual?.completado ? "Practicar de nuevo" : "Iniciar ejercicio →"}
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Progreso del programa */}
          <div
            className="rounded-2xl p-6"
            style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold" style={{ color: "#e8e9ed" }}>Progreso del programa</h2>
              <Link href="/app/lider/programa" className="text-sm" style={{ color: "#4d94ff" }}>
                Ver todo →
              </Link>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {(programaTemas ?? []).slice(0, 12).map((pt) => {
                const progreso = progresoMap.get(pt.id);
                const desbloqueado = pt.fecha_desbloqueo
                  ? new Date(pt.fecha_desbloqueo) <= hoy
                  : true;
                const esCurrent = temaActual?.id === pt.id;

                let color = "rgba(255,255,255,0.06)";
                if (progreso?.completado) color = "rgba(34,197,94,0.3)";
                else if (esCurrent) color = "rgba(30,109,235,0.3)";
                else if (!desbloqueado) color = "rgba(255,255,255,0.03)";

                return (
                  <div
                    key={pt.id}
                    className="rounded-lg aspect-square flex items-center justify-center text-xs font-medium relative"
                    style={{ background: color }}
                    title={`Mes ${pt.mes}`}
                  >
                    <span style={{ color: progreso?.completado ? "#22c55e" : esCurrent ? "#4d94ff" : "#6b6f82" }}>
                      {progreso?.completado ? "✓" : pt.mes}
                    </span>
                    {esCurrent && !progreso?.completado && (
                      <div
                        className="absolute -top-1 -right-1 w-2 h-2 rounded-full"
                        style={{ background: "#4d94ff" }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sesiones recientes */}
          {sesionesRecientes && sesionesRecientes.length > 0 && (
            <div
              className="rounded-2xl p-6"
              style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold" style={{ color: "#e8e9ed" }}>Sesiones recientes</h2>
                <Link href="/app/lider/historial" className="text-sm" style={{ color: "#4d94ff" }}>
                  Ver historial →
                </Link>
              </div>
              <div className="space-y-2">
                {sesionesRecientes.map((s) => {
                  const t = s.temas as unknown as { nombre: string; icono: string | null } | null;
                  return (
                    <Link
                      key={s.id}
                      href={`/app/lider/informe/${s.id}`}
                      className="flex items-center gap-3 p-3 rounded-xl transition-all"
                      style={{ background: "rgba(255,255,255,0.03)" }}
                    >
                      <span className="text-xl">{t?.icono ?? "💬"}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate" style={{ color: "#e8e9ed" }}>{t?.nombre}</p>
                        <p className="text-xs" style={{ color: "#6b6f82" }}>
                          {new Date(s.created_at).toLocaleDateString("es-CL", { day: "numeric", month: "short" })}
                        </p>
                      </div>
                      {s.puntaje_global !== null && (
                        <span className="font-bold" style={{ color: "#4d94ff" }}>
                          {Number(s.puntaje_global).toFixed(1)}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
