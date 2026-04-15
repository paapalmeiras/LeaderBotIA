"use client";

import { useState, useMemo, useTransition, useEffect } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { actualizarLider } from "@/app/actions/usuarios";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Usuario {
  id: string;
  nombre: string;
  email: string;
  rol: string;
  activo: boolean;
  empresa_id: string | null;
  created_at: string;
  empresas: { nombre: string } | null;
}

interface Programa { id: string; nombre: string; }

interface Props {
  usuarios: Usuario[];
  programas: Programa[];
}

const PAGE_SIZE = 20;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function initials(nombre: string) {
  return nombre.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}

function Avatar({ nombre }: { nombre: string }) {
  return (
    <div
      style={{
        width: 32, height: 32, borderRadius: "50%",
        background: "rgba(34,197,94,0.15)", color: "#22c55e",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 11, fontWeight: 600, flexShrink: 0,
      }}
    >
      {initials(nombre)}
    </div>
  );
}

function EstadoBadge({ activo }: { activo: boolean }) {
  return (
    <span
      style={{
        fontSize: 11, padding: "2px 8px", borderRadius: 999,
        background: activo ? "rgba(34,197,94,0.12)" : "rgba(107,111,130,0.12)",
        color: activo ? "#22c55e" : "#6b6f82",
      }}
    >
      {activo ? "Activo" : "Inactivo"}
    </span>
  );
}

// ─── Tab: Resumen ─────────────────────────────────────────────────────────────

function TabResumen({ u }: { u: Usuario }) {
  const campos = [
    { label: "Nombre", value: u.nombre },
    { label: "Email", value: u.email },
    { label: "Estado", value: <EstadoBadge activo={u.activo} /> },
    {
      label: "Creado",
      value: new Date(u.created_at).toLocaleDateString("es-CL", {
        day: "numeric", month: "long", year: "numeric",
      }),
    },
  ];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div
          style={{
            width: 56, height: 56, borderRadius: "50%",
            background: "rgba(34,197,94,0.15)", color: "#22c55e",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 18, fontWeight: 700,
          }}
        >
          {initials(u.nombre)}
        </div>
        <div>
          <p style={{ fontSize: 18, fontWeight: 700, color: "#e8e9ed" }}>{u.nombre}</p>
          <p style={{ fontSize: 13, color: "#8b8fa3" }}>{u.email}</p>
        </div>
      </div>
      <div
        style={{
          borderRadius: 16,
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(255,255,255,0.06)",
          overflow: "hidden",
        }}
      >
        {campos.map((c, i) => (
          <div
            key={c.label}
            style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "12px 20px",
              borderBottom: i < campos.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none",
            }}
          >
            <span style={{ fontSize: 13, color: "#6b6f82" }}>{c.label}</span>
            <span style={{ fontSize: 13, fontWeight: 500, color: "#e8e9ed" }}>{c.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Tab: Analytics ───────────────────────────────────────────────────────────

function TabAnalytics({ usuarioId }: { usuarioId: string }) {
  const [data, setData] = useState<{
    totalSesiones: number;
    sesionesCompletadas: number;
    promedio: number | null;
    mejorPuntaje: number | null;
    temasCompletados: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    async function load() {
      const [{ data: sesiones }, { data: progreso }] = await Promise.all([
        supabase.from("sesiones").select("puntaje_global, estado").eq("usuario_id", usuarioId),
        supabase.from("progreso_mensual").select("completado").eq("usuario_id", usuarioId),
      ]);
      const completadas = (sesiones ?? []).filter((s) => s.estado === "completada");
      const puntajes = completadas.map((s) => s.puntaje_global).filter((p): p is number => p !== null);
      const promedio = puntajes.length ? puntajes.reduce((a, b) => a + b, 0) / puntajes.length : null;
      setData({
        totalSesiones: (sesiones ?? []).length,
        sesionesCompletadas: completadas.length,
        promedio,
        mejorPuntaje: puntajes.length ? Math.max(...puntajes) : null,
        temasCompletados: (progreso ?? []).filter((p) => p.completado).length,
      });
      setLoading(false);
    }
    load();
  }, [usuarioId]);

  if (loading)
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: "48px 0" }}>
        <div style={{ width: 24, height: 24, borderRadius: "50%", border: "2px solid #1e6deb", borderTopColor: "transparent", animation: "spin 0.8s linear infinite" }} />
      </div>
    );
  if (!data) return null;

  const stats = [
    { label: "Total sesiones", value: data.totalSesiones, color: "#4d94ff" },
    { label: "Completadas", value: data.sesionesCompletadas, color: "#22c55e" },
    { label: "Temas completados", value: data.temasCompletados, color: "#f59e0b" },
    { label: "Puntaje promedio", value: data.promedio != null ? `${data.promedio.toFixed(1)} / 10` : "—", color: "#a78bfa" },
    { label: "Mejor puntaje", value: data.mejorPuntaje != null ? `${data.mejorPuntaje.toFixed(1)} / 10` : "—", color: "#22c55e" },
  ];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
      {stats.map((s) => (
        <div
          key={s.label}
          style={{
            padding: 16, borderRadius: 12,
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.06)",
          }}
        >
          <p style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</p>
          <p style={{ fontSize: 11, color: "#8b8fa3", marginTop: 4 }}>{s.label}</p>
        </div>
      ))}
    </div>
  );
}

// ─── Tab: Historial ───────────────────────────────────────────────────────────

function TabHistorial({ usuarioId }: { usuarioId: string }) {
  const [sesiones, setSesiones] = useState<{
    id: string; estado: string; puntaje_global: number | null;
    duracion_segundos: number | null; created_at: string;
    temas: { nombre: string; icono: string | null } | null;
  }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    createClient()
      .from("sesiones")
      .select("id, estado, puntaje_global, duracion_segundos, created_at, temas(nombre, icono)")
      .eq("usuario_id", usuarioId)
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data }) => { setSesiones((data as unknown as typeof sesiones) ?? []); setLoading(false); });
  }, [usuarioId]);

  if (loading)
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: "48px 0" }}>
        <div style={{ width: 24, height: 24, borderRadius: "50%", border: "2px solid #1e6deb", borderTopColor: "transparent", animation: "spin 0.8s linear infinite" }} />
      </div>
    );
  if (sesiones.length === 0)
    return <p style={{ color: "#6b6f82", fontSize: 13, textAlign: "center", padding: "32px 0" }}>Sin sesiones registradas</p>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {sesiones.map((s) => {
        const dur = s.duracion_segundos
          ? `${Math.floor(s.duracion_segundos / 60)}m ${s.duracion_segundos % 60}s`
          : "—";
        return (
          <div
            key={s.id}
            style={{
              display: "flex", alignItems: "center", gap: 12,
              padding: "12px 16px", borderRadius: 12,
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.05)",
            }}
          >
            <span style={{ fontSize: 20 }}>{s.temas?.icono ?? "💬"}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 13, fontWeight: 500, color: "#e8e9ed", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {s.temas?.nombre ?? "—"}
              </p>
              <p style={{ fontSize: 11, color: "#6b6f82" }}>
                {new Date(s.created_at).toLocaleDateString("es-CL", { day: "numeric", month: "short", year: "numeric" })} · {dur}
              </p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
              <span
                style={{
                  fontSize: 11, padding: "2px 8px", borderRadius: 999,
                  background: s.estado === "completada" ? "rgba(34,197,94,0.12)" : "rgba(107,111,130,0.1)",
                  color: s.estado === "completada" ? "#22c55e" : "#6b6f82",
                }}
              >
                {s.estado}
              </span>
              {s.puntaje_global != null && (
                <span style={{ fontWeight: 700, fontSize: 13, color: "#4d94ff" }}>
                  {Number(s.puntaje_global).toFixed(1)}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Tab: Editar ──────────────────────────────────────────────────────────────

function TabEditar({ u, programas, onSuccess }: { u: Usuario; programas: Programa[]; onSuccess: () => void }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        await actualizarLider(u.id, fd);
        onSuccess();
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Error al guardar");
      }
    });
  }

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "10px 14px", borderRadius: 12, fontSize: 13,
    background: "#0f1117", border: "1px solid rgba(255,255,255,0.08)",
    color: "#e8e9ed", outline: "none", boxSizing: "border-box",
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Nombre */}
      <div>
        <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "#e8e9ed", marginBottom: 6 }}>Nombre</label>
        <input
          name="nombre"
          defaultValue={u.nombre}
          required
          style={inputStyle}
          onFocus={(e) => (e.currentTarget.style.borderColor = "#1e6deb")}
          onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)")}
        />
      </div>

      {/* Estado */}
      <div>
        <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "#e8e9ed", marginBottom: 6 }}>Estado</label>
        <select
          name="activo"
          defaultValue={u.activo ? "true" : "false"}
          style={inputStyle}
        >
          <option value="true">Activo</option>
          <option value="false">Inactivo</option>
        </select>
      </div>

      {/* Programa */}
      <div>
        <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "#e8e9ed", marginBottom: 6 }}>
          Programa asignado
        </label>
        <select name="programa_id" style={inputStyle}>
          <option value="">— Sin programa —</option>
          {programas.map((p) => (
            <option key={p.id} value={p.id}>{p.nombre}</option>
          ))}
        </select>
      </div>

      {error && (
        <div
          style={{
            borderRadius: 10, padding: "10px 14px", fontSize: 13,
            background: "rgba(239,68,68,0.1)", color: "#ef4444",
            border: "1px solid rgba(239,68,68,0.2)",
          }}
        >
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        style={{
          width: "100%", padding: "12px", borderRadius: 12,
          fontWeight: 600, fontSize: 14,
          background: isPending ? "rgba(30,109,235,0.5)" : "#1e6deb",
          color: "#fff", border: "none",
          cursor: isPending ? "not-allowed" : "pointer",
        }}
      >
        {isPending ? "Guardando..." : "Guardar cambios"}
      </button>
    </form>
  );
}

// ─── Modal drawer ─────────────────────────────────────────────────────────────

const TABS = ["Resumen", "Analytics", "Historial", "Editar"] as const;
type Tab = typeof TABS[number];

function UsuarioModal({ usuario, programas, onClose }: { usuario: Usuario; programas: Programa[]; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>("Resumen");

  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 50,
        display: "flex", alignItems: "center", justifyContent: "flex-end",
        background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)",
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        style={{
          height: "100%", width: "100%", maxWidth: 512,
          background: "#12151f", borderLeft: "1px solid rgba(255,255,255,0.08)",
          display: "flex", flexDirection: "column",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "20px 24px", borderBottom: "1px solid rgba(255,255,255,0.06)",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 40, height: 40, borderRadius: "50%",
                background: "rgba(34,197,94,0.15)", color: "#22c55e",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 14, fontWeight: 700,
              }}
            >
              {initials(usuario.nombre)}
            </div>
            <div>
              <p style={{ fontWeight: 600, color: "#e8e9ed" }}>{usuario.nombre}</p>
              <p style={{ fontSize: 12, color: "#6b6f82" }}>{usuario.email}</p>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Link
              href={`/app/admin/usuarios/${usuario.id}`}
              style={{ fontSize: 12, padding: "5px 12px", borderRadius: 8, background: "rgba(30,109,235,0.12)", color: "#4d94ff", border: "1px solid rgba(30,109,235,0.25)", textDecoration: "none" }}
            >
              Ver perfil →
            </Link>
            <button
              onClick={onClose}
              style={{
                width: 32, height: 32, borderRadius: 8,
                display: "flex", alignItems: "center", justifyContent: "center",
                background: "rgba(255,255,255,0.06)", color: "#8b8fa3",
                border: "none", cursor: "pointer", fontSize: 16,
              }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div
          style={{
            display: "flex", flexShrink: 0,
            borderBottom: "1px solid rgba(255,255,255,0.06)",
          }}
        >
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                flex: 1, padding: "12px 4px", fontSize: 13, fontWeight: 500,
                color: tab === t ? "#4d94ff" : "#6b6f82",
                background: "none", border: "none", cursor: "pointer",
                borderBottom: tab === t ? "2px solid #1e6deb" : "2px solid transparent",
                transition: "all 0.15s",
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: "auto", padding: 24 }}>
          {tab === "Resumen" && <TabResumen u={usuario} />}
          {tab === "Analytics" && <TabAnalytics usuarioId={usuario.id} />}
          {tab === "Historial" && <TabHistorial usuarioId={usuario.id} />}
          {tab === "Editar" && <TabEditar u={usuario} programas={programas} onSuccess={onClose} />}
        </div>
      </div>
    </div>
  );
}

// ─── Tabla principal ──────────────────────────────────────────────────────────

export function LideresTableConModal({ usuarios, programas }: Props) {
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(0);
  const [seleccionado, setSeleccionado] = useState<Usuario | null>(null);

  const filtrados = useMemo(() => {
    const q = busqueda.toLowerCase();
    return q
      ? usuarios.filter((u) => u.nombre.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
      : usuarios;
  }, [usuarios, busqueda]);

  const totalPaginas = Math.ceil(filtrados.length / PAGE_SIZE);
  const paginados = filtrados.slice(pagina * PAGE_SIZE, (pagina + 1) * PAGE_SIZE);

  return (
    <>
      {/* Filtros */}
      <div style={{ display: "flex", gap: 12 }}>
        <input
          value={busqueda}
          onChange={(e) => { setBusqueda(e.target.value); setPagina(0); }}
          placeholder="Buscar por nombre o email..."
          style={{
            flex: 1, padding: "10px 16px", borderRadius: 12, fontSize: 13,
            background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.08)",
            color: "#e8e9ed", outline: "none",
          }}
          onFocus={(e) => (e.currentTarget.style.borderColor = "#1e6deb")}
          onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)")}
        />
      </div>

      {/* Contador */}
      <p style={{ fontSize: 12, color: "#6b6f82" }}>
        {filtrados.length} líder{filtrados.length !== 1 ? "es" : ""}
        {busqueda && " (filtrado)"}
      </p>

      {/* Tabla */}
      <div
        style={{
          borderRadius: 16, overflow: "hidden",
          background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "grid", gridTemplateColumns: "2.5fr 2fr auto",
            gap: 16, padding: "10px 20px",
            borderBottom: "1px solid rgba(255,255,255,0.06)",
            fontSize: 11, fontWeight: 600, color: "#6b6f82",
          }}
        >
          <span>Líder</span>
          <span>Email</span>
          <span>Estado</span>
        </div>

        {/* Filas */}
        <div style={{ borderTop: "none" }}>
          {paginados.length === 0 ? (
            <div style={{ padding: "48px 0", textAlign: "center" }}>
              <p style={{ fontSize: 13, color: "#6b6f82" }}>Sin resultados</p>
            </div>
          ) : (
            paginados.map((u) => (
              <button
                key={u.id}
                onClick={() => setSeleccionado(u)}
                style={{
                  width: "100%", display: "grid",
                  gridTemplateColumns: "2.5fr 2fr auto",
                  gap: 16, padding: "14px 20px",
                  alignItems: "center", textAlign: "left",
                  background: "transparent", border: "none", cursor: "pointer",
                  borderBottom: "1px solid rgba(255,255,255,0.04)",
                  transition: "background 0.12s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.02)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                  <Avatar nombre={u.nombre} />
                  <span style={{ fontSize: 14, fontWeight: 500, color: "#e8e9ed", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {u.nombre}
                  </span>
                </div>
                <span style={{ fontSize: 13, color: "#8b8fa3", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {u.email}
                </span>
                <EstadoBadge activo={u.activo} />
              </button>
            ))
          )}
        </div>
      </div>

      {/* Paginación */}
      {totalPaginas > 1 && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <p style={{ fontSize: 12, color: "#6b6f82" }}>
            Página {pagina + 1} de {totalPaginas}
          </p>
          <div style={{ display: "flex", gap: 8 }}>
            {[
              { label: "← Anterior", disabled: pagina === 0, fn: () => setPagina((p) => p - 1) },
              { label: "Siguiente →", disabled: pagina === totalPaginas - 1, fn: () => setPagina((p) => p + 1) },
            ].map((b) => (
              <button
                key={b.label}
                onClick={b.fn}
                disabled={b.disabled}
                style={{
                  padding: "6px 12px", borderRadius: 8, fontSize: 13, border: "none",
                  background: "rgba(255,255,255,0.06)",
                  color: b.disabled ? "#3a3f52" : "#8b8fa3",
                  cursor: b.disabled ? "not-allowed" : "pointer",
                }}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Modal */}
      {seleccionado && (
        <UsuarioModal
          usuario={seleccionado}
          programas={programas}
          onClose={() => setSeleccionado(null)}
        />
      )}
    </>
  );
}
