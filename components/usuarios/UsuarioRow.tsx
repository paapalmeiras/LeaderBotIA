"use client";

import { Rol } from "@/types";

const ROL_COLOR: Record<Rol, { bg: string; text: string }> = {
  superadmin: { bg: "rgba(167,139,250,0.15)", text: "#a78bfa" },
  admin_empresa: { bg: "rgba(77,148,255,0.15)", text: "#4d94ff" },
  lider: { bg: "rgba(34,197,94,0.15)", text: "#22c55e" },
};

const ROL_LABEL: Record<Rol, string> = {
  superadmin: "Superadmin",
  admin_empresa: "Admin",
  lider: "Líder",
};

interface Props {
  usuario: {
    id: string;
    nombre: string;
    email: string;
    rol: string;
    activo: boolean;
    empresas: { nombre: string } | null;
  };
}

export function UsuarioRow({ usuario: u }: Props) {
  const rolStyle = ROL_COLOR[u.rol as Rol] ?? { bg: "rgba(107,111,130,0.15)", text: "#6b6f82" };
  const initials = u.nombre.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const empresa = u.empresas?.nombre;

  return (
    <div
      className="grid grid-cols-[2fr_2fr_1fr_1fr_auto] gap-4 items-center px-5 py-3.5 transition-all"
      style={{ color: "#e8e9ed" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.02)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      {/* Avatar + nombre */}
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
          style={{ background: rolStyle.bg, color: rolStyle.text }}
        >
          {initials}
        </div>
        <span className="text-sm font-medium truncate">{u.nombre}</span>
      </div>

      {/* Email */}
      <span className="text-sm truncate" style={{ color: "#8b8fa3" }}>{u.email}</span>

      {/* Empresa */}
      <span className="text-sm truncate" style={{ color: "#6b6f82" }}>
        {empresa ?? <span style={{ color: "rgba(107,111,130,0.5)" }}>—</span>}
      </span>

      {/* Rol badge */}
      <span>
        <span
          className="text-xs px-2 py-0.5 rounded-full font-medium"
          style={{ background: rolStyle.bg, color: rolStyle.text }}
        >
          {ROL_LABEL[u.rol as Rol] ?? u.rol}
        </span>
      </span>

      {/* Estado */}
      <span
        className="text-xs px-2 py-0.5 rounded-full"
        style={{
          background: u.activo ? "rgba(34,197,94,0.12)" : "rgba(107,111,130,0.12)",
          color: u.activo ? "#22c55e" : "#6b6f82",
        }}
      >
        {u.activo ? "Activo" : "Inactivo"}
      </span>
    </div>
  );
}
