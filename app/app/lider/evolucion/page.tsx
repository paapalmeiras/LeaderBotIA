import { createClient } from "@/lib/supabase/server";
import { RadarChart } from "@/components/charts/RadarChart";
import { LineChart } from "@/components/charts/LineChart";
import { Informe } from "@/types";

export default async function LiderEvolucion() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: sesiones } = await supabase
    .from("sesiones")
    .select("id, puntaje_global, feedback_criterios, informe, created_at, temas(nombre, icono)")
    .eq("usuario_id", user!.id)
    .eq("estado", "completada")
    .order("created_at");

  // Datos para gráfico de línea (puntaje global mes a mes)
  const lineData = (sesiones ?? []).map((s, i) => ({
    label: `#${i + 1} ${(s.temas as unknown as { nombre: string } | null)?.nombre?.split(" ")[0] ?? ""}`,
    puntaje: Number(s.puntaje_global ?? 0),
  }));

  // Radar: comparar primera vs última sesión (si hay 2+)
  const primera = sesiones?.[0];
  const ultima = sesiones && sesiones.length > 1 ? sesiones[sesiones.length - 1] : null;

  // Extraer criterios del informe más reciente para el radar
  const informeReciente = sesiones && sesiones.length > 0
    ? (sesiones[sesiones.length - 1].informe as Informe | null)
    : null;

  const radarData = informeReciente?.criterios.map((c) => {
    const punto: { criterio: string; [key: string]: number | string } = { criterio: c.nombre };

    if (primera?.informe) {
      const inf = primera.informe as Informe;
      const match = inf.criterios.find((x) => x.nombre === c.nombre);
      if (match) punto["primera"] = match.puntaje;
    }

    if (ultima?.informe) {
      const inf = ultima.informe as Informe;
      const match = inf.criterios.find((x) => x.nombre === c.nombre);
      if (match) punto["ultima"] = match.puntaje;
    } else if (primera?.informe) {
      const inf = primera.informe as Informe;
      const match = inf.criterios.find((x) => x.nombre === c.nombre);
      if (match) punto["ultima"] = match.puntaje;
    }

    return punto;
  }) ?? [];

  const radarSeries =
    sesiones && sesiones.length > 1
      ? [
          { key: "primera", label: "Primera sesión", color: "#6b6f82" },
          { key: "ultima", label: "Última sesión", color: "#4d94ff" },
        ]
      : [{ key: "ultima", label: "Mi desempeño", color: "#4d94ff" }];

  // Stats globales
  const puntajes = (sesiones ?? []).map((s) => Number(s.puntaje_global ?? 0));
  const promedio = puntajes.length > 0
    ? (puntajes.reduce((a, b) => a + b, 0) / puntajes.length).toFixed(1)
    : null;
  const mejor = puntajes.length > 0 ? Math.max(...puntajes).toFixed(1) : null;
  const tendencia =
    puntajes.length >= 2
      ? puntajes[puntajes.length - 1] - puntajes[puntajes.length - 2]
      : null;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>Mi evolución</h1>
        <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>
          Análisis de tu desempeño a lo largo del tiempo
        </p>
      </div>

      {(!sesiones || sesiones.length === 0) ? (
        <div
          className="rounded-2xl p-12 text-center"
          style={{ background: "#1a1f2e", border: "1px dashed rgba(255,255,255,0.08)" }}
        >
          <p className="text-4xl mb-3">📈</p>
          <p className="font-medium mb-1" style={{ color: "#e8e9ed" }}>Sin datos todavía</p>
          <p className="text-sm" style={{ color: "#8b8fa3" }}>
            Completa tu primer desafío para ver tu evolución.
          </p>
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Sesiones completadas", value: sesiones?.length ?? 0, color: "#4d94ff", icon: "🎯" },
              { label: "Puntaje promedio", value: promedio ?? "—", color: "#f59e0b", icon: "⭐" },
              {
                label: "Tendencia",
                value: tendencia !== null
                  ? `${tendencia >= 0 ? "+" : ""}${tendencia.toFixed(1)}`
                  : "—",
                color: tendencia !== null ? (tendencia >= 0 ? "#22c55e" : "#ef4444") : "#6b6f82",
                icon: tendencia !== null ? (tendencia >= 0 ? "📈" : "📉") : "➖",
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

          {/* Gráfico de línea */}
          {lineData.length > 1 && (
            <div
              className="rounded-2xl p-6"
              style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold" style={{ color: "#e8e9ed" }}>Puntaje por sesión</h2>
                <div className="flex items-center gap-1.5 text-xs" style={{ color: "#6b6f82" }}>
                  <div className="w-8 h-px" style={{ background: "rgba(34,197,94,0.4)" }} />
                  <span>7.0 objetivo</span>
                </div>
              </div>
              <LineChart data={lineData} height={200} />
            </div>
          )}

          {/* Radar */}
          {radarData.length > 0 && (
            <div
              className="rounded-2xl p-6"
              style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
            >
              <h2 className="font-semibold mb-1" style={{ color: "#e8e9ed" }}>
                Perfil de competencias
              </h2>
              <p className="text-xs mb-4" style={{ color: "#6b6f82" }}>
                {sesiones!.length > 1
                  ? "Comparación entre tu primera y última sesión"
                  : "Tu desempeño en la sesión completada"}
              </p>
              <RadarChart data={radarData} series={radarSeries} height={300} />
            </div>
          )}

          {/* Historial de sesiones */}
          <div
            className="rounded-2xl p-6"
            style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
          >
            <h2 className="font-semibold mb-4" style={{ color: "#e8e9ed" }}>Detalle por sesión</h2>
            <div className="space-y-3">
              {[...(sesiones ?? [])].reverse().map((s, i) => {
                const tema = s.temas as unknown as { nombre: string; icono: string | null } | null;
                const informe = s.informe as Informe | null;
                const puntaje = Number(s.puntaje_global ?? 0);
                const puntajeColor = puntaje >= 7 ? "#22c55e" : puntaje >= 5 ? "#f59e0b" : "#ef4444";

                return (
                  <div
                    key={s.id}
                    className="rounded-xl p-4"
                    style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-xl shrink-0">{tema?.icono ?? "💬"}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-medium text-sm" style={{ color: "#e8e9ed" }}>
                            {tema?.nombre}
                          </p>
                          <p className="font-bold text-lg shrink-0" style={{ color: puntajeColor }}>
                            {puntaje.toFixed(1)}
                          </p>
                        </div>
                        <p className="text-xs mt-0.5" style={{ color: "#6b6f82" }}>
                          {new Date(s.created_at).toLocaleDateString("es-CL", {
                            day: "numeric", month: "long", year: "numeric",
                          })}
                        </p>

                        {/* Barras por criterio */}
                        {informe?.criterios && (
                          <div className="mt-3 space-y-1.5">
                            {informe.criterios.map((c, j) => (
                              <div key={j} className="flex items-center gap-2">
                                <span className="text-xs w-28 truncate shrink-0" style={{ color: "#6b6f82" }}>
                                  {c.nombre}
                                </span>
                                <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
                                  <div
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${c.puntaje * 10}%`,
                                      background: c.puntaje >= 7 ? "#22c55e" : c.puntaje >= 5 ? "#f59e0b" : "#ef4444",
                                    }}
                                  />
                                </div>
                                <span className="text-xs w-6 text-right shrink-0" style={{ color: "#8b8fa3" }}>
                                  {c.puntaje}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
