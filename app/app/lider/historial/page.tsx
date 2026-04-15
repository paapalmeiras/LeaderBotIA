import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Informe } from "@/types";

export default async function LiderHistorial() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: sesiones } = await supabase
    .from("sesiones")
    .select("*, temas(nombre, icono)")
    .eq("usuario_id", user!.id)
    .order("created_at", { ascending: false });

  const completadas = (sesiones ?? []).filter((s) => s.estado === "completada");
  const puntajes = completadas.map((s) => Number(s.puntaje_global ?? 0));
  const promedio = puntajes.length > 0
    ? (puntajes.reduce((a, b) => a + b, 0) / puntajes.length).toFixed(1)
    : null;
  const mejor = puntajes.length > 0 ? Math.max(...puntajes).toFixed(1) : null;

  const estadoConfig: Record<string, { label: string; bg: string; text: string }> = {
    completada: { label: "Completada", bg: "rgba(34,197,94,0.12)", text: "#22c55e" },
    en_curso:   { label: "En curso",   bg: "rgba(245,158,11,0.12)", text: "#f59e0b" },
    abandonada: { label: "Abandonada", bg: "rgba(107,111,130,0.12)", text: "#6b6f82" },
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>Historial</h1>
        <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>
          {sesiones?.length ?? 0} sesión{(sesiones?.length ?? 0) !== 1 ? "es" : ""} totales
        </p>
      </div>

      {/* Stats */}
      {completadas.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Completadas", value: completadas.length, color: "#22c55e", icon: "✅" },
            { label: "Puntaje promedio", value: promedio ?? "—", color: "#f59e0b", icon: "⭐" },
            { label: "Mejor puntaje", value: mejor ?? "—", color: "#4d94ff", icon: "🏆" },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-xl p-4"
              style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
            >
              <p className="text-xl mb-1">{s.icon}</p>
              <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
              <p className="text-xs mt-0.5" style={{ color: "#8b8fa3" }}>{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Lista */}
      {(!sesiones || sesiones.length === 0) ? (
        <div
          className="rounded-2xl p-12 text-center"
          style={{ background: "#1a1f2e", border: "1px dashed rgba(255,255,255,0.08)" }}
        >
          <p className="text-4xl mb-3">📋</p>
          <p className="font-medium mb-1" style={{ color: "#e8e9ed" }}>Sin sesiones aún</p>
          <p className="text-sm" style={{ color: "#8b8fa3" }}>
            Completa tu primer desafío para ver tu historial.
          </p>
          <Link
            href="/app/lider/programa"
            className="inline-flex mt-4 px-5 py-2.5 rounded-xl text-sm font-medium"
            style={{ background: "#1e6deb", color: "#ffffff" }}
          >
            Ir a mi programa
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {sesiones.map((s) => {
            const tema = s.temas as { nombre: string; icono: string | null } | null;
            const informe = s.informe as Informe | null;
            const config = estadoConfig[s.estado as string] ?? estadoConfig.abandonada;
            const puntaje = s.puntaje_global !== null ? Number(s.puntaje_global) : null;
            const puntajeColor = puntaje !== null
              ? puntaje >= 7 ? "#22c55e" : puntaje >= 5 ? "#f59e0b" : "#ef4444"
              : "#6b6f82";

            const fecha = new Date(s.created_at).toLocaleDateString("es-CL", {
              weekday: "short", day: "numeric", month: "short", year: "numeric",
            });
            const hora = new Date(s.created_at).toLocaleTimeString("es-CL", {
              hour: "2-digit", minute: "2-digit",
            });

            return (
              <div
                key={s.id}
                className="rounded-2xl overflow-hidden"
                style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
              >
                {/* Header de la tarjeta */}
                <div className="flex items-center gap-4 p-5">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0"
                    style={{ background: "rgba(30,109,235,0.12)" }}
                  >
                    {tema?.icono ?? "💬"}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate" style={{ color: "#e8e9ed" }}>
                      {tema?.nombre ?? "Desafío"}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: "#6b6f82" }}>
                      {fecha} · {hora}
                      {s.duracion_segundos && (
                        <span> · {Math.ceil(s.duracion_segundos / 60)} min</span>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{ background: config.bg, color: config.text }}
                    >
                      {config.label}
                    </span>
                    {puntaje !== null && (
                      <p className="text-xl font-bold" style={{ color: puntajeColor }}>
                        {puntaje.toFixed(1)}
                      </p>
                    )}
                    {s.estado === "completada" && (
                      <Link
                        href={`/app/lider/informe/${s.id}`}
                        className="text-xs px-3 py-1.5 rounded-lg font-medium"
                        style={{ background: "rgba(77,148,255,0.12)", color: "#4d94ff" }}
                      >
                        Ver informe
                      </Link>
                    )}
                  </div>
                </div>

                {/* Barras de criterios (si hay informe) */}
                {informe?.criterios && (
                  <div
                    className="px-5 pb-4 pt-0"
                    style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}
                  >
                    <div className="pt-3 grid grid-cols-1 gap-2">
                      {informe.criterios.map((c, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <span className="text-xs w-32 truncate shrink-0" style={{ color: "#6b6f82" }}>
                            {c.nombre}
                          </span>
                          <div
                            className="flex-1 h-1.5 rounded-full overflow-hidden"
                            style={{ background: "rgba(255,255,255,0.05)" }}
                          >
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${c.puntaje * 10}%`,
                                background:
                                  c.puntaje >= 7 ? "#22c55e" : c.puntaje >= 5 ? "#f59e0b" : "#ef4444",
                              }}
                            />
                          </div>
                          <span className="text-xs w-4 text-right shrink-0" style={{ color: "#8b8fa3" }}>
                            {c.puntaje}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
