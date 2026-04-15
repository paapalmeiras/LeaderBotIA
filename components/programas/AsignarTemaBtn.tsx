"use client";

import { useState } from "react";
import { asignarTema, removerTema } from "@/app/actions/programas";
import { Tema } from "@/types";

interface Props {
  programaId: string;
  fechaInicio: string;
  mes: number;
  temaActual: { id: string; nombre: string; icono: string | null } | null;
  temas: Pick<Tema, "id" | "nombre" | "icono">[];
}

export function AsignarTemaBtn({ programaId, fechaInicio, mes, temaActual, temas }: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleAsignar = async (temaId: string) => {
    setLoading(true);
    await asignarTema(programaId, mes, temaId, fechaInicio);
    setLoading(false);
    setOpen(false);
  };

  const handleRemover = async () => {
    setLoading(true);
    await removerTema(programaId, mes);
    setLoading(false);
  };

  if (temaActual) {
    return (
      <div className="flex items-center gap-2">
        <button
          onClick={() => setOpen(true)}
          disabled={loading}
          className="text-xs px-3 py-1.5 rounded-lg transition-all"
          style={{ background: "rgba(255,255,255,0.06)", color: "#8b8fa3" }}
        >
          Cambiar
        </button>
        <button
          onClick={handleRemover}
          disabled={loading}
          className="text-xs px-3 py-1.5 rounded-lg transition-all"
          style={{ background: "rgba(239,68,68,0.08)", color: "#ef4444" }}
        >
          {loading ? "..." : "Quitar"}
        </button>
        {open && (
          <SelectorTema
            temas={temas}
            onSelect={handleAsignar}
            onClose={() => setOpen(false)}
            loading={loading}
          />
        )}
      </div>
    );
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        disabled={loading}
        className="text-xs px-3 py-1.5 rounded-lg transition-all"
        style={{ background: "rgba(30,109,235,0.12)", color: "#4d94ff", border: "1px solid rgba(30,109,235,0.2)" }}
      >
        + Asignar tema
      </button>
      {open && (
        <SelectorTema
          temas={temas}
          onSelect={handleAsignar}
          onClose={() => setOpen(false)}
          loading={loading}
        />
      )}
    </>
  );
}

function SelectorTema({
  temas,
  onSelect,
  onClose,
  loading,
}: {
  temas: Pick<Tema, "id" | "nombre" | "icono">[];
  onSelect: (id: string) => void;
  onClose: () => void;
  loading: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.6)" }}
      onClick={onClose}
    >
      <div
        className="rounded-2xl p-6 w-full max-w-md space-y-3 max-h-[70vh] overflow-y-auto"
        style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.1)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-semibold" style={{ color: "#e8e9ed" }}>Selecciona un tema</h3>
        {temas.length === 0 && (
          <p className="text-sm" style={{ color: "#8b8fa3" }}>
            No hay temas disponibles. Crea uno primero.
          </p>
        )}
        <div className="space-y-2">
          {temas.map((t) => (
            <button
              key={t.id}
              onClick={() => onSelect(t.id)}
              disabled={loading}
              className="w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}
            >
              <span className="text-xl">{t.icono ?? "📚"}</span>
              <span className="text-sm font-medium" style={{ color: "#e8e9ed" }}>{t.nombre}</span>
            </button>
          ))}
        </div>
        <button
          onClick={onClose}
          className="w-full py-2 rounded-xl text-sm"
          style={{ color: "#6b6f82" }}
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
