"use client";

import { useState, useTransition } from "react";
import { actualizarUsuario, actualizarLider } from "@/app/actions/usuarios";
import { RadarChart } from "@/components/charts/RadarChart";

// ─── Types ─────────────────────────────────────────────────────────────────────

interface FeedbackCriterio {
  nombre: string;
  puntaje: number; // 0-10
  feedback: string;
}

interface Informe {
  resumen?: string;
  fortalezas?: string[];
  areas_mejora?: string[];
  recomendaciones?: string[];
}

export interface SesionDetalle {
  id: string;
  created_at: string;
  duracion_segundos: number | null;
  estado: string;
  puntaje_global: number | null;
  tema_nombre: string | null;
  tema_icono: string | null;
  informe: Informe | null;
  feedback_criterios: FeedbackCriterio[] | null;
}

export interface UsuarioDetalleData {
  id: string;
  nombre: string;
  email: string;
  rol: string;
  activo: boolean;
  empresa_id: string | null;
  empresa_nombre: string | null;
  created_at: string;
  programa_id: string | null;
  programa_nombre: string | null;
  sesiones: SesionDetalle[];
  empresas: { id: string; nombre: string }[];
  programas: { id: string; nombre: string }[];
  /** "superadmin" can change rol/empresa; "admin" can only change nombre/activo/programa */
  mode: "superadmin" | "admin";
  backHref: string;
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function initials(nombre: string) {
  return nombre.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}
function toPercent(v: number) { return Math.round(v * 10); }
function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("es-CL", { day: "numeric", month: "short", year: "numeric" });
}
function fmtDuration(s: number) { return `${Math.floor(s / 60)}m ${s % 60}s`; }
function scoreColor(pct: number) {
  if (pct >= 75) return "#22c55e";
  if (pct >= 50) return "#f59e0b";
  return "#ef4444";
}

const card: React.CSSProperties = {
  background: "#1a1f2e",
  border: "1px solid rgba(255,255,255,0.06)",
  borderRadius: 16,
  padding: "24px",
};

// ─── Score circle ──────────────────────────────────────────────────────────────

function ScoreCircle({ pct }: { pct: number }) {
  const r = 30, circ = 2 * Math.PI * r;
  const color = scoreColor(pct);
  return (
    <div style={{ position: "relative", width: 70, height: 70, flexShrink: 0 }}>
      <svg width={70} height={70}>
        <circle cx={35} cy={35} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={7} />
        <circle cx={35} cy={35} r={r} fill="none" stroke={color} strokeWidth={7}
          strokeDasharray={`${circ * pct / 100} ${circ * (1 - pct / 100)}`}
          strokeLinecap="round" transform="rotate(-90 35 35)" />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: 14, fontWeight: 700, color }}>{pct}%</span>
      </div>
    </div>
  );
}

// ─── Score bar ─────────────────────────────────────────────────────────────────

function ScoreBar({ pct, color }: { pct: number; color: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ flex: 1, height: 6, borderRadius: 3, background: "rgba(255,255,255,0.08)" }}>
        <div style={{ width: `${pct}%`, height: "100%", borderRadius: 3, background: color }} />
      </div>
      <span style={{ fontSize: 12, color: "#e8e9ed", minWidth: 36, textAlign: "right" }}>{pct}%</span>
    </div>
  );
}

// ─── Coaching report modal ─────────────────────────────────────────────────────

function CoachingReportModal({ sesion, onClose }: { sesion: SesionDetalle; onClose: () => void }) {
  const pct = sesion.puntaje_global != null ? toPercent(sesion.puntaje_global) : null;
  return (
    <div
      style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 24, background: "rgba(0,0,0,0.75)" }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: "#1a1f2e", borderRadius: 20, border: "1px solid rgba(255,255,255,0.08)", width: "100%", maxWidth: 580, maxHeight: "90vh", overflowY: "auto", padding: 32 }}
      >
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
          <div>
            <p style={{ fontSize: 11, color: "#6b6f82", fontWeight: 600, textTransform: "uppercase", marginBottom: 4 }}>Coaching Report</p>
            <p style={{ fontSize: 18, fontWeight: 700, color: "#e8e9ed" }}>{sesion.tema_nombre ?? "—"}</p>
            <p style={{ fontSize: 12, color: "#8b8fa3", marginTop: 2 }}>
              {fmtDate(sesion.created_at)}
              {sesion.duracion_segundos != null && ` · ⏱ ${fmtDuration(sesion.duracion_segundos)}`}
            </p>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#6b6f82", cursor: "pointer", fontSize: 20, lineHeight: 1 }}>✕</button>
        </div>

        {/* Score + headline */}
        {pct != null && (
          <div style={{ display: "flex", gap: 20, alignItems: "center", marginBottom: 24, background: "rgba(255,255,255,0.03)", borderRadius: 14, padding: "16px 20px" }}>
            <ScoreCircle pct={pct} />
            <div>
              <p style={{ fontSize: 20, fontWeight: 700, color: scoreColor(pct), marginBottom: 4 }}>Score general: {pct}%</p>
              <p style={{ fontSize: 13, color: "#8b8fa3" }}>
                {pct >= 75 ? "Desempeño destacado" : pct >= 50 ? "Desempeño adecuado" : "Con oportunidades de mejora"}
              </p>
            </div>
          </div>
        )}

        {/* Radar de criterios */}
        {sesion.feedback_criterios && sesion.feedback_criterios.length >= 3 && (
          <div style={{ marginBottom: 24 }}>
            <RadarChart
              data={sesion.feedback_criterios.map((fc) => ({
                criterio: fc.nombre.length > 18 ? fc.nombre.slice(0, 16) + "…" : fc.nombre,
                puntaje: fc.puntaje,
              }))}
              series={[{ key: "puntaje", label: "Puntaje", color: "#4d94ff" }]}
              height={260}
            />
          </div>
        )}

        {/* Análisis general */}
        {sesion.informe?.resumen && (
          <div style={{ marginBottom: 24 }}>
            <p style={{ fontSize: 13, fontWeight: 600, color: "#e8e9ed", marginBottom: 8 }}>Análisis general</p>
            <p style={{ fontSize: 13, color: "#8b8fa3", lineHeight: 1.7 }}>{sesion.informe.resumen}</p>
          </div>
        )}

        {/* Criterios */}
        {sesion.feedback_criterios && sesion.feedback_criterios.length > 0 && (
          <div style={{ marginBottom: 24 }}>
            <p style={{ fontSize: 13, fontWeight: 600, color: "#e8e9ed", marginBottom: 12 }}>Por criterio</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {sesion.feedback_criterios.map((fc) => {
                const p = toPercent(fc.puntaje);
                const c = scoreColor(p);
                return (
                  <div key={fc.nombre} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: 16 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                      <p style={{ fontSize: 13, fontWeight: 500, color: "#e8e9ed" }}>{fc.nombre}</p>
                      <span style={{ fontSize: 13, fontWeight: 700, color: c }}>{p}%</span>
                    </div>
                    <ScoreBar pct={p} color={c} />
                    <p style={{ fontSize: 12, color: "#8b8fa3", marginTop: 10, lineHeight: 1.6 }}>{fc.feedback}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Fortalezas / Áreas */}
        {(sesion.informe?.fortalezas?.length || sesion.informe?.areas_mejora?.length) && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {!!sesion.informe?.fortalezas?.length && (
              <div style={{ background: "rgba(34,197,94,0.06)", border: "1px solid rgba(34,197,94,0.15)", borderRadius: 10, padding: 14 }}>
                <p style={{ fontSize: 12, fontWeight: 600, color: "#22c55e", marginBottom: 8 }}>Fortalezas</p>
                {sesion.informe.fortalezas!.map((f, i) => (
                  <p key={i} style={{ fontSize: 12, color: "#8b8fa3", marginBottom: 4, lineHeight: 1.5 }}>• {f}</p>
                ))}
              </div>
            )}
            {!!sesion.informe?.areas_mejora?.length && (
              <div style={{ background: "rgba(245,158,11,0.06)", border: "1px solid rgba(245,158,11,0.15)", borderRadius: 10, padding: 14 }}>
                <p style={{ fontSize: 12, fontWeight: 600, color: "#f59e0b", marginBottom: 8 }}>Áreas de mejora</p>
                {sesion.informe.areas_mejora!.map((a, i) => (
                  <p key={i} style={{ fontSize: 12, color: "#8b8fa3", marginBottom: 4, lineHeight: 1.5 }}>• {a}</p>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Edit form ─────────────────────────────────────────────────────────────────

function EditForm({
  data,
  onCancel,
  onSuccess,
}: {
  data: UsuarioDetalleData;
  onCancel: () => void;
  onSuccess: (nombre: string) => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [empresaId, setEmpresaId] = useState(data.empresa_id ?? "");

  const programasFiltrados = data.mode === "superadmin" && empresaId
    ? data.programas.filter((p: { id: string; nombre: string } & { empresa_id?: string }) =>
        !("empresa_id" in p) || (p as { id: string; nombre: string; empresa_id: string }).empresa_id === empresaId
      )
    : data.programas;

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "10px 14px", borderRadius: 10, fontSize: 13,
    background: "#0f1117", border: "1px solid rgba(255,255,255,0.1)",
    color: "#e8e9ed", outline: "none", boxSizing: "border-box",
  };

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const newNombre = (fd.get("nombre") as string).trim();
    startTransition(async () => {
      try {
        if (data.mode === "superadmin") {
          await actualizarUsuario(data.id, fd);
        } else {
          await actualizarLider(data.id, fd);
        }
        onSuccess(newNombre);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Error al guardar");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/* Nombre */}
      <div>
        <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#6b6f82", marginBottom: 6, textTransform: "uppercase" }}>Nombre</label>
        <input name="nombre" defaultValue={data.nombre} required style={inputStyle}
          onFocus={(e) => (e.currentTarget.style.borderColor = "#1e6deb")}
          onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)")} />
      </div>

      {/* Rol + Estado */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        {data.mode === "superadmin" && (
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#6b6f82", marginBottom: 6, textTransform: "uppercase" }}>Rol</label>
            <select name="rol" defaultValue={data.rol} style={inputStyle}>
              <option value="lider">Líder</option>
              <option value="admin_empresa">Admin empresa</option>
              <option value="superadmin">Superadmin</option>
            </select>
          </div>
        )}
        <div>
          <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#6b6f82", marginBottom: 6, textTransform: "uppercase" }}>Estado</label>
          <select name="activo" defaultValue={data.activo ? "true" : "false"} style={inputStyle}>
            <option value="true">Activo</option>
            <option value="false">Inactivo</option>
          </select>
        </div>
      </div>

      {/* Empresa (superadmin only) */}
      {data.mode === "superadmin" && (
        <div>
          <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#6b6f82", marginBottom: 6, textTransform: "uppercase" }}>Empresa</label>
          <select name="empresa_id" value={empresaId} onChange={(e) => setEmpresaId(e.target.value)} style={inputStyle}>
            <option value="">— Sin empresa —</option>
            {data.empresas.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </select>
        </div>
      )}

      {/* Programa */}
      <div>
        <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#6b6f82", marginBottom: 6, textTransform: "uppercase" }}>Programa asignado</label>
        <select name="programa_id" defaultValue={data.programa_id ?? ""} style={inputStyle}>
          <option value="">— Sin programa —</option>
          {programasFiltrados.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
        </select>
      </div>

      {error && (
        <div style={{ borderRadius: 10, padding: "10px 14px", fontSize: 13, background: "rgba(239,68,68,0.1)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.2)" }}>
          {error}
        </div>
      )}

      <div style={{ display: "flex", gap: 10 }}>
        <button type="button" onClick={onCancel}
          style={{ flex: 1, padding: "10px", borderRadius: 10, fontSize: 13, background: "rgba(255,255,255,0.06)", color: "#8b8fa3", border: "none", cursor: "pointer" }}>
          Cancelar
        </button>
        <button type="submit" disabled={isPending}
          style={{ flex: 1, padding: "10px", borderRadius: 10, fontSize: 13, fontWeight: 600, background: isPending ? "rgba(30,109,235,0.4)" : "#1e6deb", color: "#fff", border: "none", cursor: isPending ? "not-allowed" : "pointer" }}>
          {isPending ? "Guardando..." : "Guardar"}
        </button>
      </div>
    </form>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export function UsuarioDetalle(props: UsuarioDetalleData) {
  const [editing, setEditing] = useState(false);
  const [nombre, setNombre] = useState(props.nombre);
  const [selectedSesion, setSelectedSesion] = useState<SesionDetalle | null>(null);

  const sesionesCompletadas = props.sesiones.filter((s) => s.estado === "completada");
  const puntajes = sesionesCompletadas.map((s) => s.puntaje_global).filter((p): p is number => p !== null);
  const promedio = puntajes.length ? puntajes.reduce((a, b) => a + b, 0) / puntajes.length : null;
  const mejor = puntajes.length ? Math.max(...puntajes) : null;

  // ── Evaluations summary ─────────────────────────────────────────────────────
  const criterioMap = new Map<string, number[]>();
  for (const s of sesionesCompletadas) {
    for (const fc of s.feedback_criterios ?? []) {
      if (!criterioMap.has(fc.nombre)) criterioMap.set(fc.nombre, []);
      criterioMap.get(fc.nombre)!.push(fc.puntaje);
    }
  }
  const criterioStats = Array.from(criterioMap.entries()).map(([nombre, scores]) => ({
    nombre,
    avg: scores.reduce((a, b) => a + b, 0) / scores.length,
    count: scores.length,
  })).sort((a, b) => b.avg - a.avg);

  // Consolidate fortalezas / areas unique across all sessions
  const allFortalezas = Array.from(new Set(
    sesionesCompletadas.flatMap((s) => s.informe?.fortalezas ?? [])
  ));
  const allAreas = Array.from(new Set(
    sesionesCompletadas.flatMap((s) => s.informe?.areas_mejora ?? [])
  ));

  const avatarLetters = initials(nombre);

  return (
    <div style={{ maxWidth: 820, display: "flex", flexDirection: "column", gap: 24 }}>

      {/* ── Back ─────────────────────────────────────────────────────────────── */}
      <a href={props.backHref} style={{ fontSize: 13, color: "#6b6f82", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4, width: "fit-content" }}>
        ← Volver
      </a>

      {/* ── Header ───────────────────────────────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "flex-start", gap: 20 }}>
        <div style={{ width: 64, height: 64, borderRadius: 18, background: "rgba(30,109,235,0.2)", color: "#4d94ff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 700, flexShrink: 0 }}>
          {avatarLetters}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 4 }}>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: "#e8e9ed" }}>{nombre}</h1>
            <span style={{ fontSize: 11, padding: "2px 10px", borderRadius: 999, background: props.activo ? "rgba(34,197,94,0.15)" : "rgba(107,111,130,0.15)", color: props.activo ? "#22c55e" : "#6b6f82" }}>
              {props.activo ? "Activo" : "Inactivo"}
            </span>
          </div>
          <p style={{ fontSize: 13, color: "#8b8fa3" }}>{props.email}</p>
          {props.programa_nombre && (
            <p style={{ fontSize: 12, color: "#6b6f82", marginTop: 4 }}>📋 {props.programa_nombre}</p>
          )}
        </div>
      </div>

      {/* ── Stats ────────────────────────────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12 }}>
        {[
          { label: "Sesiones", value: sesionesCompletadas.length, color: "#4d94ff" },
          { label: "Criterios evaluados", value: criterioStats.length, color: "#a78bfa" },
          { label: "Puntaje promedio", value: promedio != null ? `${toPercent(promedio)}%` : "—", color: "#f59e0b" },
          { label: "Mejor puntaje", value: mejor != null ? `${toPercent(mejor)}%` : "—", color: "#22c55e" },
        ].map((s) => (
          <div key={s.label} style={card}>
            <p style={{ fontSize: 24, fontWeight: 700, color: s.color }}>{s.value}</p>
            <p style={{ fontSize: 11, color: "#8b8fa3", marginTop: 4 }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* ── Datos del usuario (editable) ─────────────────────────────────────── */}
      <div style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h2 style={{ fontSize: 15, fontWeight: 600, color: "#e8e9ed" }}>Datos del usuario</h2>
          {!editing && (
            <button
              onClick={() => setEditing(true)}
              style={{ fontSize: 12, padding: "5px 14px", borderRadius: 8, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#8b8fa3", cursor: "pointer" }}
            >
              Editar
            </button>
          )}
        </div>

        {editing ? (
          <EditForm
            data={props}
            onCancel={() => setEditing(false)}
            onSuccess={(newNombre) => { setNombre(newNombre); setEditing(false); }}
          />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 0, borderRadius: 12, overflow: "hidden", border: "1px solid rgba(255,255,255,0.06)" }}>
            {[
              { label: "Nombre", value: nombre },
              { label: "Email", value: props.email },
              { label: "Rol", value: props.rol === "lider" ? "Líder" : props.rol === "admin_empresa" ? "Admin empresa" : "Superadmin" },
              { label: "Empresa", value: props.empresa_nombre ?? "—" },
              { label: "Programa", value: props.programa_nombre ?? "—" },
              { label: "Estado", value: props.activo ? "Activo" : "Inactivo" },
              { label: "Miembro desde", value: fmtDate(props.created_at) },
            ].map((row, i, arr) => (
              <div key={row.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "11px 16px", background: "rgba(255,255,255,0.02)", borderBottom: i < arr.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none" }}>
                <span style={{ fontSize: 13, color: "#6b6f82" }}>{row.label}</span>
                <span style={{ fontSize: 13, fontWeight: 500, color: "#e8e9ed" }}>{row.value}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Resumen de evaluaciones ───────────────────────────────────────────── */}
      {criterioStats.length > 0 && (
        <div style={card}>
          <h2 style={{ fontSize: 15, fontWeight: 600, color: "#e8e9ed", marginBottom: 20 }}>Resumen de evaluaciones</h2>

          {/* Por criterio */}
          <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 24 }}>
            {criterioStats.map((c) => {
              const pct = toPercent(c.avg);
              const color = scoreColor(pct);
              return (
                <div key={c.nombre}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ fontSize: 13, color: "#e8e9ed" }}>{c.nombre}</span>
                    <span style={{ fontSize: 12, color: "#6b6f82" }}>{c.count} evaluación{c.count !== 1 ? "es" : ""}</span>
                  </div>
                  <ScoreBar pct={pct} color={color} />
                </div>
              );
            })}
          </div>

          {/* Fortalezas y áreas */}
          {(allFortalezas.length > 0 || allAreas.length > 0) && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              {allFortalezas.length > 0 && (
                <div style={{ background: "rgba(34,197,94,0.06)", border: "1px solid rgba(34,197,94,0.15)", borderRadius: 12, padding: 16 }}>
                  <p style={{ fontSize: 12, fontWeight: 700, color: "#22c55e", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    ✦ Fortalezas
                  </p>
                  {allFortalezas.map((f, i) => (
                    <p key={i} style={{ fontSize: 12, color: "#8b8fa3", marginBottom: 6, lineHeight: 1.5 }}>• {f}</p>
                  ))}
                </div>
              )}
              {allAreas.length > 0 && (
                <div style={{ background: "rgba(245,158,11,0.06)", border: "1px solid rgba(245,158,11,0.15)", borderRadius: 12, padding: 16 }}>
                  <p style={{ fontSize: 12, fontWeight: 700, color: "#f59e0b", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    ◈ Puntos a mejorar
                  </p>
                  {allAreas.map((a, i) => (
                    <p key={i} style={{ fontSize: 12, color: "#8b8fa3", marginBottom: 6, lineHeight: 1.5 }}>• {a}</p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Historial de sesiones ─────────────────────────────────────────────── */}
      <div style={card}>
        <h2 style={{ fontSize: 15, fontWeight: 600, color: "#e8e9ed", marginBottom: 20 }}>
          Historial de sesiones ({sesionesCompletadas.length})
        </h2>

        {sesionesCompletadas.length === 0 ? (
          <p style={{ fontSize: 13, color: "#6b6f82", textAlign: "center", padding: "32px 0" }}>
            Sin sesiones completadas aún
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 0, borderRadius: 12, overflow: "hidden", border: "1px solid rgba(255,255,255,0.06)" }}>
            {/* Table header */}
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1.2fr 1fr 1fr auto", gap: 12, padding: "10px 16px", borderBottom: "1px solid rgba(255,255,255,0.06)", fontSize: 11, fontWeight: 600, color: "#6b6f82", textTransform: "uppercase" }}>
              <span>Escenario</span>
              <span>Fecha</span>
              <span>Duración</span>
              <span>Score</span>
              <span />
            </div>
            {sesionesCompletadas.map((s, i) => {
              const pct = s.puntaje_global != null ? toPercent(s.puntaje_global) : null;
              const color = pct != null ? scoreColor(pct) : "#6b6f82";
              return (
                <div
                  key={s.id}
                  style={{
                    display: "grid", gridTemplateColumns: "2fr 1.2fr 1fr 1fr auto",
                    gap: 12, padding: "14px 16px", alignItems: "center",
                    borderBottom: i < sesionesCompletadas.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none",
                    background: "rgba(255,255,255,0.01)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    <span style={{ fontSize: 18 }}>{s.tema_icono ?? "💬"}</span>
                    <span style={{ fontSize: 13, fontWeight: 500, color: "#e8e9ed", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {s.tema_nombre ?? "—"}
                    </span>
                  </div>
                  <span style={{ fontSize: 12, color: "#8b8fa3" }}>{fmtDate(s.created_at)}</span>
                  <span style={{ fontSize: 12, color: "#8b8fa3" }}>
                    {s.duracion_segundos != null ? fmtDuration(s.duracion_segundos) : "—"}
                  </span>
                  <span style={{ fontSize: 15, fontWeight: 700, color }}>
                    {pct != null ? `${pct}%` : "—"}
                  </span>
                  <button
                    onClick={() => setSelectedSesion(s)}
                    style={{ fontSize: 12, padding: "5px 12px", borderRadius: 7, background: "rgba(30,109,235,0.12)", border: "1px solid rgba(30,109,235,0.25)", color: "#4d94ff", cursor: "pointer", whiteSpace: "nowrap" }}
                  >
                    Ver informe
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Coaching Report Modal ────────────────────────────────────────────── */}
      {selectedSesion && (
        <CoachingReportModal sesion={selectedSesion} onClose={() => setSelectedSesion(null)} />
      )}
    </div>
  );
}
