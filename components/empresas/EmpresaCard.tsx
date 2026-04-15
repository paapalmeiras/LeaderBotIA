"use client";

import Link from "next/link";

interface Props {
  empresa: {
    id: string;
    nombre: string;
    logo_url: string | null;
    activa: boolean;
    created_at: string;
  };
}

export function EmpresaCard({ empresa }: Props) {
  return (
    <Link
      href={`/app/superadmin/empresas/${empresa.id}`}
      className="block rounded-xl p-5 flex items-center justify-between transition-all"
      style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(77,148,255,0.25)")}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.06)")}
    >
      <div className="flex items-center gap-4">
        {empresa.logo_url ? (
          <img
            src={empresa.logo_url}
            alt={empresa.nombre}
            className="w-10 h-10 rounded-xl object-contain"
            style={{ background: "rgba(255,255,255,0.05)", padding: "4px" }}
          />
        ) : (
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0"
            style={{ background: "rgba(30,109,235,0.2)", color: "#4d94ff" }}
          >
            {empresa.nombre[0].toUpperCase()}
          </div>
        )}
        <div>
          <p className="font-medium" style={{ color: "#e8e9ed" }}>{empresa.nombre}</p>
          <p className="text-xs mt-0.5" style={{ color: "#6b6f82" }}>
            Creada: {new Date(empresa.created_at).toLocaleDateString("es-CL")}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span
          className="text-xs px-2 py-0.5 rounded-full"
          style={{
            background: empresa.activa ? "rgba(34,197,94,0.15)" : "rgba(107,111,130,0.15)",
            color: empresa.activa ? "#22c55e" : "#6b6f82",
          }}
        >
          {empresa.activa ? "Activa" : "Inactiva"}
        </span>
        <span style={{ color: "#6b6f82", fontSize: "18px" }}>›</span>
      </div>
    </Link>
  );
}
