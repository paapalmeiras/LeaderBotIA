"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { RadarChart } from "@/components/charts/RadarChart";

// ─── Types ─────────────────────────────────────────────────────────────────────

interface FeedbackCriterio {
  nombre: string;
  puntaje: number;
  feedback: string;
}

interface Informe {
  puntaje_global: number;
  resumen: string;
  criterios: FeedbackCriterio[];
  fortalezas: string[];
  areas_mejora: string[];
  recomendaciones: string[];
}

export interface InformeViewProps {
  sesionId: string;
  temaId: string;
  temaNombre: string;
  temaIcono: string | null;
  duracionSegundos: number | null;
  /** Si ya existe el informe pre-calculado lo pasamos directo */
  informePrecargado: Informe | null;
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function toPercent(v: number) { return Math.round(v * 10); }

function scoreColor(pct: number) {
  if (pct >= 75) return "#22c55e";
  if (pct >= 50) return "#f59e0b";
  return "#ef4444";
}

function scoreLabel(pct: number) {
  if (pct >= 80) return "Excelente";
  if (pct >= 70) return "Muy bueno";
  if (pct >= 60) return "Bueno";
  if (pct >= 50) return "Adecuado";
  return "En desarrollo";
}

function fmtDuration(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}m ${sec}s`;
}

// ─── Score circle grande ───────────────────────────────────────────────────────

function ScoreCircleGrande({ pct }: { pct: number }) {
  const r = 56, circ = 2 * Math.PI * r;
  const color = scoreColor(pct);
  const [animated, setAnimated] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setAnimated(pct), 100);
    return () => clearTimeout(t);
  }, [pct]);

  return (
    <div style={{ position: "relative", width: 140, height: 140 }}>
      <svg width={140} height={140}>
        <circle cx={70} cy={70} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={10} />
        <circle
          cx={70} cy={70} r={r} fill="none" stroke={color} strokeWidth={10}
          strokeDasharray={`${circ * animated / 100} ${circ * (1 - animated / 100)}`}
          strokeLinecap="round"
          transform="rotate(-90 70 70)"
          style={{ transition: "stroke-dasharray 1.2s cubic-bezier(0.4,0,0.2,1)" }}
        />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: 30, fontWeight: 800, color, lineHeight: 1 }}>{pct}%</span>
        <span style={{ fontSize: 11, color: "#6b6f82", marginTop: 2 }}>{scoreLabel(pct)}</span>
      </div>
    </div>
  );
}

// ─── Score bar ─────────────────────────────────────────────────────────────────

function ScoreBar({ pct, color }: { pct: number; color: string }) {
  const [animated, setAnimated] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setAnimated(pct), 200);
    return () => clearTimeout(t);
  }, [pct]);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{ flex: 1, height: 8, borderRadius: 4, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${animated}%`, borderRadius: 4, background: color, transition: "width 0.9s cubic-bezier(0.4,0,0.2,1)" }} />
      </div>
      <span style={{ fontSize: 13, fontWeight: 700, color, minWidth: 36, textAlign: "right" }}>{pct}%</span>
    </div>
  );
}

// ─── Loading state ─────────────────────────────────────────────────────────────

function EvaluandoLoader() {
  const [step, setStep] = useState(0);
  const steps = [
    "Analizando la conversación...",
    "Evaluando criterios de liderazgo...",
    "Generando feedback personalizado...",
    "Preparando tu Coaching Report...",
  ];

  useEffect(() => {
    const t = setInterval(() => setStep((s) => (s + 1) % steps.length), 2200);
    return () => clearInterval(t);
  }, [steps.length]);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 400, gap: 24 }}>
      {/* Spinner animado */}
      <div style={{ position: "relative", width: 80, height: 80 }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "3px solid rgba(124,58,237,0.15)" }} />
        <div style={{
          position: "absolute", inset: 0, borderRadius: "50%",
          border: "3px solid transparent",
          borderTopColor: "#7c3aed",
          animation: "spin 1s linear infinite",
        }} />
        <div style={{ position: "absolute", inset: 8, borderRadius: "50%", border: "2px solid transparent", borderTopColor: "#4d94ff", animation: "spin 1.5s linear infinite reverse" }} />
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28 }}>
          🧠
        </div>
      </div>

      <div style={{ textAlign: "center" }}>
        <p style={{ fontSize: 18, fontWeight: 600, color: "#e8e9ed", marginBottom: 8 }}>
          Evaluando tu sesión
        </p>
        <p style={{ fontSize: 13, color: "#8b8fa3", minHeight: 20, transition: "opacity 0.3s" }}>
          {steps[step]}
        </p>
      </div>

      <p style={{ fontSize: 11, color: "#4b5060" }}>Claude Sonnet está analizando tu desempeño</p>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export function InformeView({
  sesionId,
  temaId,
  temaNombre,
  temaIcono,
  duracionSegundos,
  informePrecargado,
}: InformeViewProps) {
  const [informe, setInforme] = useState<Informe | null>(informePrecargado);
  const [evaluando, setEvaluando] = useState(!informePrecargado);
  const [error, setError] = useState<string | null>(null);

  // Si no hay informe precargado, pedir evaluación
  useEffect(() => {
    if (informePrecargado) return;

    async function evaluar() {
      try {
        const res = await fetch("/api/evaluar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sesionId }),
        });

        const data = await res.json() as { informe?: Informe; error?: string };

        if (!res.ok || !data.informe) {
          throw new Error(data.error ?? "Error al generar el informe");
        }

        setInforme(data.informe);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error desconocido");
      } finally {
        setEvaluando(false);
      }
    }

    evaluar();
  }, [sesionId, informePrecargado]);

  // ── Loading ───────────────────────────────────────────────────────────────
  if (evaluando) return <EvaluandoLoader />;

  // ── Error ─────────────────────────────────────────────────────────────────
  if (error || !informe) {
    return (
      <div style={{ maxWidth: 520, margin: "80px auto", textAlign: "center" }}>
        <p style={{ fontSize: 40, marginBottom: 16 }}>⚠️</p>
        <h2 style={{ fontSize: 18, fontWeight: 600, color: "#e8e9ed", marginBottom: 8 }}>
          No se pudo generar el informe
        </h2>
        <p style={{ fontSize: 13, color: "#8b8fa3", marginBottom: 24 }}>
          {error ?? "Ocurrió un error inesperado"}
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
          <button
            onClick={() => { setError(null); setEvaluando(true); setInforme(null); }}
            style={{ padding: "10px 20px", borderRadius: 10, background: "#1e6deb", color: "#fff", border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600 }}
          >
            Reintentar
          </button>
          <Link
            href={`/app/lider/tema/${temaId}`}
            style={{ padding: "10px 20px", borderRadius: 10, background: "rgba(255,255,255,0.06)", color: "#8b8fa3", textDecoration: "none", fontSize: 13 }}
          >
            Volver al tema
          </Link>
        </div>
      </div>
    );
  }

  // ── Informe ───────────────────────────────────────────────────────────────
  const pctGlobal = toPercent(informe.puntaje_global);
  const colorGlobal = scoreColor(pctGlobal);

  const radarData = informe.criterios.map((c) => ({
    criterio: c.nombre.length > 18 ? c.nombre.slice(0, 16) + "…" : c.nombre,
    puntaje: c.puntaje,
  }));

  const card: React.CSSProperties = {
    background: "#1a1f2e",
    border: "1px solid rgba(255,255,255,0.06)",
    borderRadius: 16,
    padding: "24px",
  };

  return (
    <div style={{ maxWidth: 780, display: "flex", flexDirection: "column", gap: 20 }}>

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ width: 48, height: 48, borderRadius: 14, background: "rgba(124,58,237,0.15)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, flexShrink: 0 }}>
          {temaIcono ?? "📊"}
        </div>
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: "#6b6f82", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 2 }}>
            Coaching Report
          </p>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: "#e8e9ed" }}>{temaNombre}</h1>
          {duracionSegundos != null && (
            <p style={{ fontSize: 12, color: "#6b6f82", marginTop: 2 }}>⏱ {fmtDuration(duracionSegundos)}</p>
          )}
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Link
            href={`/app/lider/desafio/${temaId}`}
            style={{ padding: "8px 16px", borderRadius: 10, background: "rgba(124,58,237,0.12)", border: "1px solid rgba(124,58,237,0.25)", color: "#a78bfa", textDecoration: "none", fontSize: 13, fontWeight: 500 }}
          >
            Volver a practicar
          </Link>
          <Link
            href="/app/lider/programa"
            style={{ padding: "8px 16px", borderRadius: 10, background: "rgba(255,255,255,0.06)", color: "#8b8fa3", textDecoration: "none", fontSize: 13 }}
          >
            Mi programa
          </Link>
        </div>
      </div>

      {/* ── Score + Radar ─────────────────────────────────────────────────── */}
      <div style={{ ...card, display: "grid", gridTemplateColumns: "auto 1fr", gap: 32, alignItems: "center" }}>
        {/* Score circle */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <ScoreCircleGrande pct={pctGlobal} />
          <div style={{ textAlign: "center" }}>
            <p style={{ fontSize: 12, color: "#6b6f82" }}>Score global</p>
            <p style={{ fontSize: 13, fontWeight: 600, color: colorGlobal }}>{scoreLabel(pctGlobal)}</p>
          </div>
        </div>

        {/* Radar */}
        {radarData.length >= 3 ? (
          <RadarChart
            data={radarData}
            series={[{ key: "puntaje", label: "Tu puntaje", color: "#7c3aed" }]}
            height={220}
          />
        ) : (
          <p style={{ fontSize: 13, color: "#6b6f82" }}>Sin suficientes criterios para el radar</p>
        )}
      </div>

      {/* ── Resumen ───────────────────────────────────────────────────────── */}
      <div style={card}>
        <p style={{ fontSize: 12, fontWeight: 700, color: "#6b6f82", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 12 }}>
          Análisis general
        </p>
        <p style={{ fontSize: 14, color: "#c4c7d4", lineHeight: 1.75 }}>{informe.resumen}</p>
      </div>

      {/* ── Criterios ────────────────────────────────────────────────────── */}
      <div style={card}>
        <p style={{ fontSize: 12, fontWeight: 700, color: "#6b6f82", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 20 }}>
          Evaluación por criterio
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {informe.criterios.map((c) => {
            const pct = toPercent(c.puntaje);
            const color = scoreColor(pct);
            return (
              <div key={c.nombre}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                  <p style={{ fontSize: 14, fontWeight: 600, color: "#e8e9ed" }}>{c.nombre}</p>
                  <span style={{ fontSize: 13, fontWeight: 700, color }}>{pct}%</span>
                </div>
                <ScoreBar pct={pct} color={color} />
                <p style={{ fontSize: 13, color: "#8b8fa3", marginTop: 10, lineHeight: 1.65 }}>
                  {c.feedback}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Fortalezas / Áreas de mejora ─────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div style={{ background: "rgba(34,197,94,0.06)", border: "1px solid rgba(34,197,94,0.18)", borderRadius: 16, padding: 20 }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: "#22c55e", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 14 }}>
            ✦ Fortalezas
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {informe.fortalezas.map((f, i) => (
              <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <span style={{ color: "#22c55e", fontSize: 16, lineHeight: 1.4, flexShrink: 0 }}>✓</span>
                <p style={{ fontSize: 13, color: "#8b8fa3", lineHeight: 1.55 }}>{f}</p>
              </div>
            ))}
          </div>
        </div>

        <div style={{ background: "rgba(245,158,11,0.06)", border: "1px solid rgba(245,158,11,0.18)", borderRadius: 16, padding: 20 }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: "#f59e0b", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 14 }}>
            ◈ Áreas de mejora
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {informe.areas_mejora.map((a, i) => (
              <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <span style={{ color: "#f59e0b", fontSize: 16, lineHeight: 1.4, flexShrink: 0 }}>→</span>
                <p style={{ fontSize: 13, color: "#8b8fa3", lineHeight: 1.55 }}>{a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Recomendaciones ───────────────────────────────────────────────── */}
      <div style={{ background: "rgba(77,148,255,0.06)", border: "1px solid rgba(77,148,255,0.18)", borderRadius: 16, padding: 20 }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: "#4d94ff", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 14 }}>
          💡 Para tu próxima práctica
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {informe.recomendaciones.map((r, i) => (
            <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <span style={{ width: 22, height: 22, borderRadius: 6, background: "rgba(77,148,255,0.15)", color: "#4d94ff", fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>
                {i + 1}
              </span>
              <p style={{ fontSize: 13, color: "#8b8fa3", lineHeight: 1.65 }}>{r}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── CTA final ─────────────────────────────────────────────────────── */}
      <div style={{ display: "flex", justifyContent: "center", gap: 12, paddingBottom: 8 }}>
        <Link
          href={`/app/lider/desafio/${temaId}`}
          style={{
            padding: "12px 28px", borderRadius: 12,
            background: "linear-gradient(135deg, #7c3aed, #5b21b6)",
            color: "#fff", textDecoration: "none",
            fontSize: 14, fontWeight: 600,
          }}
        >
          Volver a practicar →
        </Link>
        <Link
          href="/app/lider/programa"
          style={{
            padding: "12px 28px", borderRadius: 12,
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.1)",
            color: "#8b8fa3", textDecoration: "none",
            fontSize: 14,
          }}
        >
          Ver mi programa
        </Link>
      </div>
    </div>
  );
}
