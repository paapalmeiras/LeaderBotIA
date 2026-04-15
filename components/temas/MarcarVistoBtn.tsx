"use client";

import { useState } from "react";
import { marcarContenidoVisto } from "@/app/actions/progreso";

interface Props {
  programaTemaId: string;
  temaId: string;
  visto: boolean;
}

export function MarcarVistoBtn({ programaTemaId, temaId, visto }: Props) {
  const [loading, setLoading] = useState(false);
  const [marcado, setMarcado] = useState(visto);

  if (marcado) {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm"
        style={{ background: "rgba(34,197,94,0.12)", color: "#22c55e" }}
      >
        ✓ Contenido leído
      </span>
    );
  }

  const handleClick = async () => {
    setLoading(true);
    await marcarContenidoVisto(programaTemaId, temaId);
    setMarcado(true);
    setLoading(false);
  };

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all"
      style={{
        background: "rgba(255,255,255,0.06)",
        color: "#8b8fa3",
        border: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      {loading ? "Guardando..." : "Marcar como leído"}
    </button>
  );
}
