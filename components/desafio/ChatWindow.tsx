"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// ─── Types ─────────────────────────────────────────────────────────────────────

interface Mensaje {
  rol: "lider" | "liderado";
  contenido: string;
  timestamp: string;
}

interface Props {
  sesionId: string;
  temaId: string;
  temaNombre: string;
  temaIcono: string | null;
  limiteMinutos: number;
  /** Mensajes previos si la sesión ya tenía transcripción */
  mensajesIniciales: Mensaje[];
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function fmtTime(secs: number) {
  const m = Math.floor(secs / 60).toString().padStart(2, "0");
  const s = (secs % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

// ─── Burbuja de mensaje ────────────────────────────────────────────────────────

function Burbuja({ mensaje, streaming }: { mensaje: Mensaje; streaming?: boolean }) {
  const esLider = mensaje.rol === "lider";
  return (
    <div
      style={{
        display: "flex",
        justifyContent: esLider ? "flex-end" : "flex-start",
        marginBottom: 12,
      }}
    >
      {/* Avatar liderado */}
      {!esLider && (
        <div
          style={{
            width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
            background: "rgba(167,139,250,0.2)", color: "#a78bfa",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 14, fontWeight: 700, marginRight: 10, marginTop: 2,
          }}
        >
          🤖
        </div>
      )}

      <div
        style={{
          maxWidth: "72%",
          padding: "12px 16px",
          borderRadius: esLider ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
          background: esLider
            ? "linear-gradient(135deg, #1e6deb, #2d7ff0)"
            : "rgba(255,255,255,0.07)",
          border: esLider ? "none" : "1px solid rgba(255,255,255,0.08)",
          position: "relative",
        }}
      >
        <p
          style={{
            fontSize: 14,
            lineHeight: 1.6,
            color: esLider ? "#ffffff" : "#e8e9ed",
            margin: 0,
            whiteSpace: "pre-wrap",
          }}
        >
          {mensaje.contenido}
          {streaming && (
            <span
              style={{
                display: "inline-block",
                width: 8, height: 14,
                background: "#a78bfa",
                borderRadius: 2,
                marginLeft: 3,
                animation: "blink 1s step-end infinite",
              }}
            />
          )}
        </p>
      </div>

      {/* Avatar líder */}
      {esLider && (
        <div
          style={{
            width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
            background: "rgba(30,109,235,0.25)", color: "#4d94ff",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 14, fontWeight: 700, marginLeft: 10, marginTop: 2,
          }}
        >
          Tú
        </div>
      )}
    </div>
  );
}

// ─── Typing indicator ─────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div style={{ display: "flex", justifyContent: "flex-start", marginBottom: 12 }}>
      <div
        style={{
          width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
          background: "rgba(167,139,250,0.2)", color: "#a78bfa",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 14, marginRight: 10, marginTop: 2,
        }}
      >
        🤖
      </div>
      <div
        style={{
          padding: "14px 18px",
          borderRadius: "18px 18px 18px 4px",
          background: "rgba(255,255,255,0.07)",
          border: "1px solid rgba(255,255,255,0.08)",
          display: "flex", gap: 5, alignItems: "center",
        }}
      >
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              width: 7, height: 7, borderRadius: "50%",
              background: "#a78bfa",
              animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export function ChatWindow({
  sesionId,
  temaId,
  temaNombre,
  temaIcono,
  limiteMinutos,
  mensajesIniciales,
}: Props) {
  const router = useRouter();
  const [mensajes, setMensajes] = useState<Mensaje[]>(mensajesIniciales);
  const [input, setInput] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [finalizando, setFinalizando] = useState(false);
  const [confirmFinalizar, setConfirmFinalizar] = useState(false);

  // Timer
  const [elapsed, setElapsed] = useState(0);
  const limiteSecs = limiteMinutos * 60;
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll al fondo
  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => { scrollToBottom(); }, [mensajes, streamingText, scrollToBottom]);

  // Timer
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setElapsed((e) => {
        if (e + 1 >= limiteSecs) {
          clearInterval(timerRef.current!);
          return limiteSecs;
        }
        return e + 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current!);
  }, [limiteSecs]);

  // Auto-height textarea
  function handleInputChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
  }

  // Enviar mensaje
  const enviar = useCallback(async () => {
    const texto = input.trim();
    if (!texto || enviando || finalizando) return;

    setInput("");
    setError(null);
    setEnviando(true);
    setStreamingText("");

    if (inputRef.current) inputRef.current.style.height = "auto";

    // Agregar mensaje del líder localmente
    const now = new Date().toISOString();
    const mensajeLider: Mensaje = { rol: "lider", contenido: texto, timestamp: now };
    const mensajesConLider = [...mensajes, mensajeLider];
    setMensajes(mensajesConLider);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sesionId,
          temaId,
          mensajes,           // historial sin el nuevo (el server lo agrega)
          nuevoMensaje: texto,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `Error ${res.status}`);
      }

      // Leer stream SSE
      const reader = res.body!.getReader();
      const dec = new TextDecoder();
      let acumulado = "";
      let respuestaFinal = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        acumulado += dec.decode(value, { stream: true });
        const lines = acumulado.split("\n\n");
        acumulado = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = JSON.parse(line.slice(6)) as {
            delta?: string;
            done?: boolean;
            respuesta?: string;
            transcripcion?: Mensaje[];
            error?: string;
          };

          if (payload.error) throw new Error(payload.error);

          if (payload.delta) {
            respuestaFinal += payload.delta;
            setStreamingText(respuestaFinal);
            scrollToBottom();
          }

          if (payload.done && payload.transcripcion) {
            setStreamingText("");
            setMensajes(payload.transcripcion);
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al enviar el mensaje");
      // Revertir mensaje del líder si falló
      setMensajes(mensajes);
    } finally {
      setEnviando(false);
      setStreamingText("");
      inputRef.current?.focus();
    }
  }, [input, enviando, finalizando, mensajes, sesionId, temaId, scrollToBottom]);

  // Enter para enviar (Shift+Enter = nueva línea)
  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      enviar();
    }
  }

  // Finalizar sesión
  async function finalizar() {
    if (finalizando) return;
    setFinalizando(true);
    setConfirmFinalizar(false);

    const supabase = createClient();
    const now = new Date().toISOString();

    const { error: err } = await supabase
      .from("sesiones")
      .update({
        estado: "completada",
        transcripcion: mensajes,
        duracion_segundos: elapsed,
        completed_at: now,
      })
      .eq("id", sesionId);

    if (err) {
      setError("Error al finalizar la sesión. Intenta de nuevo.");
      setFinalizando(false);
      return;
    }

    router.push(`/app/lider/informe/${sesionId}`);
  }

  const tiempoRestante = limiteSecs - elapsed;
  const porcTiempo = (elapsed / limiteSecs) * 100;
  const tiempoCritico = tiempoRestante < 120; // menos de 2 min

  return (
    <>
      {/* CSS animations */}
      <style>{`
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); }
          40% { transform: translateY(-6px); }
        }
      `}</style>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          height: "calc(100vh - 100px)",
          maxWidth: 760,
          margin: "0 auto",
          gap: 0,
        }}
      >
        {/* ── Header ─────────────────────────────────────────────────────────── */}
        <div
          style={{
            display: "flex", alignItems: "center", gap: 14,
            padding: "14px 20px",
            background: "#1a1f2e",
            border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: "16px 16px 0 0",
            flexShrink: 0,
          }}
        >
          {/* Icono + nombre */}
          <div
            style={{
              width: 40, height: 40, borderRadius: 12,
              background: "rgba(167,139,250,0.15)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 20, flexShrink: 0,
            }}
          >
            {temaIcono ?? "💬"}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 14, fontWeight: 600, color: "#e8e9ed", marginBottom: 1 }}>
              {temaNombre}
            </p>
            <p style={{ fontSize: 11, color: "#6b6f82" }}>
              {mensajes.filter((m) => m.rol === "lider").length} mensajes enviados
            </p>
          </div>

          {/* Timer */}
          <div style={{ textAlign: "center", flexShrink: 0 }}>
            <p
              style={{
                fontSize: 18, fontWeight: 700,
                color: tiempoCritico ? "#ef4444" : "#e8e9ed",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {fmtTime(Math.max(0, tiempoRestante))}
            </p>
            <p style={{ fontSize: 10, color: "#6b6f82" }}>restante</p>
          </div>

          {/* Barra de tiempo */}
          <div style={{ width: 80, flexShrink: 0 }}>
            <div
              style={{
                height: 4, borderRadius: 2,
                background: "rgba(255,255,255,0.08)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${porcTiempo}%`,
                  borderRadius: 2,
                  background: tiempoCritico ? "#ef4444" : "#22c55e",
                  transition: "width 1s linear",
                }}
              />
            </div>
          </div>

          {/* Botón finalizar */}
          <button
            onClick={() => setConfirmFinalizar(true)}
            disabled={finalizando}
            style={{
              padding: "8px 16px", borderRadius: 10,
              background: "rgba(239,68,68,0.1)",
              border: "1px solid rgba(239,68,68,0.25)",
              color: "#ef4444", fontSize: 13, fontWeight: 600,
              cursor: finalizando ? "not-allowed" : "pointer",
              flexShrink: 0, whiteSpace: "nowrap",
            }}
          >
            {finalizando ? "Finalizando..." : "Finalizar"}
          </button>
        </div>

        {/* ── Mensajes ────────────────────────────────────────────────────────── */}
        <div
          ref={scrollRef}
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "20px",
            background: "#12151f",
            border: "1px solid rgba(255,255,255,0.06)",
            borderTop: "none",
            borderBottom: "none",
          }}
        >
          {mensajes.length === 0 && (
            <div
              style={{
                textAlign: "center", padding: "48px 24px",
                color: "#6b6f82", fontSize: 14,
              }}
            >
              <p style={{ fontSize: 32, marginBottom: 12 }}>{temaIcono ?? "💬"}</p>
              <p style={{ fontWeight: 600, color: "#e8e9ed", marginBottom: 6 }}>
                Comienza la conversación
              </p>
              <p style={{ fontSize: 13 }}>
                El liderado virtual está esperando. Escribe tu primer mensaje para iniciar el roleplay.
              </p>
            </div>
          )}

          {mensajes.map((m, i) => (
            <Burbuja key={i} mensaje={m} />
          ))}

          {/* Streaming en vivo */}
          {streamingText && (
            <Burbuja
              mensaje={{ rol: "liderado", contenido: streamingText, timestamp: "" }}
              streaming
            />
          )}

          {/* Typing indicator (mientras espera que empiece el stream) */}
          {enviando && !streamingText && <TypingIndicator />}
        </div>

        {/* ── Input ───────────────────────────────────────────────────────────── */}
        <div
          style={{
            padding: "14px 16px",
            background: "#1a1f2e",
            border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: "0 0 16px 16px",
            flexShrink: 0,
          }}
        >
          {error && (
            <div
              style={{
                marginBottom: 10, padding: "8px 14px",
                borderRadius: 8, fontSize: 12,
                background: "rgba(239,68,68,0.1)",
                border: "1px solid rgba(239,68,68,0.2)",
                color: "#ef4444",
              }}
            >
              {error}
            </div>
          )}

          <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Escribe tu mensaje... (Enter para enviar, Shift+Enter para nueva línea)"
              disabled={enviando || finalizando || tiempoRestante <= 0}
              rows={1}
              style={{
                flex: 1, padding: "12px 16px",
                borderRadius: 12, fontSize: 14,
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.1)",
                color: "#e8e9ed", outline: "none",
                resize: "none", lineHeight: 1.5,
                fontFamily: "inherit",
                transition: "border-color 0.15s",
                overflowY: "hidden",
                opacity: enviando || tiempoRestante <= 0 ? 0.5 : 1,
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = "#7c3aed")}
              onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)")}
            />
            <button
              onClick={enviar}
              disabled={!input.trim() || enviando || finalizando || tiempoRestante <= 0}
              style={{
                width: 44, height: 44, borderRadius: 12,
                background: input.trim() && !enviando ? "#7c3aed" : "rgba(124,58,237,0.2)",
                border: "none",
                cursor: input.trim() && !enviando ? "pointer" : "not-allowed",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 18, flexShrink: 0,
                transition: "background 0.15s",
              }}
            >
              {enviando ? (
                <div
                  style={{
                    width: 16, height: 16, borderRadius: "50%",
                    border: "2px solid rgba(255,255,255,0.3)",
                    borderTopColor: "#fff",
                    animation: "spin 0.7s linear infinite",
                  }}
                />
              ) : "↑"}
            </button>
          </div>

          <p style={{ fontSize: 11, color: "#3a3f52", marginTop: 6, textAlign: "center" }}>
            Enter para enviar · Shift+Enter para nueva línea
          </p>
        </div>
      </div>

      {/* ── Modal de confirmación: Finalizar ──────────────────────────────────── */}
      {confirmFinalizar && (
        <div
          style={{
            position: "fixed", inset: 0, zIndex: 60,
            display: "flex", alignItems: "center", justifyContent: "center",
            background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)",
            padding: 24,
          }}
          onClick={() => setConfirmFinalizar(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#1a1f2e",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 20, padding: 32,
              maxWidth: 400, width: "100%",
              textAlign: "center",
            }}
          >
            <p style={{ fontSize: 40, marginBottom: 12 }}>🏁</p>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: "#e8e9ed", marginBottom: 8 }}>
              ¿Finalizar el desafío?
            </h2>
            <p style={{ fontSize: 13, color: "#8b8fa3", marginBottom: 24, lineHeight: 1.6 }}>
              Se guardará la conversación y recibirás tu <strong style={{ color: "#e8e9ed" }}>Coaching Report</strong> con tu evaluación detallada.
            </p>
            <div style={{ display: "flex", gap: 12 }}>
              <button
                onClick={() => setConfirmFinalizar(false)}
                style={{
                  flex: 1, padding: "12px",
                  borderRadius: 12, border: "none",
                  background: "rgba(255,255,255,0.06)",
                  color: "#8b8fa3", fontSize: 14, cursor: "pointer",
                }}
              >
                Seguir practicando
              </button>
              <button
                onClick={finalizar}
                style={{
                  flex: 1, padding: "12px",
                  borderRadius: 12, border: "none",
                  background: "#ef4444",
                  color: "#fff", fontSize: 14,
                  fontWeight: 600, cursor: "pointer",
                }}
              >
                Finalizar y ver informe
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
