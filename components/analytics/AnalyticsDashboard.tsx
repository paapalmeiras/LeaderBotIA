"use client";

import { useState, useMemo } from "react";
import { RadarChart } from "@/components/charts/RadarChart";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  ReferenceLine,
} from "recharts";
import Link from "next/link";

// ─── Types ─────────────────────────────────────────────────────────────────────

type TabKey = "engagement" | "performance" | "evaluations" | "users" | "sessions";

export interface Criterio {
  nombre: string;
  peso: number;
}

export interface FeedbackCriterio {
  nombre: string;
  puntaje: number; // 0–10
  feedback: string;
}

export interface SessionRow {
  id: string;
  usuario_id: string;
  usuario_nombre: string;
  usuario_email: string;
  usuario_rol: string;
  empresa_id: string | null;
  empresa_nombre: string | null;
  created_at: string;
  duracion_segundos: number | null;
  estado: string;
  puntaje_global: number | null; // 0–10
  informe: {
    resumen?: string;
    fortalezas?: string[];
    areas_mejora?: string[];
    recomendaciones?: string[];
  } | null;
  feedback_criterios: FeedbackCriterio[] | null;
}

export interface AnalyticsDashboardProps {
  escenario: {
    id: string;
    nombre: string;
    icono: string | null;
    criterios: Criterio[];
  };
  sesiones: SessionRow[];
  empresas: { id: string; nombre: string }[];
  /** Superadmin path to use in "Ver detalle" links (default: /app/admin/lideres) */
  liderBasePath?: string;
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

const toPercent = (v: number) => Math.round(v * 10);
const avg = (arr: number[]) =>
  arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;
const fmtDuration = (s: number) => `${Math.floor(s / 60)}m ${s % 60}s`;
const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString("es-CL", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function scoreColor(pct: number) {
  if (pct >= 75) return "#22c55e";
  if (pct >= 50) return "#f59e0b";
  return "#ef4444";
}

// ─── Score bar ─────────────────────────────────────────────────────────────────

function ScoreBar({ pct, color }: { pct: number; color: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div
        style={{
          flex: 1,
          height: 6,
          borderRadius: 3,
          background: "rgba(255,255,255,0.08)",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            borderRadius: 3,
            background: color,
          }}
        />
      </div>
      <span
        style={{
          fontSize: 12,
          color: "#e8e9ed",
          minWidth: 36,
          textAlign: "right",
        }}
      >
        {pct}%
      </span>
    </div>
  );
}

// ─── Score circle (SVG) ────────────────────────────────────────────────────────

function ScoreCircle({ pct }: { pct: number }) {
  const r = 34;
  const circ = 2 * Math.PI * r;
  const color = scoreColor(pct);
  return (
    <div style={{ position: "relative", width: 80, height: 80, flexShrink: 0 }}>
      <svg width={80} height={80}>
        <circle
          cx={40}
          cy={40}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={8}
        />
        <circle
          cx={40}
          cy={40}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={8}
          strokeDasharray={`${(circ * pct) / 100} ${circ * (1 - pct / 100)}`}
          strokeLinecap="round"
          transform="rotate(-90 40 40)"
        />
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <span style={{ fontSize: 16, fontWeight: 700, color }}>{pct}%</span>
      </div>
    </div>
  );
}

// ─── Scatter helpers ───────────────────────────────────────────────────────────

function scatterColor(x: number, y: number) {
  if (x >= 2 && y >= 75) return "#22c55e";
  if (x >= 2 && y < 75) return "#f59e0b";
  if (x < 2 && y >= 75) return "#4d94ff";
  return "#ef4444";
}
function quadrantLabel(x: number, y: number) {
  if (x >= 2 && y >= 75) return "Elogio al compromiso";
  if (x >= 2 && y < 75) return "Necesita apoyo";
  if (x < 2 && y >= 75) return "Necesita más desafío";
  return "Necesita más esfuerzo";
}

// ─── Shared card style ─────────────────────────────────────────────────────────

const card: React.CSSProperties = {
  background: "#1a1f2e",
  border: "1px solid rgba(255,255,255,0.06)",
  borderRadius: 16,
  padding: "20px 24px",
};

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export function AnalyticsDashboard({
  escenario,
  sesiones,
  empresas,
  liderBasePath = "/app/admin/lideres",
}: AnalyticsDashboardProps) {
  const [tab, setTab] = useState<TabKey>("engagement");
  const [filterEmpresa, setFilterEmpresa] = useState("all");
  const [filterUserType, setFilterUserType] = useState("all");
  const [filterAfter, setFilterAfter] = useState("");
  const [filterBefore, setFilterBefore] = useState("");
  const [selectedSession, setSelectedSession] = useState<SessionRow | null>(null);
  const [selectedCriterio, setSelectedCriterio] = useState<string | null>(null);
  const [openMenuUser, setOpenMenuUser] = useState<string | null>(null);

  // ── Filtered sessions ────────────────────────────────────────────────────────
  const filtered = useMemo(
    () =>
      sesiones.filter((s) => {
        if (filterEmpresa !== "all" && s.empresa_id !== filterEmpresa) return false;
        if (filterUserType !== "all" && s.usuario_rol !== filterUserType) return false;
        if (filterAfter && new Date(s.created_at) < new Date(filterAfter)) return false;
        if (
          filterBefore &&
          new Date(s.created_at) > new Date(filterBefore + "T23:59:59")
        )
          return false;
        return true;
      }),
    [sesiones, filterEmpresa, filterUserType, filterAfter, filterBefore]
  );

  const completadas = useMemo(
    () => filtered.filter((s) => s.estado === "completada"),
    [filtered]
  );

  // ── Engagement ───────────────────────────────────────────────────────────────
  const totalAttempts = filtered.length;
  const totalCompleted = completadas.length;
  const completionPct = totalAttempts
    ? Math.round((totalCompleted / totalAttempts) * 100)
    : 0;

  const avgDuration = useMemo(() => {
    const durations = completadas
      .map((s) => s.duracion_segundos)
      .filter((d): d is number => d !== null);
    return durations.length
      ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
      : null;
  }, [completadas]);

  const sessionsByDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of completadas) {
      const d = s.created_at.slice(0, 10);
      map.set(d, (map.get(d) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date, count }));
  }, [completadas]);

  // ── Performance ──────────────────────────────────────────────────────────────
  const perfData = useMemo(() => {
    const userMap = new Map<string, { nombre: string; puntajes: number[] }>();
    for (const s of completadas) {
      if (s.puntaje_global == null) continue;
      if (!userMap.has(s.usuario_id))
        userMap.set(s.usuario_id, { nombre: s.usuario_nombre, puntajes: [] });
      userMap.get(s.usuario_id)!.puntajes.push(s.puntaje_global);
    }

    const users = Array.from(userMap.values()).map((d) => ({
      nombre: d.nombre,
      best: Math.max(...d.puntajes),
      first: d.puntajes[0],
      sessions: d.puntajes.length,
    }));

    const allScores = completadas
      .map((s) => s.puntaje_global)
      .filter((p): p is number => p !== null);
    const avgConv = avg(allScores);
    const avgBest = avg(users.map((u) => u.best));
    const avgFirst = avg(users.map((u) => u.first));
    const delta =
      avgBest != null && avgFirst != null ? avgBest - avgFirst : null;
    const gain =
      avgFirst != null && delta != null && avgFirst > 0
        ? (delta / avgFirst) * 100
        : null;

    const scatter = users.map((u) => ({
      x: u.sessions,
      y: toPercent(u.best),
      nombre: u.nombre,
    }));

    return { avgConv, avgBest, avgFirst, delta, gain, scatter };
  }, [completadas]);

  // ── Evaluations ──────────────────────────────────────────────────────────────
  const criterioStats = useMemo(() => {
    const stats = new Map<string, number[]>();
    for (const s of completadas) {
      if (!s.feedback_criterios) continue;
      for (const fc of s.feedback_criterios) {
        if (!stats.has(fc.nombre)) stats.set(fc.nombre, []);
        stats.get(fc.nombre)!.push(fc.puntaje);
      }
    }
    return escenario.criterios.map((c) => {
      const scores = stats.get(c.nombre) ?? [];
      return { nombre: c.nombre, avgScore: avg(scores), scores };
    });
  }, [completadas, escenario.criterios]);

  // ── Users ────────────────────────────────────────────────────────────────────
  const usersData = useMemo(() => {
    const map = new Map<
      string,
      { nombre: string; email: string; lastSession: string; sessions: number }
    >();
    for (const s of filtered) {
      if (!map.has(s.usuario_id)) {
        map.set(s.usuario_id, {
          nombre: s.usuario_nombre,
          email: s.usuario_email,
          lastSession: s.created_at,
          sessions: 1,
        });
      } else {
        const ex = map.get(s.usuario_id)!;
        ex.sessions++;
        if (s.created_at > ex.lastSession) ex.lastSession = s.created_at;
      }
    }
    return Array.from(map.entries()).map(([id, d]) => ({ id, ...d }));
  }, [filtered]);

  // ── Criterio modal ───────────────────────────────────────────────────────────
  const criterioModal = useMemo(
    () =>
      selectedCriterio
        ? criterioStats.find((c) => c.nombre === selectedCriterio) ?? null
        : null,
    [selectedCriterio, criterioStats]
  );

  const TABS: { key: TabKey; label: string }[] = [
    { key: "engagement", label: "Engagement" },
    { key: "performance", label: "Performance" },
    { key: "evaluations", label: "Evaluaciones" },
    { key: "users", label: "Usuarios" },
    { key: "sessions", label: "Sesiones" },
  ];

  return (
    <div style={{ maxWidth: 1100 }} onClick={() => setOpenMenuUser(null)}>
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
          <span style={{ fontSize: 28 }}>{escenario.icono ?? "📊"}</span>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: "#e8e9ed" }}>
            Analytics — {escenario.nombre}
          </h1>
        </div>
        <p style={{ fontSize: 14, color: "#8b8fa3" }}>
          {totalCompleted} sesiones completadas de {totalAttempts} intentos
        </p>
      </div>

      {/* ── Filters ─────────────────────────────────────────────────────────── */}
      <div
        style={{
          ...card,
          display: "flex",
          alignItems: "flex-end",
          gap: 16,
          flexWrap: "wrap",
          marginBottom: 20,
        }}
      >
        {/* Grupo / Empresa */}
        {empresas.length > 0 && (
          <FilterField label="Grupo">
            <select
              value={filterEmpresa}
              onChange={(e) => setFilterEmpresa(e.target.value)}
              style={selectStyle}
            >
              <option value="all">Todos los grupos</option>
              {empresas.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nombre}
                </option>
              ))}
            </select>
          </FilterField>
        )}

        <FilterField label="Tipo de usuario">
          <select
            value={filterUserType}
            onChange={(e) => setFilterUserType(e.target.value)}
            style={selectStyle}
          >
            <option value="all">Todos</option>
            <option value="lider">Solo líderes</option>
            <option value="admin_empresa">Solo admins</option>
          </select>
        </FilterField>

        <FilterField label="Desde">
          <input
            type="date"
            value={filterAfter}
            onChange={(e) => setFilterAfter(e.target.value)}
            style={selectStyle}
          />
        </FilterField>

        <FilterField label="Hasta">
          <input
            type="date"
            value={filterBefore}
            onChange={(e) => setFilterBefore(e.target.value)}
            style={selectStyle}
          />
        </FilterField>

        <button
          onClick={() => {
            setFilterEmpresa("all");
            setFilterUserType("all");
            setFilterAfter("");
            setFilterBefore("");
          }}
          style={{
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 8,
            color: "#8b8fa3",
            fontSize: 13,
            padding: "7px 14px",
            cursor: "pointer",
          }}
        >
          Limpiar filtros
        </button>
      </div>

      {/* ── Tabs ────────────────────────────────────────────────────────────── */}
      <div
        style={{
          display: "flex",
          gap: 2,
          marginBottom: 20,
          background: "#1a1f2e",
          borderRadius: 12,
          padding: 4,
          border: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              flex: 1,
              padding: "8px 16px",
              borderRadius: 8,
              border: "none",
              cursor: "pointer",
              fontSize: 13,
              fontWeight: tab === t.key ? 600 : 400,
              background:
                tab === t.key ? "rgba(30,109,235,0.25)" : "transparent",
              color: tab === t.key ? "#4d94ff" : "#6b6f82",
              transition: "all 0.15s",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          TAB 1 — ENGAGEMENT
          ═════════════════════════════════════════════════════════════════════ */}
      {tab === "engagement" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Metric cards */}
          <div
            style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16 }}
          >
            {[
              {
                label: "Total de intentos",
                value: totalAttempts,
                color: "#4d94ff",
              },
              {
                label: "Sesiones completadas",
                value: `${totalCompleted} (${completionPct}%)`,
                color: "#22c55e",
              },
              {
                label: "Duración promedio",
                value: avgDuration != null ? fmtDuration(avgDuration) : "—",
                color: "#f59e0b",
              },
            ].map((m) => (
              <div key={m.label} style={card}>
                <p style={{ fontSize: 28, fontWeight: 700, color: m.color }}>
                  {m.value}
                </p>
                <p style={{ fontSize: 13, color: "#8b8fa3", marginTop: 4 }}>
                  {m.label}
                </p>
              </div>
            ))}
          </div>

          {/* Line chart */}
          <div style={card}>
            <h3
              style={{
                fontSize: 15,
                fontWeight: 600,
                color: "#e8e9ed",
                marginBottom: 20,
              }}
            >
              Sesiones completadas por día
            </h3>
            {sessionsByDay.length === 0 ? (
              <EmptyState />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={sessionsByDay}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.05)"
                  />
                  <XAxis
                    dataKey="date"
                    stroke="#6b6f82"
                    tick={{ fontSize: 11, fill: "#6b6f82" }}
                  />
                  <YAxis
                    stroke="#6b6f82"
                    tick={{ fontSize: 11, fill: "#6b6f82" }}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "#1a1f2e",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: 8,
                      color: "#e8e9ed",
                    }}
                    labelStyle={{ color: "#8b8fa3" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke="#4d94ff"
                    strokeWidth={2}
                    dot={{ fill: "#4d94ff", r: 4 }}
                    name="Sesiones"
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          TAB 2 — PERFORMANCE
          ═════════════════════════════════════════════════════════════════════ */}
      {tab === "performance" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Metric cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(5,1fr)",
              gap: 12,
            }}
          >
            {[
              {
                label: "Avg Conversation Score",
                value:
                  perfData.avgConv != null
                    ? `${toPercent(perfData.avgConv)}%`
                    : "—",
                color: "#4d94ff",
              },
              {
                label: "Avg Best Score",
                value:
                  perfData.avgBest != null
                    ? `${toPercent(perfData.avgBest)}%`
                    : "—",
                color: "#22c55e",
              },
              {
                label: "Avg First Score",
                value:
                  perfData.avgFirst != null
                    ? `${toPercent(perfData.avgFirst)}%`
                    : "—",
                color: "#a78bfa",
              },
              {
                label: "Knowledge Delta",
                value:
                  perfData.delta != null
                    ? `+${toPercent(perfData.delta)}%`
                    : "—",
                color: "#f59e0b",
              },
              {
                label: "Knowledge Gain",
                value:
                  perfData.gain != null
                    ? `${perfData.gain.toFixed(1)}%`
                    : "—",
                color: "#f472b6",
              },
            ].map((m) => (
              <div key={m.label} style={card}>
                <p
                  style={{ fontSize: 22, fontWeight: 700, color: m.color }}
                >
                  {m.value}
                </p>
                <p
                  style={{ fontSize: 11, color: "#8b8fa3", marginTop: 4 }}
                >
                  {m.label}
                </p>
              </div>
            ))}
          </div>

          {/* Scatter chart */}
          <div style={card}>
            <h3
              style={{
                fontSize: 15,
                fontWeight: 600,
                color: "#e8e9ed",
                marginBottom: 4,
              }}
            >
              Esfuerzo vs Resultado
            </h3>
            <p style={{ fontSize: 12, color: "#6b6f82", marginBottom: 16 }}>
              Eje X: sesiones completadas · Eje Y: mejor puntaje (%)
            </p>

            {/* Quadrant legend */}
            <div
              style={{
                display: "flex",
                gap: 20,
                marginBottom: 16,
                flexWrap: "wrap",
              }}
            >
              {[
                { label: "Elogio al compromiso", color: "#22c55e" },
                { label: "Necesita apoyo", color: "#f59e0b" },
                { label: "Necesita más desafío", color: "#4d94ff" },
                { label: "Necesita más esfuerzo", color: "#ef4444" },
              ].map((q) => (
                <div
                  key={q.label}
                  style={{ display: "flex", alignItems: "center", gap: 6 }}
                >
                  <div
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      background: q.color,
                    }}
                  />
                  <span style={{ fontSize: 11, color: "#8b8fa3" }}>
                    {q.label}
                  </span>
                </div>
              ))}
            </div>

            {perfData.scatter.length === 0 ? (
              <EmptyState />
            ) : (
              <ResponsiveContainer width="100%" height={340}>
                <ScatterChart margin={{ top: 10, right: 30, bottom: 30, left: 20 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.05)"
                  />
                  <XAxis
                    dataKey="x"
                    type="number"
                    name="Sesiones"
                    stroke="#6b6f82"
                    tick={{ fontSize: 11, fill: "#6b6f82" }}
                    label={{
                      value: "Sesiones completadas",
                      position: "insideBottom",
                      offset: -15,
                      fill: "#6b6f82",
                      fontSize: 11,
                    }}
                  />
                  <YAxis
                    dataKey="y"
                    type="number"
                    name="Score"
                    domain={[0, 100]}
                    stroke="#6b6f82"
                    tick={{ fontSize: 11, fill: "#6b6f82" }}
                    label={{
                      value: "Mejor puntaje (%)",
                      angle: -90,
                      position: "insideLeft",
                      fill: "#6b6f82",
                      fontSize: 11,
                    }}
                  />
                  <ReferenceLine
                    x={2}
                    stroke="rgba(255,255,255,0.18)"
                    strokeDasharray="4 4"
                  />
                  <ReferenceLine
                    y={75}
                    stroke="rgba(255,255,255,0.18)"
                    strokeDasharray="4 4"
                  />
                  <Tooltip
                    cursor={{ strokeDasharray: "3 3" }}
                    content={({ payload }) => {
                      if (!payload?.[0]) return null;
                      const d = payload[0].payload as {
                        x: number;
                        y: number;
                        nombre: string;
                      };
                      const color = scatterColor(d.x, d.y);
                      return (
                        <div
                          style={{
                            background: "#1a1f2e",
                            border: "1px solid rgba(255,255,255,0.1)",
                            borderRadius: 8,
                            padding: "8px 12px",
                          }}
                        >
                          <p
                            style={{
                              fontWeight: 600,
                              color: "#e8e9ed",
                              fontSize: 13,
                            }}
                          >
                            {d.nombre}
                          </p>
                          <p style={{ color: "#8b8fa3", fontSize: 12 }}>
                            {d.x} sesión{d.x !== 1 ? "es" : ""} · {d.y}%
                          </p>
                          <p
                            style={{
                              fontSize: 11,
                              marginTop: 4,
                              color,
                              fontWeight: 600,
                            }}
                          >
                            {quadrantLabel(d.x, d.y)}
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Scatter
                    data={perfData.scatter}
                    shape={(props: unknown) => {
                      const p = props as {
                        cx: number;
                        cy: number;
                        payload: { x: number; y: number };
                      };
                      const color = scatterColor(p.payload.x, p.payload.y);
                      return (
                        <circle
                          cx={p.cx}
                          cy={p.cy}
                          r={8}
                          fill={color}
                          fillOpacity={0.85}
                          stroke="#0f1117"
                          strokeWidth={1.5}
                        />
                      );
                    }}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          TAB 3 — EVALUATIONS
          ═════════════════════════════════════════════════════════════════════ */}
      {tab === "evaluations" && (
        <div style={card}>
          <h3
            style={{
              fontSize: 15,
              fontWeight: 600,
              color: "#e8e9ed",
              marginBottom: 16,
            }}
          >
            Criterios de evaluación
          </h3>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                {["Criterio", "Score promedio", ""].map((h) => (
                  <th
                    key={h}
                    style={{
                      textAlign: "left",
                      padding: "8px 12px",
                      fontSize: 11,
                      color: "#6b6f82",
                      fontWeight: 600,
                      textTransform: "uppercase",
                      borderBottom: "1px solid rgba(255,255,255,0.06)",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {criterioStats.map((c) => {
                const pct =
                  c.avgScore != null ? toPercent(c.avgScore) : null;
                const color = pct != null ? scoreColor(pct) : "#6b6f82";
                return (
                  <tr
                    key={c.nombre}
                    style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
                  >
                    <td
                      style={{
                        padding: "12px 12px",
                        color: "#e8e9ed",
                        fontSize: 14,
                        minWidth: 180,
                      }}
                    >
                      {c.nombre}
                    </td>
                    <td style={{ padding: "12px 12px", minWidth: 240 }}>
                      {pct != null ? (
                        <ScoreBar pct={pct} color={color} />
                      ) : (
                        <span style={{ color: "#6b6f82", fontSize: 13 }}>
                          Sin datos
                        </span>
                      )}
                    </td>
                    <td
                      style={{ padding: "12px 12px", textAlign: "right" }}
                    >
                      <button
                        onClick={() => setSelectedCriterio(c.nombre)}
                        style={{
                          background: "rgba(30,109,235,0.12)",
                          border: "1px solid rgba(30,109,235,0.25)",
                          borderRadius: 6,
                          color: "#4d94ff",
                          fontSize: 12,
                          padding: "4px 12px",
                          cursor: "pointer",
                        }}
                      >
                        Ver distribución
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          TAB 4 — USERS
          ═════════════════════════════════════════════════════════════════════ */}
      {tab === "users" && (
        <div style={card}>
          <h3
            style={{
              fontSize: 15,
              fontWeight: 600,
              color: "#e8e9ed",
              marginBottom: 16,
            }}
          >
            Usuarios ({usersData.length})
          </h3>
          {usersData.length === 0 ? (
            <EmptyState />
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  {["Nombre", "Última sesión", "Sesiones", ""].map((h) => (
                    <th
                      key={h}
                      style={{
                        textAlign: "left",
                        padding: "8px 12px",
                        fontSize: 11,
                        color: "#6b6f82",
                        fontWeight: 600,
                        textTransform: "uppercase",
                        borderBottom: "1px solid rgba(255,255,255,0.06)",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {usersData.map((u) => (
                  <tr
                    key={u.id}
                    style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
                  >
                    <td style={{ padding: "12px 12px" }}>
                      <p
                        style={{
                          color: "#e8e9ed",
                          fontSize: 14,
                          fontWeight: 500,
                        }}
                      >
                        {u.nombre}
                      </p>
                      <p style={{ color: "#6b6f82", fontSize: 12 }}>
                        {u.email}
                      </p>
                    </td>
                    <td
                      style={{
                        padding: "12px 12px",
                        color: "#8b8fa3",
                        fontSize: 13,
                      }}
                    >
                      {fmtDate(u.lastSession)}
                    </td>
                    <td
                      style={{
                        padding: "12px 12px",
                        color: "#8b8fa3",
                        fontSize: 13,
                      }}
                    >
                      {u.sessions}
                    </td>
                    <td
                      style={{
                        padding: "12px 12px",
                        textAlign: "right",
                        position: "relative",
                      }}
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuUser(
                            openMenuUser === u.id ? null : u.id
                          );
                        }}
                        style={{
                          background: "rgba(255,255,255,0.05)",
                          border: "1px solid rgba(255,255,255,0.08)",
                          borderRadius: 6,
                          color: "#8b8fa3",
                          cursor: "pointer",
                          padding: "4px 10px",
                          fontSize: 16,
                          lineHeight: 1,
                        }}
                        title="Opciones"
                      >
                        ···
                      </button>
                      {openMenuUser === u.id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          style={{
                            position: "absolute",
                            right: 0,
                            top: "100%",
                            zIndex: 20,
                            background: "#1a1f2e",
                            border: "1px solid rgba(255,255,255,0.1)",
                            borderRadius: 10,
                            padding: 4,
                            minWidth: 160,
                            boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
                          }}
                        >
                          <Link
                            href={`${liderBasePath}/${u.id}`}
                            onClick={() => setOpenMenuUser(null)}
                            style={{
                              display: "block",
                              padding: "8px 12px",
                              fontSize: 13,
                              color: "#e8e9ed",
                              textDecoration: "none",
                              borderRadius: 7,
                            }}
                            onMouseEnter={(e) =>
                              (e.currentTarget.style.background =
                                "rgba(255,255,255,0.06)")
                            }
                            onMouseLeave={(e) =>
                              (e.currentTarget.style.background = "transparent")
                            }
                          >
                            Ver detalle del estudiante →
                          </Link>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          TAB 5 — SESSIONS
          ═════════════════════════════════════════════════════════════════════ */}
      {tab === "sessions" && (
        <div style={card}>
          <h3
            style={{
              fontSize: 15,
              fontWeight: 600,
              color: "#e8e9ed",
              marginBottom: 16,
            }}
          >
            Sesiones completadas ({completadas.length})
          </h3>
          {completadas.length === 0 ? (
            <EmptyState />
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  {["Usuario", "Fecha", "Duración", "Score", ""].map((h) => (
                    <th
                      key={h}
                      style={{
                        textAlign: "left",
                        padding: "8px 12px",
                        fontSize: 11,
                        color: "#6b6f82",
                        fontWeight: 600,
                        textTransform: "uppercase",
                        borderBottom: "1px solid rgba(255,255,255,0.06)",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {completadas.map((s) => {
                  const pct =
                    s.puntaje_global != null
                      ? toPercent(s.puntaje_global)
                      : null;
                  const color =
                    pct != null ? scoreColor(pct) : "#6b6f82";
                  return (
                    <tr
                      key={s.id}
                      style={{
                        borderBottom: "1px solid rgba(255,255,255,0.04)",
                      }}
                    >
                      <td style={{ padding: "12px 12px" }}>
                        <p
                          style={{
                            color: "#e8e9ed",
                            fontSize: 14,
                            fontWeight: 500,
                          }}
                        >
                          {s.usuario_nombre}
                        </p>
                        <p style={{ color: "#6b6f82", fontSize: 12 }}>
                          {s.usuario_email}
                        </p>
                      </td>
                      <td
                        style={{
                          padding: "12px 12px",
                          color: "#8b8fa3",
                          fontSize: 13,
                        }}
                      >
                        {fmtDate(s.created_at)}
                      </td>
                      <td
                        style={{
                          padding: "12px 12px",
                          color: "#8b8fa3",
                          fontSize: 13,
                        }}
                      >
                        {s.duracion_segundos != null
                          ? fmtDuration(s.duracion_segundos)
                          : "—"}
                      </td>
                      <td style={{ padding: "12px 12px" }}>
                        {pct != null ? (
                          <span
                            style={{
                              fontWeight: 700,
                              color,
                              fontSize: 15,
                            }}
                          >
                            {pct}%
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td
                        style={{
                          padding: "12px 12px",
                          textAlign: "right",
                        }}
                      >
                        <button
                          onClick={() => setSelectedSession(s)}
                          style={{
                            background: "rgba(30,109,235,0.12)",
                            border: "1px solid rgba(30,109,235,0.25)",
                            borderRadius: 6,
                            color: "#4d94ff",
                            fontSize: 12,
                            padding: "4px 12px",
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                          }}
                        >
                          Ver feedback
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL — COACHING REPORT
          ═════════════════════════════════════════════════════════════════════ */}
      {selectedSession && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.75)",
            zIndex: 50,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          }}
          onClick={() => setSelectedSession(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#1a1f2e",
              borderRadius: 20,
              border: "1px solid rgba(255,255,255,0.08)",
              width: "100%",
              maxWidth: 600,
              maxHeight: "90vh",
              overflowY: "auto",
              padding: 32,
            }}
          >
            {/* Modal header */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: 24,
              }}
            >
              <div>
                <p
                  style={{
                    fontSize: 11,
                    color: "#6b6f82",
                    fontWeight: 600,
                    textTransform: "uppercase",
                    marginBottom: 4,
                  }}
                >
                  Coaching Report
                </p>
                <p
                  style={{
                    fontSize: 18,
                    fontWeight: 700,
                    color: "#e8e9ed",
                  }}
                >
                  {selectedSession.usuario_nombre}
                </p>
                <p style={{ fontSize: 13, color: "#8b8fa3", marginTop: 2 }}>
                  {fmtDate(selectedSession.created_at)}
                  {selectedSession.duracion_segundos != null &&
                    ` · ⏱ ${fmtDuration(selectedSession.duracion_segundos)}`}
                </p>
              </div>
              <button
                onClick={() => setSelectedSession(null)}
                style={{
                  background: "none",
                  border: "none",
                  color: "#6b6f82",
                  cursor: "pointer",
                  fontSize: 20,
                  lineHeight: 1,
                }}
              >
                ✕
              </button>
            </div>

            {/* Score circle + headline */}
            {selectedSession.puntaje_global != null && (() => {
              const pct = toPercent(selectedSession.puntaje_global);
              const color = scoreColor(pct);
              return (
                <div
                  style={{
                    display: "flex",
                    gap: 20,
                    alignItems: "center",
                    marginBottom: 24,
                    background: "rgba(255,255,255,0.03)",
                    borderRadius: 14,
                    padding: "16px 20px",
                  }}
                >
                  <ScoreCircle pct={pct} />
                  <div>
                    <p
                      style={{
                        fontSize: 20,
                        fontWeight: 700,
                        color,
                        marginBottom: 4,
                      }}
                    >
                      Score general
                    </p>
                    <p style={{ fontSize: 13, color: "#8b8fa3" }}>
                      {pct >= 75
                        ? "Desempeño destacado"
                        : pct >= 50
                        ? "Desempeño adecuado"
                        : "Con oportunidades de mejora"}
                    </p>
                  </div>
                </div>
              );
            })()}

            {/* Radar de criterios */}
            {selectedSession.feedback_criterios && selectedSession.feedback_criterios.length >= 3 && (
              <div style={{ marginBottom: 24 }}>
                <RadarChart
                  data={selectedSession.feedback_criterios.map((fc) => ({
                    criterio: fc.nombre.length > 18 ? fc.nombre.slice(0, 16) + "…" : fc.nombre,
                    puntaje: fc.puntaje,
                  }))}
                  series={[{ key: "puntaje", label: "Puntaje", color: "#4d94ff" }]}
                  height={260}
                />
              </div>
            )}

            {/* Overall analysis */}
            {selectedSession.informe?.resumen && (
              <div style={{ marginBottom: 24 }}>
                <p
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#e8e9ed",
                    marginBottom: 8,
                  }}
                >
                  Análisis general
                </p>
                <p
                  style={{
                    fontSize: 13,
                    color: "#8b8fa3",
                    lineHeight: 1.7,
                  }}
                >
                  {selectedSession.informe.resumen}
                </p>
              </div>
            )}

            {/* Criterios */}
            {selectedSession.feedback_criterios &&
              selectedSession.feedback_criterios.length > 0 && (
                <div style={{ marginBottom: 24 }}>
                  <p
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#e8e9ed",
                      marginBottom: 12,
                    }}
                  >
                    Criterios de evaluación
                  </p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {selectedSession.feedback_criterios.map((fc) => {
                      const pct = toPercent(fc.puntaje);
                      const color = scoreColor(pct);
                      return (
                        <div
                          key={fc.nombre}
                          style={{
                            background: "rgba(255,255,255,0.03)",
                            borderRadius: 10,
                            padding: 16,
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              marginBottom: 8,
                            }}
                          >
                            <p
                              style={{
                                fontSize: 13,
                                fontWeight: 500,
                                color: "#e8e9ed",
                              }}
                            >
                              {fc.nombre}
                            </p>
                            <span
                              style={{
                                fontSize: 13,
                                fontWeight: 700,
                                color,
                              }}
                            >
                              {pct}%
                            </span>
                          </div>
                          <ScoreBar pct={pct} color={color} />
                          <p
                            style={{
                              fontSize: 12,
                              color: "#8b8fa3",
                              marginTop: 10,
                              lineHeight: 1.6,
                            }}
                          >
                            {fc.feedback}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

            {/* Fortalezas / Áreas de mejora */}
            {(selectedSession.informe?.fortalezas?.length ||
              selectedSession.informe?.areas_mejora?.length) && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 12,
                }}
              >
                {!!selectedSession.informe?.fortalezas?.length && (
                  <div
                    style={{
                      background: "rgba(34,197,94,0.06)",
                      border: "1px solid rgba(34,197,94,0.15)",
                      borderRadius: 10,
                      padding: 14,
                    }}
                  >
                    <p
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: "#22c55e",
                        marginBottom: 8,
                      }}
                    >
                      Fortalezas
                    </p>
                    {selectedSession.informe.fortalezas!.map((f, i) => (
                      <p
                        key={i}
                        style={{
                          fontSize: 12,
                          color: "#8b8fa3",
                          marginBottom: 4,
                          lineHeight: 1.5,
                        }}
                      >
                        • {f}
                      </p>
                    ))}
                  </div>
                )}
                {!!selectedSession.informe?.areas_mejora?.length && (
                  <div
                    style={{
                      background: "rgba(245,158,11,0.06)",
                      border: "1px solid rgba(245,158,11,0.15)",
                      borderRadius: 10,
                      padding: 14,
                    }}
                  >
                    <p
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: "#f59e0b",
                        marginBottom: 8,
                      }}
                    >
                      Áreas de mejora
                    </p>
                    {selectedSession.informe.areas_mejora!.map((a, i) => (
                      <p
                        key={i}
                        style={{
                          fontSize: 12,
                          color: "#8b8fa3",
                          marginBottom: 4,
                          lineHeight: 1.5,
                        }}
                      >
                        • {a}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL — CRITERIO DISTRIBUTION
          ═════════════════════════════════════════════════════════════════════ */}
      {criterioModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.75)",
            zIndex: 50,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          }}
          onClick={() => setSelectedCriterio(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#1a1f2e",
              borderRadius: 20,
              border: "1px solid rgba(255,255,255,0.08)",
              width: "100%",
              maxWidth: 480,
              padding: 32,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 20,
              }}
            >
              <div>
                <p
                  style={{
                    fontSize: 16,
                    fontWeight: 600,
                    color: "#e8e9ed",
                  }}
                >
                  {criterioModal.nombre}
                </p>
                <p style={{ fontSize: 12, color: "#6b6f82", marginTop: 2 }}>
                  {criterioModal.scores.length} evaluaciones
                  {criterioModal.avgScore != null &&
                    ` · Promedio: ${toPercent(criterioModal.avgScore)}%`}
                </p>
              </div>
              <button
                onClick={() => setSelectedCriterio(null)}
                style={{
                  background: "none",
                  border: "none",
                  color: "#6b6f82",
                  cursor: "pointer",
                  fontSize: 20,
                }}
              >
                ✕
              </button>
            </div>

            {/* Histogram */}
            {(() => {
              const buckets = [
                { label: "0 – 50%", min: 0, max: 5, color: "#ef4444" },
                { label: "50 – 65%", min: 5, max: 6.5, color: "#f59e0b" },
                { label: "65 – 75%", min: 6.5, max: 7.5, color: "#f59e0b" },
                { label: "75 – 85%", min: 7.5, max: 8.5, color: "#22c55e" },
                { label: "85 – 100%", min: 8.5, max: 10.1, color: "#22c55e" },
              ];
              const counts = buckets.map(
                (b) =>
                  criterioModal.scores.filter(
                    (s) => s >= b.min && s < b.max
                  ).length
              );
              const maxCount = Math.max(...counts, 1);
              return (
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 10 }}
                >
                  {buckets.map((b, i) => (
                    <div
                      key={b.label}
                      style={{ display: "flex", alignItems: "center", gap: 10 }}
                    >
                      <span
                        style={{
                          fontSize: 11,
                          color: "#6b6f82",
                          minWidth: 72,
                          textAlign: "right",
                        }}
                      >
                        {b.label}
                      </span>
                      <div
                        style={{
                          flex: 1,
                          height: 22,
                          background: "rgba(255,255,255,0.05)",
                          borderRadius: 4,
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            height: "100%",
                            width: `${(counts[i] / maxCount) * 100}%`,
                            background: b.color,
                            borderRadius: 4,
                            transition: "width 0.4s ease",
                            opacity: 0.8,
                          }}
                        />
                      </div>
                      <span
                        style={{
                          fontSize: 12,
                          color: "#8b8fa3",
                          minWidth: 24,
                          textAlign: "right",
                        }}
                      >
                        {counts[i]}
                      </span>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function FilterField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <label
        style={{
          fontSize: 11,
          color: "#6b6f82",
          fontWeight: 600,
          textTransform: "uppercase",
        }}
      >
        {label}
      </label>
      {children}
    </div>
  );
}

function EmptyState() {
  return (
    <p
      style={{
        color: "#6b6f82",
        fontSize: 13,
        textAlign: "center",
        padding: "40px 0",
      }}
    >
      Sin datos para los filtros seleccionados
    </p>
  );
}

const selectStyle: React.CSSProperties = {
  background: "rgba(255,255,255,0.05)",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 8,
  color: "#e8e9ed",
  fontSize: 13,
  padding: "7px 10px",
  minWidth: 150,
  outline: "none",
};
