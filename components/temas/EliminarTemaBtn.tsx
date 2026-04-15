"use client";

import { useState } from "react";
import { eliminarTema } from "@/app/actions/temas";
import { useRouter } from "next/navigation";

interface Props {
  id: string;
  nombre: string;
}

export function EliminarTemaBtn({ id, nombre }: Props) {
  const [confirmando, setConfirmando] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleEliminar = async () => {
    setLoading(true);
    setError(null);
    try {
      await eliminarTema(id);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al eliminar");
      setLoading(false);
      setConfirmando(false);
    }
  };

  if (confirmando) {
    return (
      <div className="flex items-center gap-2">
        {error && (
          <span className="text-xs" style={{ color: "#ef4444" }}>
            {error}
          </span>
        )}
        <span className="text-xs" style={{ color: "#8b8fa3" }}>
          ¿Confirmar?
        </span>
        <button
          onClick={handleEliminar}
          disabled={loading}
          className="text-xs px-3 py-1.5 rounded-lg"
          style={{ background: "rgba(239,68,68,0.15)", color: "#ef4444" }}
        >
          {loading ? "..." : "Sí, eliminar"}
        </button>
        <button
          onClick={() => setConfirmando(false)}
          className="text-xs px-3 py-1.5 rounded-lg"
          style={{ background: "rgba(255,255,255,0.06)", color: "#8b8fa3" }}
        >
          Cancelar
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setConfirmando(true)}
      className="text-xs px-3 py-1.5 rounded-lg transition-all"
      style={{ color: "#ef4444", background: "rgba(239,68,68,0.08)" }}
    >
      Eliminar
    </button>
  );
}
