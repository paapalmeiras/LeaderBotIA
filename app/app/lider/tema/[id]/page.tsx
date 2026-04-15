import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Tema } from "@/types";
import { MarcarVistoBtn } from "@/components/temas/MarcarVistoBtn";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function TemaPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: tema } = await supabase
    .from("temas")
    .select("*")
    .eq("id", id)
    .single<Tema>();

  if (!tema) notFound();

  const { data: inscripcion } = await supabase
    .from("inscripciones")
    .select("programa_id")
    .eq("usuario_id", user!.id)
    .eq("estado", "activa")
    .single();

  const { data: programaTema } = inscripcion
    ? await supabase
        .from("programa_temas")
        .select("id, mes, fecha_desbloqueo")
        .eq("programa_id", inscripcion.programa_id)
        .eq("tema_id", id)
        .single()
    : { data: null };

  const { data: progreso } = programaTema
    ? await supabase
        .from("progreso_mensual")
        .select("*")
        .eq("usuario_id", user!.id)
        .eq("programa_tema_id", programaTema.id)
        .single()
    : { data: null };

  const desbloqueado = programaTema?.fecha_desbloqueo
    ? new Date(programaTema.fecha_desbloqueo) <= new Date()
    : true;

  if (!desbloqueado) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center space-y-3">
          <p className="text-4xl">🔒</p>
          <p className="font-semibold" style={{ color: "#e8e9ed" }}>Este tema aún no está disponible</p>
          <p className="text-sm" style={{ color: "#8b8fa3" }}>
            Se desbloqueará el{" "}
            {new Date(programaTema!.fecha_desbloqueo!).toLocaleDateString("es-CL", {
              day: "numeric", month: "long", year: "numeric",
            })}
          </p>
          <Link href="/app/lider/programa" style={{ color: "#4d94ff" }} className="text-sm">
            ← Volver al programa
          </Link>
        </div>
      </div>
    );
  }

  const secciones = tema.contenido_teorico?.secciones ?? [];
  const contenidoVisto = progreso?.contenido_visto ?? false;

  return (
    <div className="max-w-3xl space-y-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm" style={{ color: "#6b6f82" }}>
        <Link href="/app/lider/programa" style={{ color: "#6b6f82" }}>Mi programa</Link>
        <span>›</span>
        {programaTema && <span>Mes {programaTema.mes}</span>}
        {programaTema && <span>›</span>}
        <span style={{ color: "#e8e9ed" }}>{tema.nombre}</span>
      </div>

      {/* Header del tema */}
      <div className="flex items-start gap-4">
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shrink-0"
          style={{ background: "rgba(30,109,235,0.15)" }}
        >
          {tema.icono ?? "📚"}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            {programaTema && (
              <span
                className="text-xs px-2 py-0.5 rounded-full"
                style={{ background: "rgba(77,148,255,0.15)", color: "#4d94ff" }}
              >
                Mes {programaTema.mes}
              </span>
            )}
            {progreso?.completado && (
              <span
                className="text-xs px-2 py-0.5 rounded-full"
                style={{ background: "rgba(34,197,94,0.15)", color: "#22c55e" }}
              >
                ✅ Completado
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>{tema.nombre}</h1>
          {tema.descripcion && (
            <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>{tema.descripcion}</p>
          )}
        </div>
      </div>

      {/* Indicador de pasos */}
      <div className="flex items-center gap-0">
        <div
          className="flex-1 flex items-center gap-3 px-4 py-3 rounded-l-xl"
          style={{ background: "rgba(77,148,255,0.1)", border: "1px solid rgba(77,148,255,0.25)", borderRight: "none" }}
        >
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
            style={{ background: "#1e6deb", color: "#fff" }}
          >
            1
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: "#4d94ff" }}>Contenido</p>
            <p className="text-xs" style={{ color: "#6b6f82" }}>
              {contenidoVisto ? "✓ Leído" : "Material de aprendizaje"}
            </p>
          </div>
        </div>
        <div
          className="flex-1 flex items-center gap-3 px-4 py-3 rounded-r-xl"
          style={{
            background: contenidoVisto ? "rgba(167,139,250,0.1)" : "rgba(255,255,255,0.03)",
            border: `1px solid ${contenidoVisto ? "rgba(167,139,250,0.25)" : "rgba(255,255,255,0.06)"}`,
          }}
        >
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
            style={{
              background: contenidoVisto ? "#7c3aed" : "rgba(107,111,130,0.2)",
              color: contenidoVisto ? "#fff" : "#6b6f82",
            }}
          >
            2
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: contenidoVisto ? "#a78bfa" : "#6b6f82" }}>
              Ejercicio de roleplay
            </p>
            <p className="text-xs" style={{ color: "#6b6f82" }}>
              {progreso?.completado
                ? `✓ Completado · ${Number(progreso.mejor_puntaje ?? 0).toFixed(1)}/10`
                : progreso?.intentos
                ? `${progreso.intentos} intento${progreso.intentos !== 1 ? "s" : ""} realizados`
                : "Práctica con liderado virtual"}
            </p>
          </div>
        </div>
      </div>

      {/* ─── PARTE 1: CONTENIDO ─── */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold"
            style={{ background: "#1e6deb", color: "#fff" }}
          >
            1
          </div>
          <h2 className="text-lg font-bold" style={{ color: "#e8e9ed" }}>Contenido</h2>
          <div className="flex-1 h-px" style={{ background: "rgba(77,148,255,0.2)" }} />
          <span className="text-xs" style={{ color: "#4d94ff" }}>Material de aprendizaje</span>
        </div>

        {secciones.length > 0 ? (
          <div className="space-y-6">
            {secciones.map((seccion, i) => (
              <div key={i} className="space-y-3">
                {/* Header del documento */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">📄</span>
                    <h3 className="font-semibold" style={{ color: "#e8e9ed" }}>
                      {seccion.titulo || seccion.nombre_archivo}
                    </h3>
                  </div>
                  <a
                    href={seccion.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs px-3 py-1.5 rounded-lg flex items-center gap-1"
                    style={{ background: "rgba(77,148,255,0.12)", color: "#4d94ff", border: "1px solid rgba(77,148,255,0.2)" }}
                  >
                    Abrir PDF ↗
                  </a>
                </div>

                {/* PDF embebido */}
                <div
                  className="rounded-2xl overflow-hidden"
                  style={{ border: "1px solid rgba(77,148,255,0.15)", height: "600px" }}
                >
                  <iframe
                    src={seccion.url}
                    className="w-full h-full"
                    title={seccion.titulo || seccion.nombre_archivo}
                    style={{ border: "none", background: "#fff" }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            className="rounded-2xl p-8 text-center"
            style={{ background: "#1a1f2e", border: "1px dashed rgba(77,148,255,0.15)" }}
          >
            <p className="text-3xl mb-2">📄</p>
            <p className="text-sm" style={{ color: "#8b8fa3" }}>
              El material de este tema aún no ha sido cargado.
            </p>
          </div>
        )}

        {/* Marcar como visto */}
        {programaTema && (
          <div className="flex items-center gap-3">
            {contenidoVisto ? (
              <span className="text-sm flex items-center gap-2" style={{ color: "#22c55e" }}>
                <span>✓</span> Contenido marcado como leído
              </span>
            ) : (
              <MarcarVistoBtn
                programaTemaId={programaTema.id}
                temaId={tema.id}
                visto={false}
              />
            )}
          </div>
        )}
      </section>

      {/* ─── PARTE 2: EJERCICIO DE ROLEPLAY ─── */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold"
            style={{
              background: contenidoVisto ? "#7c3aed" : "rgba(107,111,130,0.2)",
              color: contenidoVisto ? "#fff" : "#6b6f82",
            }}
          >
            2
          </div>
          <h2 className="text-lg font-bold" style={{ color: contenidoVisto ? "#e8e9ed" : "#6b6f82" }}>
            Ejercicio de roleplay
          </h2>
          <div className="flex-1 h-px" style={{ background: contenidoVisto ? "rgba(167,139,250,0.2)" : "rgba(255,255,255,0.05)" }} />
          <span className="text-xs" style={{ color: contenidoVisto ? "#a78bfa" : "#6b6f82" }}>
            Práctica con liderado virtual
          </span>
        </div>

        {/* Lo que se evalúa */}
        <div
          className="rounded-2xl p-6"
          style={{ background: "#1a1f2e", border: `1px solid ${contenidoVisto ? "rgba(167,139,250,0.15)" : "rgba(255,255,255,0.06)"}` }}
        >
          <h3 className="font-semibold mb-4" style={{ color: "#e8e9ed" }}>¿Qué se evalúa?</h3>
          <div className="space-y-4">
            {tema.criterios.map((c, i) => (
              <div key={i} className="flex gap-4">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 mt-0.5"
                  style={{
                    background: contenidoVisto ? "rgba(124,58,237,0.15)" : "rgba(30,109,235,0.15)",
                    color: contenidoVisto ? "#a78bfa" : "#4d94ff",
                  }}
                >
                  {c.peso}%
                </div>
                <div>
                  <p className="font-medium text-sm" style={{ color: "#e8e9ed" }}>{c.nombre}</p>
                  <p className="text-sm mt-0.5" style={{ color: "#8b8fa3" }}>{c.descripcion}</p>
                  {c.frases_ejemplo.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {c.frases_ejemplo.slice(0, 2).map((frase, j) => (
                        <p
                          key={j}
                          className="text-xs italic px-3 py-1.5 rounded-lg"
                          style={{
                            background: "rgba(255,255,255,0.04)",
                            color: "#6b6f82",
                            borderLeft: `2px solid ${contenidoVisto ? "rgba(124,58,237,0.4)" : "rgba(30,109,235,0.4)"}`,
                          }}
                        >
                          "{frase}"
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Briefing + CTA */}
        <div
          className="rounded-2xl p-6 space-y-4"
          style={{
            background: contenidoVisto ? "rgba(124,58,237,0.07)" : "rgba(255,255,255,0.02)",
            border: `1px solid ${contenidoVisto ? "rgba(124,58,237,0.2)" : "rgba(255,255,255,0.06)"}`,
          }}
        >
          <h3 className="font-semibold" style={{ color: "#e8e9ed" }}>Tu misión</h3>
          <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: "#8b8fa3" }}>
            {tema.contexto_lider || "Practica tus habilidades de liderazgo en una conversación con un liderado virtual."}
          </p>

          {progreso?.mejor_puntaje != null && (
            <div
              className="rounded-xl px-4 py-3 flex items-center gap-3"
              style={{ background: "rgba(0,0,0,0.2)" }}
            >
              <span className="text-2xl font-bold" style={{ color: "#a78bfa" }}>
                {Number(progreso.mejor_puntaje).toFixed(1)}
              </span>
              <div>
                <p className="text-sm font-medium" style={{ color: "#e8e9ed" }}>Tu mejor puntaje</p>
                <p className="text-xs" style={{ color: "#6b6f82" }}>
                  {progreso.intentos} intento{progreso.intentos !== 1 ? "s" : ""} realizados
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 flex-wrap">
            <Link
              href={`/app/lider/desafio/${tema.id}`}
              className="px-6 py-3 rounded-xl font-medium text-sm transition-all"
              style={{
                background: contenidoVisto ? "#7c3aed" : "#1e6deb",
                color: "#ffffff",
              }}
            >
              {progreso?.completado ? "Volver a practicar" : "Iniciar ejercicio"} →
            </Link>
            {!contenidoVisto && (
              <p className="text-xs" style={{ color: "#6b6f82" }}>
                💡 Te recomendamos leer el contenido primero
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
