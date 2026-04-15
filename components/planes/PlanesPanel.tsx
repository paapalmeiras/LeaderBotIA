"use client";

import { useState, useTransition } from "react";
import { actualizarPlan, actualizarEmpresaPlan, resetTokensEmpresa } from "@/app/actions/planes";
import type { PlanDB, EmpresaConPlan } from "@/types";

// ─── Props ────────────────────────────────────────────────────────────────────

interface EmpresaRow extends EmpresaConPlan {
  lideres_activos: number;
}

interface Props {
  planes: PlanDB[];
  empresas: EmpresaRow[];
}

// ─── Helpers de estilo ────────────────────────────────────────────────────────

const card: React.CSSProperties = {
  background: "#1a1f2e",
  border: "1px solid rgba(255,255,255,0.07)",
  borderRadius: 16,
  overflow: "hidden",
};

const th: React.CSSProperties = {
  padding: "10px 16px",
  textAlign: "left",
  fontSize: 11,
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.07em",
  color: "#6b6f82",
  borderBottom: "1px solid rgba(255,255,255,0.06)",
  whiteSpace: "nowrap",
};

const td: React.CSSProperties = {
  padding: "13px 16px",
  fontSize: 13,
  color: "#c4c7d4",
  borderBottom: "1px solid rgba(255,255,255,0.04)",
};

function Badge({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 10px",
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 600,
        background: `${color}18`,
        color,
        border: `1px solid ${color}30`,
      }}
    >
      {children}
    </span>
  );
}

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      style={{
        width: 40,
        height: 22,
        borderRadius: 11,
        background: checked ? "#1e6deb" : "rgba(255,255,255,0.12)",
        border: "none",
        cursor: "pointer",
        position: "relative",
        transition: "background 0.2s",
        flexShrink: 0,
      }}
    >
      <span
        style={{
          position: "absolute",
          top: 3,
          left: checked ? 21 : 3,
          width: 16,
          height: 16,
          borderRadius: "50%",
          background: "#fff",
          transition: "left 0.2s",
        }}
      />
    </button>
  );
}

function ProgressBar({ used, total }: { used: number; total: number }) {
  const pct = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;
  const color = pct >= 90 ? "#ef4444" : pct >= 70 ? "#f59e0b" : "#22c55e";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 120 }}>
      <div
        style={{
          flex: 1,
          height: 6,
          borderRadius: 3,
          background: "rgba(255,255,255,0.08)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${pct}%`,
            borderRadius: 3,
            background: color,
          }}
        />
      </div>
      <span style={{ fontSize: 11, color, minWidth: 34, textAlign: "right" }}>
        {pct}%
      </span>
    </div>
  );
}

function NumberInput({
  label,
  name,
  value,
  onChange,
  min = 1,
}: {
  label: string;
  name: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
}) {
  return (
    <div>
      <label style={{ fontSize: 11, color: "#6b6f82", display: "block", marginBottom: 4 }}>
        {label}
      </label>
      <input
        type="number"
        name={name}
        value={value}
        min={min}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{
          width: "100%",
          padding: "9px 12px",
          borderRadius: 8,
          background: "rgba(255,255,255,0.05)",
          border: "1px solid rgba(255,255,255,0.1)",
          color: "#e8e9ed",
          fontSize: 14,
          outline: "none",
        }}
        onFocus={(e) => (e.currentTarget.style.borderColor = "#1e6deb")}
        onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)")}
      />
    </div>
  );
}

// ─── Modal base ───────────────────────────────────────────────────────────────

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(0,0,0,0.65)",
        backdropFilter: "blur(4px)",
        padding: 24,
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#1a1f2e",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: 20,
          padding: 28,
          width: "100%",
          maxWidth: 480,
          maxHeight: "90vh",
          overflowY: "auto",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 24,
          }}
        >
          <h2 style={{ fontSize: 16, fontWeight: 700, color: "#e8e9ed" }}>{title}</h2>
          <button
            onClick={onClose}
            style={{
              background: "rgba(255,255,255,0.07)",
              border: "none",
              borderRadius: 8,
              width: 28,
              height: 28,
              cursor: "pointer",
              color: "#8b8fa3",
              fontSize: 16,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// Modal: Editar plan
// ═══════════════════════════════════════════════════════════════════════════════

function EditPlanModal({
  plan,
  onClose,
}: {
  plan: PlanDB;
  onClose: () => void;
}) {
  const [activo, setActivo] = useState(plan.activo);
  const [desafios, setDesafios] = useState(plan.desafios_mes);
  const [mensajes, setMensajes] = useState(plan.mensajes_sesion);
  const [evalhora, setEvalhora] = useState(plan.evaluaciones_hora);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const nombreLabel: Record<string, string> = {
    basico: "Básico",
    profesional: "Profesional",
    enterprise: "Enterprise",
  };

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await actualizarPlan(plan.id, fd);
      if (res.error) {
        setError(res.error);
      } else {
        onClose();
      }
    });
  }

  return (
    <Modal title={`Editar plan — ${nombreLabel[plan.nombre] ?? plan.nombre}`} onClose={onClose}>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {/* Activo */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "12px 14px",
            background: "rgba(255,255,255,0.03)",
            borderRadius: 10,
            border: "1px solid rgba(255,255,255,0.06)",
          }}
        >
          <div>
            <p style={{ fontSize: 13, fontWeight: 600, color: "#e8e9ed" }}>Plan activo</p>
            <p style={{ fontSize: 11, color: "#6b6f82", marginTop: 2 }}>
              Los planes inactivos no se pueden asignar a empresas
            </p>
          </div>
          <Toggle checked={activo} onChange={setActivo} />
          <input type="hidden" name="activo" value={String(activo)} />
        </div>

        <NumberInput
          label="Desafíos por líder / mes"
          name="desafios_mes"
          value={desafios}
          onChange={setDesafios}
        />
        <NumberInput
          label="Mensajes máx. por sesión"
          name="mensajes_sesion"
          value={mensajes}
          onChange={setMensajes}
        />
        <NumberInput
          label="Evaluaciones máx. por hora"
          name="evaluaciones_hora"
          value={evalhora}
          onChange={setEvalhora}
        />

        {error && (
          <p
            style={{
              fontSize: 12,
              color: "#ef4444",
              background: "rgba(239,68,68,0.1)",
              padding: "8px 12px",
              borderRadius: 8,
            }}
          >
            {error}
          </p>
        )}

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 4 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: "10px 18px",
              borderRadius: 10,
              background: "rgba(255,255,255,0.06)",
              border: "none",
              color: "#8b8fa3",
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isPending}
            style={{
              padding: "10px 20px",
              borderRadius: 10,
              background: isPending ? "rgba(30,109,235,0.5)" : "#1e6deb",
              border: "none",
              color: "#fff",
              fontSize: 13,
              fontWeight: 600,
              cursor: isPending ? "not-allowed" : "pointer",
            }}
          >
            {isPending ? "Guardando…" : "Guardar cambios"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// Modal: Editar empresa
// ═══════════════════════════════════════════════════════════════════════════════

function EditEmpresaModal({
  empresa,
  planes,
  onClose,
}: {
  empresa: EmpresaRow;
  planes: PlanDB[];
  onClose: () => void;
}) {
  const [planId, setPlanId] = useState(empresa.plan_id ?? "");
  const [override, setOverride] = useState(empresa.override_activo);
  const [tokensTotales, setTokensTotales] = useState(empresa.tokens_totales_mes);
  const [fechaReset, setFechaReset] = useState(
    empresa.fecha_reset ? empresa.fecha_reset.slice(0, 10) : ""
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await actualizarEmpresaPlan(empresa.id, fd);
      if (res.error) {
        setError(res.error);
      } else {
        onClose();
      }
    });
  }

  const planActual = planes.find((p) => p.id === planId);

  return (
    <Modal title={`Configurar — ${empresa.nombre}`} onClose={onClose}>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {/* Selector de plan */}
        <div>
          <label style={{ fontSize: 11, color: "#6b6f82", display: "block", marginBottom: 6 }}>
            Plan asignado
          </label>
          <select
            name="plan_id"
            value={planId}
            onChange={(e) => setPlanId(e.target.value)}
            style={{
              width: "100%",
              padding: "9px 12px",
              borderRadius: 8,
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "#e8e9ed",
              fontSize: 14,
              outline: "none",
            }}
          >
            <option value="">Sin plan</option>
            {planes
              .filter((p) => p.activo)
              .map((p) => (
                <option key={p.id} value={p.id} style={{ background: "#1a1f2e" }}>
                  {p.nombre.charAt(0).toUpperCase() + p.nombre.slice(1)} —{" "}
                  {p.desafios_mes} desafíos/mes · {p.mensajes_sesion} msgs/sesión
                </option>
              ))}
          </select>
          {planActual && (
            <p style={{ fontSize: 11, color: "#6b6f82", marginTop: 6 }}>
              {planActual.evaluaciones_hora} evaluaciones/hora permitidas
            </p>
          )}
        </div>

        {/* Override activo */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 12,
            padding: "12px 14px",
            background: override
              ? "rgba(30,109,235,0.06)"
              : "rgba(255,255,255,0.03)",
            borderRadius: 10,
            border: `1px solid ${override ? "rgba(30,109,235,0.2)" : "rgba(255,255,255,0.06)"}`,
          }}
        >
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 13, fontWeight: 600, color: "#e8e9ed" }}>Override de tokens</p>
            <p style={{ fontSize: 11, color: "#6b6f82", marginTop: 2 }}>
              Si está activo, ignora el plan y usa el presupuesto de tokens personalizado
            </p>
          </div>
          <Toggle checked={override} onChange={setOverride} />
          <input type="hidden" name="override_activo" value={String(override)} />
        </div>

        {/* Tokens totales (solo visible con override activo) */}
        {override && (
          <div
            style={{
              background: "rgba(30,109,235,0.04)",
              border: "1px solid rgba(30,109,235,0.15)",
              borderRadius: 10,
              padding: 14,
            }}
          >
            <NumberInput
              label="Tokens totales / mes (para toda la empresa)"
              name="tokens_totales_mes"
              value={tokensTotales}
              onChange={setTokensTotales}
              min={1000}
            />
            <p style={{ fontSize: 11, color: "#6b6f82", marginTop: 6 }}>
              Cuota por líder: ~{" "}
              {empresa.lideres_activos > 0
                ? Math.round(tokensTotales / empresa.lideres_activos).toLocaleString()
                : "—"}{" "}
              tokens ({empresa.lideres_activos} líderes activos)
            </p>
          </div>
        )}

        {!override && (
          <input type="hidden" name="tokens_totales_mes" value={String(tokensTotales)} />
        )}

        {/* Fecha de reset */}
        <div>
          <label style={{ fontSize: 11, color: "#6b6f82", display: "block", marginBottom: 4 }}>
            Fecha de reset mensual
          </label>
          <input
            type="date"
            name="fecha_reset"
            value={fechaReset}
            onChange={(e) => setFechaReset(e.target.value)}
            style={{
              width: "100%",
              padding: "9px 12px",
              borderRadius: 8,
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "#e8e9ed",
              fontSize: 14,
              outline: "none",
              colorScheme: "dark",
            }}
          />
        </div>

        {error && (
          <p
            style={{
              fontSize: 12,
              color: "#ef4444",
              background: "rgba(239,68,68,0.1)",
              padding: "8px 12px",
              borderRadius: 8,
            }}
          >
            {error}
          </p>
        )}

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 4 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: "10px 18px",
              borderRadius: 10,
              background: "rgba(255,255,255,0.06)",
              border: "none",
              color: "#8b8fa3",
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isPending}
            style={{
              padding: "10px 20px",
              borderRadius: 10,
              background: isPending ? "rgba(30,109,235,0.5)" : "#1e6deb",
              border: "none",
              color: "#fff",
              fontSize: 13,
              fontWeight: 600,
              cursor: isPending ? "not-allowed" : "pointer",
            }}
          >
            {isPending ? "Guardando…" : "Guardar cambios"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export function PlanesPanel({ planes, empresas }: Props) {
  const [editingPlan, setEditingPlan] = useState<PlanDB | null>(null);
  const [editingEmpresa, setEditingEmpresa] = useState<EmpresaRow | null>(null);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const nombreLabel: Record<string, string> = {
    basico: "Básico",
    profesional: "Profesional",
    enterprise: "Enterprise",
  };

  const planColor: Record<string, string> = {
    basico: "#6b6f82",
    profesional: "#4d94ff",
    enterprise: "#a78bfa",
  };

  function handleReset(empresa: EmpresaRow) {
    if (!confirm(`¿Resetear tokens de ${empresa.nombre}? Los tokens usados se pondrán a 0.`))
      return;
    setResettingId(empresa.id);
    startTransition(async () => {
      await resetTokensEmpresa(empresa.id);
      setResettingId(null);
    });
  }

  const sectionTitle: React.CSSProperties = {
    fontSize: 16,
    fontWeight: 700,
    color: "#e8e9ed",
    marginBottom: 4,
  };

  const sectionSubtitle: React.CSSProperties = {
    fontSize: 12,
    color: "#6b6f82",
    marginBottom: 16,
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28, maxWidth: 1100 }}>

      {/* ══ Sección 1: Planes globales ═══════════════════════════════════════════ */}
      <div>
        <p style={sectionTitle}>Planes globales</p>
        <p style={sectionSubtitle}>
          Configura los límites de cada plan. Los cambios aplican a todas las empresas asignadas.
        </p>
        <div style={card}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={th}>Plan</th>
                <th style={th}>Estado</th>
                <th style={{ ...th, textAlign: "center" }}>Desafíos / mes</th>
                <th style={{ ...th, textAlign: "center" }}>Msgs / sesión</th>
                <th style={{ ...th, textAlign: "center" }}>Evals / hora</th>
                <th style={{ ...th, textAlign: "right" }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {planes.map((plan) => (
                <tr key={plan.id}>
                  <td style={td}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          background: planColor[plan.nombre] ?? "#6b6f82",
                          flexShrink: 0,
                        }}
                      />
                      <span style={{ fontWeight: 600, color: "#e8e9ed" }}>
                        {nombreLabel[plan.nombre] ?? plan.nombre}
                      </span>
                    </div>
                  </td>
                  <td style={td}>
                    <Badge color={plan.activo ? "#22c55e" : "#6b6f82"}>
                      {plan.activo ? "Activo" : "Inactivo"}
                    </Badge>
                  </td>
                  <td style={{ ...td, textAlign: "center" }}>
                    <span style={{ fontWeight: 600, color: "#4d94ff" }}>{plan.desafios_mes}</span>
                  </td>
                  <td style={{ ...td, textAlign: "center" }}>
                    <span style={{ color: "#e8e9ed" }}>{plan.mensajes_sesion}</span>
                  </td>
                  <td style={{ ...td, textAlign: "center" }}>
                    <span style={{ color: "#e8e9ed" }}>{plan.evaluaciones_hora}</span>
                  </td>
                  <td style={{ ...td, textAlign: "right" }}>
                    <button
                      onClick={() => setEditingPlan(plan)}
                      style={{
                        padding: "6px 14px",
                        borderRadius: 8,
                        background: "rgba(30,109,235,0.12)",
                        border: "1px solid rgba(30,109,235,0.2)",
                        color: "#4d94ff",
                        fontSize: 12,
                        fontWeight: 500,
                        cursor: "pointer",
                      }}
                    >
                      Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ══ Sección 2: Empresas ═══════════════════════════════════════════════════ */}
      <div>
        <p style={sectionTitle}>Empresas</p>
        <p style={sectionSubtitle}>
          Gestiona el plan y presupuesto de tokens de cada empresa.
        </p>
        <div style={card}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 860 }}>
              <thead>
                <tr>
                  <th style={th}>Empresa</th>
                  <th style={th}>Plan</th>
                  <th style={{ ...th, textAlign: "center" }}>Override</th>
                  <th style={th}>Tokens usados / total</th>
                  <th style={{ ...th, textAlign: "center" }}>Líderes</th>
                  <th style={{ ...th, textAlign: "center" }}>Tokens / líder</th>
                  <th style={th}>Reset</th>
                  <th style={{ ...th, textAlign: "right" }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {empresas.map((emp) => {
                  const planAsignado = planes.find((p) => p.id === emp.plan_id);
                  const tokensPorLider =
                    emp.lideres_activos > 0
                      ? Math.round(emp.tokens_totales_mes / emp.lideres_activos)
                      : 0;

                  return (
                    <tr key={emp.id}>
                      <td style={td}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: 8,
                              background: emp.activa
                                ? "rgba(34,197,94,0.12)"
                                : "rgba(107,111,130,0.12)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 14,
                              flexShrink: 0,
                            }}
                          >
                            🏢
                          </div>
                          <div>
                            <p style={{ fontWeight: 600, color: "#e8e9ed", fontSize: 13 }}>
                              {emp.nombre}
                            </p>
                            {!emp.activa && (
                              <p style={{ fontSize: 10, color: "#6b6f82" }}>Inactiva</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td style={td}>
                        {planAsignado ? (
                          <Badge
                            color={planColor[planAsignado.nombre] ?? "#6b6f82"}
                          >
                            {nombreLabel[planAsignado.nombre] ?? planAsignado.nombre}
                          </Badge>
                        ) : (
                          <span style={{ color: "#4b5060", fontSize: 12 }}>Sin plan</span>
                        )}
                      </td>
                      <td style={{ ...td, textAlign: "center" }}>
                        <Badge color={emp.override_activo ? "#f59e0b" : "#6b6f82"}>
                          {emp.override_activo ? "Activo" : "Auto"}
                        </Badge>
                      </td>
                      <td style={{ ...td, minWidth: 180 }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                          <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span style={{ fontSize: 12, color: "#8b8fa3" }}>
                              {(emp.tokens_usados_mes ?? 0).toLocaleString()}
                            </span>
                            <span style={{ fontSize: 12, color: "#6b6f82" }}>
                              / {(emp.tokens_totales_mes ?? 0).toLocaleString()}
                            </span>
                          </div>
                          <ProgressBar
                            used={emp.tokens_usados_mes ?? 0}
                            total={emp.tokens_totales_mes ?? 1}
                          />
                        </div>
                      </td>
                      <td style={{ ...td, textAlign: "center" }}>
                        <span style={{ fontWeight: 600, color: "#4d94ff" }}>
                          {emp.lideres_activos}
                        </span>
                      </td>
                      <td style={{ ...td, textAlign: "center" }}>
                        <span style={{ color: "#8b8fa3", fontSize: 12 }}>
                          {tokensPorLider > 0 ? tokensPorLider.toLocaleString() : "—"}
                        </span>
                      </td>
                      <td style={td}>
                        <span style={{ fontSize: 12, color: "#6b6f82" }}>
                          {emp.fecha_reset
                            ? new Date(emp.fecha_reset).toLocaleDateString("es-CL", {
                                day: "numeric",
                                month: "short",
                              })
                            : "—"}
                        </span>
                      </td>
                      <td style={{ ...td, textAlign: "right" }}>
                        <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                          <button
                            onClick={() => setEditingEmpresa(emp)}
                            style={{
                              padding: "6px 12px",
                              borderRadius: 8,
                              background: "rgba(30,109,235,0.12)",
                              border: "1px solid rgba(30,109,235,0.2)",
                              color: "#4d94ff",
                              fontSize: 12,
                              cursor: "pointer",
                            }}
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => handleReset(emp)}
                            disabled={isPending && resettingId === emp.id}
                            style={{
                              padding: "6px 12px",
                              borderRadius: 8,
                              background: "rgba(239,68,68,0.08)",
                              border: "1px solid rgba(239,68,68,0.2)",
                              color: "#ef4444",
                              fontSize: 12,
                              cursor: "pointer",
                              opacity: isPending && resettingId === emp.id ? 0.5 : 1,
                            }}
                          >
                            Reset
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ══ Sección 3: Uso en tiempo real ════════════════════════════════════════ */}
      <div>
        <p style={sectionTitle}>Uso en tiempo real</p>
        <p style={sectionSubtitle}>
          Resumen del consumo de tokens este mes para todas las empresas.
        </p>
        <div style={card}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={th}>Empresa</th>
                <th style={th}>Tokens usados este mes</th>
                <th style={th}>% del total</th>
                <th style={{ ...th, textAlign: "center" }}>Líderes activos</th>
                <th style={th}>Estado</th>
              </tr>
            </thead>
            <tbody>
              {[...empresas]
                .sort((a, b) => (b.tokens_usados_mes ?? 0) - (a.tokens_usados_mes ?? 0))
                .map((emp) => {
                  const usados = emp.tokens_usados_mes ?? 0;
                  const total = emp.tokens_totales_mes ?? 1;
                  const pct = Math.min(100, Math.round((usados / total) * 100));
                  const color =
                    pct >= 90 ? "#ef4444" : pct >= 70 ? "#f59e0b" : "#22c55e";

                  return (
                    <tr key={emp.id}>
                      <td style={td}>
                        <span style={{ fontWeight: 600, color: "#e8e9ed" }}>{emp.nombre}</span>
                      </td>
                      <td style={td}>
                        <div style={{ display: "flex", flex: "column", gap: 4 }}>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              marginBottom: 4,
                            }}
                          >
                            <span style={{ fontWeight: 600, color: "#e8e9ed" }}>
                              {usados.toLocaleString()}
                            </span>
                            <span style={{ fontSize: 11, color: "#6b6f82" }}>
                              de {total.toLocaleString()}
                            </span>
                          </div>
                          <ProgressBar used={usados} total={total} />
                        </div>
                      </td>
                      <td style={td}>
                        <span
                          style={{ fontWeight: 700, fontSize: 16, color }}
                        >
                          {pct}%
                        </span>
                      </td>
                      <td style={{ ...td, textAlign: "center" }}>
                        <span style={{ color: "#4d94ff", fontWeight: 600 }}>
                          {emp.lideres_activos}
                        </span>
                      </td>
                      <td style={td}>
                        {pct >= 90 ? (
                          <Badge color="#ef4444">Crítico</Badge>
                        ) : pct >= 70 ? (
                          <Badge color="#f59e0b">Alto</Badge>
                        ) : (
                          <Badge color="#22c55e">Normal</Badge>
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
          {empresas.length === 0 && (
            <div
              style={{
                padding: "48px 24px",
                textAlign: "center",
                color: "#6b6f82",
                fontSize: 13,
              }}
            >
              No hay empresas registradas
            </div>
          )}
        </div>
      </div>

      {/* ── Modales ─────────────────────────────────────────────────────────── */}
      {editingPlan && (
        <EditPlanModal plan={editingPlan} onClose={() => setEditingPlan(null)} />
      )}
      {editingEmpresa && (
        <EditEmpresaModal
          empresa={editingEmpresa}
          planes={planes}
          onClose={() => setEditingEmpresa(null)}
        />
      )}
    </div>
  );
}
