"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Tema } from "@/types";

interface Props {
  tema: Tema;
  programaTemaId: string | null;
  mejorPuntaje: number | null;
  intentosPrevios: number;
  limiteMinutos: number;
}

export function BriefingScreen({
  tema,
  programaTemaId,
  mejorPuntaje,
  intentosPrevios,
  limiteMinutos,
}: Props) {
  const [iniciando, setIniciando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleIniciar = async () => {
    setIniciando(true);
    setError(null);

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/auth/login"); return; }

    // Crear sesión en la BD
    const { data: sesion, error: sesionError } = await supabase
      .from("sesiones")
      .insert({
        usuario_id: user.id,
        tema_id: tema.id,
        programa_tema_id: programaTemaId,
        estado: "en_curso",
        transcripcion: [],
      })
      .select("id")
      .single();

    if (sesionError || !sesion) {
      setError("No se pudo iniciar la sesión. Intenta de nuevo.");
      setIniciando(false);
      return;
    }

    // Incrementar contador de sesiones del día vía RPC
    await supabase.rpc("increment_sesiones_hoy", { user_id: user.id });

    router.push(`/app/lider/desafio/${tema.id}/chat?sesion=${sesion.id}`);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shrink-0"
          style={{ background: "rgba(30,109,235,0.15)" }}
        >
          {tema.icono ?? "💬"}
        </div>
        <div>
          <p className="text-xs font-medium mb-0.5" style={{ color: "#6b6f82" }}>
            Desafío de roleplay
          </p>
          <h1 className="text-xl font-bold" style={{ color: "#e8e9ed" }}>{tema.nombre}</h1>
        </div>
      </div>

      {/* Briefing */}
      {tema.contexto_lider && (
        <div
          className="rounded-2xl p-6"
          style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
        >
          <h2 className="font-semibold mb-3" style={{ color: "#e8e9ed" }}>Tu misión</h2>
          <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: "#8b8fa3" }}>
            {tema.contexto_lider}
          </p>
        </div>
      )}

      {/* Criterios */}
      <div
        className="rounded-2xl p-6"
        style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        <h2 className="font-semibold mb-4" style={{ color: "#e8e9ed" }}>
          Serás evaluado en
        </h2>
        <div className="space-y-3">
          {tema.criterios.map((c, i) => (
            <div key={i} className="flex items-start gap-3">
              <span
                className="text-xs font-bold px-2 py-1 rounded-lg shrink-0 mt-0.5"
                style={{ background: "rgba(30,109,235,0.12)", color: "#4d94ff" }}
              >
                {c.peso}%
              </span>
              <div>
                <p className="text-sm font-medium" style={{ color: "#e8e9ed" }}>{c.nombre}</p>
                <p className="text-xs mt-0.5" style={{ color: "#6b6f82" }}>{c.descripcion}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Reglas */}
      <div
        className="rounded-2xl p-5"
        style={{ background: "rgba(245,158,11,0.06)", border: "1px solid rgba(245,158,11,0.15)" }}
      >
        <h2 className="font-semibold mb-3 text-sm" style={{ color: "#f59e0b" }}>
          ⚠️ Antes de comenzar
        </h2>
        <ul className="space-y-1.5 text-sm" style={{ color: "#8b8fa3" }}>
          <li>• Tiempo máximo: <strong style={{ color: "#e8e9ed" }}>{limiteMinutos} minutos</strong></li>
          <li>• La conversación quedará grabada para la evaluación</li>
          <li>• Cuando termines, haz clic en "Finalizar desafío" para recibir tu informe</li>
          <li>• Habla con el liderado como lo harías en una reunión real</li>
        </ul>
      </div>

      {/* Historial previo */}
      {intentosPrevios > 0 && (
        <div
          className="rounded-2xl p-4 flex items-center gap-4"
          style={{ background: "rgba(77,148,255,0.06)", border: "1px solid rgba(77,148,255,0.15)" }}
        >
          <div className="text-center shrink-0">
            <p className="text-2xl font-bold" style={{ color: "#4d94ff" }}>
              {mejorPuntaje?.toFixed(1) ?? "—"}
            </p>
            <p className="text-xs" style={{ color: "#6b6f82" }}>mejor puntaje</p>
          </div>
          <div className="w-px h-10" style={{ background: "rgba(255,255,255,0.08)" }} />
          <p className="text-sm" style={{ color: "#8b8fa3" }}>
            Ya completaste este desafío{" "}
            <strong style={{ color: "#e8e9ed" }}>
              {intentosPrevios} {intentosPrevios === 1 ? "vez" : "veces"}
            </strong>
            . ¡A ver si superas tu récord!
          </p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div
          className="rounded-xl px-4 py-3 text-sm"
          style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.2)" }}
        >
          {error}
        </div>
      )}

      {/* CTA */}
      <div className="flex items-center gap-3">
        <a
          href={`/app/lider/tema/${tema.id}`}
          className="px-5 py-3 rounded-xl text-sm font-medium"
          style={{ background: "rgba(255,255,255,0.06)", color: "#8b8fa3" }}
        >
          ← Volver al tema
        </a>
        <button
          onClick={handleIniciar}
          disabled={iniciando}
          className="flex-1 py-3 rounded-xl font-semibold text-sm transition-all"
          style={{
            background: iniciando ? "rgba(30,109,235,0.5)" : "#1e6deb",
            color: "#ffffff",
            cursor: iniciando ? "not-allowed" : "pointer",
          }}
        >
          {iniciando ? "Iniciando sesión..." : "Comenzar desafío →"}
        </button>
      </div>
    </div>
  );
}
