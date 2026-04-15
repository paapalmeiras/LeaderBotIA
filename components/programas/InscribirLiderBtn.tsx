"use client";

import { useState } from "react";
import { inscribirLider, cambiarEstadoInscripcion } from "@/app/actions/programas";

interface Lider {
  id: string;
  nombre: string;
  email: string;
}

interface Inscripcion {
  id: string;
  usuario_id: string;
  estado: string;
  usuarios: { nombre: string; email: string } | null;
}

interface Props {
  programaId: string;
  lideresDisponibles: Lider[];
  inscripciones: Inscripcion[];
}

export function GestionInscripciones({ programaId, lideresDisponibles, inscripciones }: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);

  const handleInscribir = async (usuarioId: string) => {
    setLoading(usuarioId);
    await inscribirLider(programaId, usuarioId);
    setLoading(null);
    setOpen(false);
  };

  const handleCambiarEstado = async (inscripcionId: string, estado: string) => {
    setLoading(inscripcionId);
    await cambiarEstadoInscripcion(inscripcionId, estado, programaId);
    setLoading(null);
  };

  const estadoColor: Record<string, { bg: string; text: string }> = {
    activa: { bg: "rgba(34,197,94,0.15)", text: "#22c55e" },
    pausada: { bg: "rgba(245,158,11,0.15)", text: "#f59e0b" },
    completada: { bg: "rgba(77,148,255,0.15)", text: "#4d94ff" },
    cancelada: { bg: "rgba(107,111,130,0.15)", text: "#6b6f82" },
  };

  const inscritos = new Set(inscripciones.map((i) => i.usuario_id));
  const disponibles = lideresDisponibles.filter((l) => !inscritos.has(l.id));

  return (
    <div className="space-y-3">
      {/* Lista de inscritos */}
      {inscripciones.length === 0 ? (
        <p className="text-sm py-4 text-center" style={{ color: "#8b8fa3" }}>
          Sin líderes inscritos todavía
        </p>
      ) : (
        inscripciones.map((ins) => {
          const usuario = ins.usuarios;
          const colores = estadoColor[ins.estado] ?? estadoColor.cancelada;
          const initials = (usuario?.nombre ?? "?")
            .split(" ")
            .slice(0, 2)
            .map((w) => w[0])
            .join("")
            .toUpperCase();

          return (
            <div
              key={ins.id}
              className="flex items-center gap-3 p-3 rounded-xl"
              style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
            >
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                style={{ background: "rgba(30,109,235,0.2)", color: "#4d94ff" }}
              >
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate" style={{ color: "#e8e9ed" }}>
                  {usuario?.nombre ?? "—"}
                </p>
                <p className="text-xs truncate" style={{ color: "#6b6f82" }}>
                  {usuario?.email}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className="text-xs px-2 py-0.5 rounded-full"
                  style={{ background: colores.bg, color: colores.text }}
                >
                  {ins.estado}
                </span>
                {ins.estado === "activa" && (
                  <button
                    onClick={() => handleCambiarEstado(ins.id, "pausada")}
                    disabled={loading === ins.id}
                    className="text-xs px-2 py-1 rounded-lg"
                    style={{ color: "#6b6f82", background: "rgba(255,255,255,0.04)" }}
                  >
                    Pausar
                  </button>
                )}
                {ins.estado === "pausada" && (
                  <button
                    onClick={() => handleCambiarEstado(ins.id, "activa")}
                    disabled={loading === ins.id}
                    className="text-xs px-2 py-1 rounded-lg"
                    style={{ color: "#22c55e", background: "rgba(34,197,94,0.08)" }}
                  >
                    Reactivar
                  </button>
                )}
                {(ins.estado === "activa" || ins.estado === "pausada") && (
                  <button
                    onClick={() => handleCambiarEstado(ins.id, "cancelada")}
                    disabled={loading === ins.id}
                    className="text-xs px-2 py-1 rounded-lg"
                    style={{ color: "#ef4444", background: "rgba(239,68,68,0.08)" }}
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </div>
          );
        })
      )}

      {/* Botón agregar */}
      {disponibles.length > 0 && (
        <>
          <button
            onClick={() => setOpen(true)}
            className="w-full py-2.5 rounded-xl text-sm font-medium transition-all"
            style={{
              background: "transparent",
              border: "1px dashed rgba(30,109,235,0.3)",
              color: "#4d94ff",
            }}
          >
            + Inscribir líder
          </button>

          {open && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
              style={{ background: "rgba(0,0,0,0.6)" }}
              onClick={() => setOpen(false)}
            >
              <div
                className="rounded-2xl p-6 w-full max-w-md space-y-3 max-h-[70vh] overflow-y-auto"
                style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.1)" }}
                onClick={(e) => e.stopPropagation()}
              >
                <h3 className="font-semibold" style={{ color: "#e8e9ed" }}>
                  Inscribir líder
                </h3>
                <p className="text-xs" style={{ color: "#6b6f82" }}>
                  Líderes de la empresa disponibles para inscribir
                </p>
                <div className="space-y-2">
                  {disponibles.map((l) => {
                    const initials = l.nombre.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
                    return (
                      <button
                        key={l.id}
                        onClick={() => handleInscribir(l.id)}
                        disabled={loading === l.id}
                        className="w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}
                      >
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                          style={{ background: "rgba(30,109,235,0.2)", color: "#4d94ff" }}
                        >
                          {loading === l.id ? "..." : initials}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium" style={{ color: "#e8e9ed" }}>{l.nombre}</p>
                          <p className="text-xs" style={{ color: "#6b6f82" }}>{l.email}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => setOpen(false)}
                  className="w-full py-2 rounded-xl text-sm"
                  style={{ color: "#6b6f82" }}
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
