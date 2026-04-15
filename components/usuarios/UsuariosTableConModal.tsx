"use client";

import { useState, useMemo, useTransition, useEffect } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { actualizarUsuario } from "@/app/actions/usuarios";

// ─── Types ────────────────────────────────────────────────────────────────────

type Rol = "superadmin" | "admin_empresa" | "lider";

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

interface Empresa { id: string; nombre: string; }
interface Programa { id: string; nombre: string; empresa_id: string; }

interface Props {
  usuarios: Usuario[];
  empresas: Empresa[];
  programas: Programa[];
}

// ─── Constantes ───────────────────────────────────────────────────────────────

const ROL_COLOR: Record<string, { bg: string; text: string }> = {
  superadmin: { bg: "rgba(167,139,250,0.15)", text: "#a78bfa" },
  admin_empresa: { bg: "rgba(77,148,255,0.15)", text: "#4d94ff" },
  lider: { bg: "rgba(34,197,94,0.15)", text: "#22c55e" },
};
const ROL_LABEL: Record<string, string> = {
  superadmin: "Superadmin",
  admin_empresa: "Admin",
  lider: "Líder",
};
const PAGE_SIZE = 20;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function initials(nombre: string) {
  return nombre.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}

function Avatar({ nombre, rol, size = 8 }: { nombre: string; rol: string; size?: number }) {
  const s = ROL_COLOR[rol] ?? { bg: "rgba(107,111,130,0.15)", text: "#6b6f82" };
  return (
    <div
      className={`w-${size} h-${size} rounded-full flex items-center justify-center font-semibold shrink-0`}
      style={{ background: s.bg, color: s.text, fontSize: size < 10 ? "10px" : "14px", width: size * 4, height: size * 4 }}
    >
      {initials(nombre)}
    </div>
  );
}

function RolBadge({ rol }: { rol: string }) {
  const s = ROL_COLOR[rol] ?? { bg: "rgba(107,111,130,0.15)", text: "#6b6f82" };
  return (
    <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: s.bg, color: s.text }}>
      {ROL_LABEL[rol] ?? rol}
    </span>
  );
}

function EstadoBadge({ activo }: { activo: boolean }) {
  return (
    <span
      className="text-xs px-2 py-0.5 rounded-full"
      style={{
        background: activo ? "rgba(34,197,94,0.12)" : "rgba(107,111,130,0.12)",
        color: activo ? "#22c55e" : "#6b6f82",
      }}
    >
      {activo ? "Activo" : "Inactivo"}
    </span>
  );
}

// ─── Tab: Resumen ─────────────────────────────────────────────────────────────

function TabResumen({ u, empresas }: { u: Usuario; empresas: Empresa[] }) {
  const empresa = empresas.find((e) => e.id === u.empresa_id);
  const campos = [
    { label: "Nombre", value: u.nombre },
    { label: "Email", value: u.email },
    { label: "Rol", value: <RolBadge rol={u.rol} /> },
    { label: "Empresa", value: empresa?.nombre ?? "—" },
    { label: "Estado", value: <EstadoBadge activo={u.activo} /> },
    {
      label: "Creado",
      value: new Date(u.created_at).toLocaleDateString("es-CL", {
        day: "numeric", month: "long", year: "numeric",
      }),
    },
  ];
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <Avatar nombre={u.nombre} rol={u.rol} size={14} />
        <div>
          <p className="text-xl font-bold" style={{ color: "#e8e9ed" }}>{u.nombre}</p>
          <p className="text-sm" style={{ color: "#8b8fa3" }}>{u.email}</p>
        </div>
      </div>
      <div
        className="rounded-2xl divide-y"
        style={{ background: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        {campos.map((c) => (
          <div key={c.label} className="flex items-center justify-between px-5 py-3">
            <span className="text-sm" style={{ color: "#6b6f82" }}>{c.label}</span>
            <span className="text-sm font-medium" style={{ color: "#e8e9ed" }}>{c.value}</span>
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
        supabase
          .from("sesiones")
          .select("puntaje_global, estado")
          .eq("usuario_id", usuarioId),
        supabase
          .from("progreso_mensual")
          .select("completado, mejor_puntaje")
          .eq("usuario_id", usuarioId),
      ]);

      const completadas = (sesiones ?? []).filter((s) => s.estado === "completada");
      const puntajes = completadas.map((s) => s.puntaje_global).filter((p) => p !== null) as number[];
      const promedio = puntajes.length ? puntajes.reduce((a, b) => a + b, 0) / puntajes.length : null;
      const mejorPuntaje = puntajes.length ? Math.max(...puntajes) : null;
      const temasCompletados = (progreso ?? []).filter((p) => p.completado).length;

      setData({
        totalSesiones: (sesiones ?? []).length,
        sesionesCompletadas: completadas.length,
        promedio,
        mejorPuntaje,
        temasCompletados,
      });
      setLoading(false);
    }
    load();
  }, [usuarioId]);

  if (loading) return <div className="flex justify-center py-12"><div className="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: "#1e6deb", borderTopColor: "transparent" }} /></div>;
  if (!data) return null;

  const stats = [
    { label: "Total sesiones", value: data.totalSesiones, color: "#4d94ff" },
    { label: "Completadas", value: data.sesionesCompletadas, color: "#22c55e" },
    { label: "Temas completados", value: data.temasCompletados, color: "#f59e0b" },
    { label: "Puntaje promedio", value: data.promedio != null ? `${data.promedio.toFixed(1)} / 10` : "—", color: "#a78bfa" },
    { label: "Mejor puntaje", value: data.mejorPuntaje != null ? `${data.mejorPuntaje.toFixed(1)} / 10` : "—", color: "#22c55e" },
  ];

  return (
    <div className="grid grid-cols-2 gap-3">
      {stats.map((s) => (
        <div
          key={s.label}
          className="rounded-xl p-4"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
        >
          <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
          <p className="text-xs mt-1" style={{ color: "#8b8fa3" }}>{s.label}</p>
        </div>
      ))}
    </div>
  );
}

// ─── Tab: Historial ───────────────────────────────────────────────────────────

function TabHistorial({ usuarioId }: { usuarioId: string }) {
  const [sesiones, setSesiones] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("sesiones")
      .select("id, estado, puntaje_global, duracion_segundos, created_at, temas(nombre, icono)")
      .eq("usuario_id", usuarioId)
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data }) => {
        setSesiones(data ?? []);
        setLoading(false);
      });
  }, [usuarioId]);

  if (loading) return <div className="flex justify-center py-12"><div className="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: "#1e6deb", borderTopColor: "transparent" }} /></div>;
  if (sesiones.length === 0) return <p className="text-sm text-center py-8" style={{ color: "#6b6f82" }}>Sin sesiones registradas</p>;

  return (
    <div className="space-y-2">
      {sesiones.map((s) => {
        const tema = s.temas as { nombre: string; icono: string | null } | null;
        const dur = s.duracion_segundos
          ? `${Math.floor(s.duracion_segundos / 60)}m ${s.duracion_segundos % 60}s`
          : "—";
        return (
          <div
            key={s.id}
            className="flex items-center gap-3 px-4 py-3 rounded-xl"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}
          >
            <span className="text-xl shrink-0">{tema?.icono ?? "💬"}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate" style={{ color: "#e8e9ed" }}>{tema?.nombre ?? "—"}</p>
              <p className="text-xs" style={{ color: "#6b6f82" }}>
                {new Date(s.created_at).toLocaleDateString("es-CL", { day: "numeric", month: "short", year: "numeric" })}
                {" · "}{dur}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span
                className="text-xs px-2 py-0.5 rounded-full"
                style={{
                  background: s.estado === "completada" ? "rgba(34,197,94,0.12)" : "rgba(107,111,130,0.1)",
                  color: s.estado === "completada" ? "#22c55e" : "#6b6f82",
                }}
              >
                {s.estado}
              </span>
              {s.puntaje_global != null && (
                <span className="font-bold text-sm" style={{ color: "#4d94ff" }}>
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

function TabEditar({
  u, empresas, programas, onSuccess,
}: {
  u: Usuario;
  empresas: Empresa[];
  programas: Programa[];
  onSuccess: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [empresaId, setEmpresaId] = useState(u.empresa_id ?? "");

  const programasFiltrados = empresaId
    ? programas.filter((p) => p.empresa_id === empresaId)
    : programas;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        await actualizarUsuario(u.id, fd);
        onSuccess();
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Error al guardar");
      }
    });
  }

  const inputStyle = {
    background: "#0f1117",
    border: "1px solid rgba(255,255,255,0.08)",
    color: "#e8e9ed",
  };
  const focusStyle = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) =>
    (e.currentTarget.style.borderColor = "#1e6deb");
  const blurStyle = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) =>
    (e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)");

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Nombre */}
      <div>
        <label className="block text-sm font-medium mb-1.5" style={{ color: "#e8e9ed" }}>Nombre</label>
        <input
          name="nombre"
          defaultValue={u.nombre}
          required
          className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
          style={inputStyle}
          onFocus={focusStyle}
          onBlur={blurStyle}
        />
      </div>

      {/* Rol + Estado */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1.5" style={{ color: "#e8e9ed" }}>Rol</label>
          <select
            name="rol"
            defaultValue={u.rol}
            className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
            style={inputStyle}
            onFocus={focusStyle}
            onBlur={blurStyle}
          >
            <option value="lider">Líder</option>
            <option value="admin_empresa">Admin empresa</option>
            <option value="superadmin">Superadmin</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5" style={{ color: "#e8e9ed" }}>Estado</label>
          <select
            name="activo"
            defaultValue={u.activo ? "true" : "false"}
            className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
            style={inputStyle}
            onFocus={focusStyle}
            onBlur={blurStyle}
          >
            <option value="true">Activo</option>
            <option value="false">Inactivo</option>
          </select>
        </div>
      </div>

      {/* Empresa */}
      <div>
        <label className="block text-sm font-medium mb-1.5" style={{ color: "#e8e9ed" }}>Empresa</label>
        <select
          name="empresa_id"
          value={empresaId}
          onChange={(e) => setEmpresaId(e.target.value)}
          className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
          style={inputStyle}
          onFocus={focusStyle}
          onBlur={blurStyle}
        >
          <option value="">— Sin empresa —</option>
          {empresas.map((e) => (
            <option key={e.id} value={e.id}>{e.nombre}</option>
          ))}
        </select>
      </div>

      {/* Programa */}
      <div>
        <label className="block text-sm font-medium mb-1.5" style={{ color: "#e8e9ed" }}>
          Programa asignado
        </label>
        <select
          name="programa_id"
          className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
          style={inputStyle}
          onFocus={focusStyle}
          onBlur={blurStyle}
        >
          <option value="">— Sin programa —</option>
          {programasFiltrados.map((p) => (
            <option key={p.id} value={p.id}>{p.nombre}</option>
          ))}
        </select>
        {empresaId === "" && (
          <p className="text-xs mt-1" style={{ color: "#6b6f82" }}>
            Selecciona una empresa para filtrar programas
          </p>
        )}
      </div>

      {error && (
        <div
          className="rounded-xl px-4 py-3 text-sm"
          style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.2)" }}
        >
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full py-3 rounded-xl font-medium text-sm"
        style={{
          background: isPending ? "rgba(30,109,235,0.5)" : "#1e6deb",
          color: "#fff",
          cursor: isPending ? "not-allowed" : "pointer",
        }}
      >
        {isPending ? "Guardando..." : "Guardar cambios"}
      </button>
    </form>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────

const TABS = ["Resumen", "Analytics", "Historial", "Editar"] as const;
type Tab = typeof TABS[number];

function UsuarioModal({
  usuario, empresas, programas, onClose,
}: {
  usuario: Usuario;
  empresas: Empresa[];
  programas: Programa[];
  onClose: () => void;
}) {
  const [tab, setTab] = useState<Tab>("Resumen");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end"
      style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="h-full w-full max-w-lg flex flex-col"
        style={{ background: "#12151f", borderLeft: "1px solid rgba(255,255,255,0.08)" }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-5 shrink-0"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
        >
          <div className="flex items-center gap-3">
            <Avatar nombre={usuario.nombre} rol={usuario.rol} size={10} />
            <div>
              <p className="font-semibold" style={{ color: "#e8e9ed" }}>{usuario.nombre}</p>
              <p className="text-xs" style={{ color: "#6b6f82" }}>{usuario.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/app/superadmin/usuarios/${usuario.id}`}
              className="text-xs px-3 py-1.5 rounded-lg"
              style={{ background: "rgba(30,109,235,0.12)", color: "#4d94ff", border: "1px solid rgba(30,109,235,0.25)", textDecoration: "none" }}
            >
              Ver perfil →
            </Link>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-lg"
              style={{ background: "rgba(255,255,255,0.06)", color: "#8b8fa3" }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div
          className="flex shrink-0"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
        >
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="flex-1 py-3 text-sm font-medium transition-all"
              style={{
                color: tab === t ? "#4d94ff" : "#6b6f82",
                borderBottom: tab === t ? "2px solid #1e6deb" : "2px solid transparent",
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === "Resumen" && <TabResumen u={usuario} empresas={empresas} />}
          {tab === "Analytics" && <TabAnalytics usuarioId={usuario.id} />}
          {tab === "Historial" && <TabHistorial usuarioId={usuario.id} />}
          {tab === "Editar" && (
            <TabEditar
              u={usuario}
              empresas={empresas}
              programas={programas}
              onSuccess={onClose}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Tabla principal ──────────────────────────────────────────────────────────

export function UsuariosTableConModal({ usuarios, empresas, programas }: Props) {
  const [busqueda, setBusqueda] = useState("");
  const [filtroEmpresa, setFiltroEmpresa] = useState("");
  const [filtroRol, setFiltroRol] = useState("");
  const [pagina, setPagina] = useState(0);
  const [seleccionado, setSeleccionado] = useState<Usuario | null>(null);

  // Filtrado
  const filtrados = useMemo(() => {
    const q = busqueda.toLowerCase();
    return usuarios.filter((u) => {
      if (q && !u.nombre.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
      if (filtroEmpresa && u.empresa_id !== filtroEmpresa) return false;
      if (filtroRol && u.rol !== filtroRol) return false;
      return true;
    });
  }, [usuarios, busqueda, filtroEmpresa, filtroRol]);

  // Paginación
  const totalPaginas = Math.ceil(filtrados.length / PAGE_SIZE);
  const paginados = filtrados.slice(pagina * PAGE_SIZE, (pagina + 1) * PAGE_SIZE);

  // Reset página al filtrar
  const setFiltro = (fn: () => void) => { fn(); setPagina(0); };

  const selectStyle = {
    background: "#1a1f2e",
    border: "1px solid rgba(255,255,255,0.08)",
    color: "#e8e9ed",
  };

  return (
    <>
      {/* Filtros */}
      <div className="flex gap-3 flex-wrap">
        <input
          value={busqueda}
          onChange={(e) => setFiltro(() => setBusqueda(e.target.value))}
          placeholder="Buscar por nombre o email..."
          className="flex-1 min-w-48 px-4 py-2.5 rounded-xl text-sm outline-none"
          style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.08)", color: "#e8e9ed" }}
          onFocus={(e) => (e.currentTarget.style.borderColor = "#1e6deb")}
          onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)")}
        />
        <select
          value={filtroEmpresa}
          onChange={(e) => setFiltro(() => setFiltroEmpresa(e.target.value))}
          className="px-3 py-2.5 rounded-xl text-sm outline-none"
          style={selectStyle}
        >
          <option value="">Todas las empresas</option>
          {empresas.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
        </select>
        <select
          value={filtroRol}
          onChange={(e) => setFiltro(() => setFiltroRol(e.target.value))}
          className="px-3 py-2.5 rounded-xl text-sm outline-none"
          style={selectStyle}
        >
          <option value="">Todos los roles</option>
          <option value="superadmin">Superadmin</option>
          <option value="admin_empresa">Admin empresa</option>
          <option value="lider">Líder</option>
        </select>
      </div>

      {/* Contador */}
      <p className="text-xs" style={{ color: "#6b6f82" }}>
        {filtrados.length} usuario{filtrados.length !== 1 ? "s" : ""}
        {(busqueda || filtroEmpresa || filtroRol) && " (filtrado)"}
      </p>

      {/* Tabla */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        {/* Header */}
        <div
          className="grid gap-4 px-5 py-3 text-xs font-medium"
          style={{
            color: "#6b6f82",
            borderBottom: "1px solid rgba(255,255,255,0.06)",
            gridTemplateColumns: "2.5fr 2fr 1.2fr 1.2fr auto",
          }}
        >
          <span>Usuario</span>
          <span>Email</span>
          <span>Rol</span>
          <span>Empresa</span>
          <span>Estado</span>
        </div>

        {/* Filas */}
        <div className="divide-y" style={{ borderColor: "rgba(255,255,255,0.04)" }}>
          {paginados.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm" style={{ color: "#6b6f82" }}>Sin resultados</p>
            </div>
          ) : (
            paginados.map((u) => (
              <button
                key={u.id}
                onClick={() => setSeleccionado(u)}
                className="w-full grid gap-4 px-5 py-3.5 text-left transition-all"
                style={{
                  gridTemplateColumns: "2.5fr 2fr 1.2fr 1.2fr auto",
                  alignItems: "center",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.02)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                {/* Avatar + nombre */}
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar nombre={u.nombre} rol={u.rol} size={8} />
                  <span className="text-sm font-medium truncate" style={{ color: "#e8e9ed" }}>{u.nombre}</span>
                </div>
                {/* Email */}
                <span className="text-sm truncate" style={{ color: "#8b8fa3" }}>{u.email}</span>
                {/* Rol */}
                <span><RolBadge rol={u.rol} /></span>
                {/* Empresa */}
                <span className="text-sm truncate" style={{ color: "#6b6f82" }}>
                  {u.empresas?.nombre ?? "—"}
                </span>
                {/* Estado */}
                <EstadoBadge activo={u.activo} />
              </button>
            ))
          )}
        </div>
      </div>

      {/* Paginación */}
      {totalPaginas > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs" style={{ color: "#6b6f82" }}>
            Página {pagina + 1} de {totalPaginas}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPagina((p) => Math.max(0, p - 1))}
              disabled={pagina === 0}
              className="px-3 py-1.5 rounded-lg text-sm"
              style={{
                background: "rgba(255,255,255,0.06)",
                color: pagina === 0 ? "#3a3f52" : "#8b8fa3",
                cursor: pagina === 0 ? "not-allowed" : "pointer",
              }}
            >
              ← Anterior
            </button>
            <button
              onClick={() => setPagina((p) => Math.min(totalPaginas - 1, p + 1))}
              disabled={pagina === totalPaginas - 1}
              className="px-3 py-1.5 rounded-lg text-sm"
              style={{
                background: "rgba(255,255,255,0.06)",
                color: pagina === totalPaginas - 1 ? "#3a3f52" : "#8b8fa3",
                cursor: pagina === totalPaginas - 1 ? "not-allowed" : "pointer",
              }}
            >
              Siguiente →
            </button>
          </div>
        </div>
      )}

      {/* Modal drawer */}
      {seleccionado && (
        <UsuarioModal
          usuario={seleccionado}
          empresas={empresas}
          programas={programas}
          onClose={() => setSeleccionado(null)}
        />
      )}
    </>
  );
}
