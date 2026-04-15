"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Tema } from "@/types";
import { EliminarTemaBtn } from "./EliminarTemaBtn";

interface Props {
  temas: Tema[];
}

export function TemasListClient({ temas }: Props) {
  const [busqueda, setBusqueda] = useState("");

  const temasFiltrados = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    if (!q) return temas;
    return temas.filter(
      (t) =>
        t.nombre.toLowerCase().includes(q) ||
        (t.descripcion ?? "").toLowerCase().includes(q) ||
        (t.categoria ?? "").toLowerCase().includes(q)
    );
  }, [temas, busqueda]);

  const grupos = useMemo(() => {
    const map = new Map<string, Tema[]>();
    for (const t of temasFiltrados) {
      const cat = t.categoria?.trim() || "Sin categoría";
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(t);
    }
    // Sort: named categories first (alphabetically), then "Sin categoría"
    const entries = [...map.entries()].sort(([a], [b]) => {
      if (a === "Sin categoría") return 1;
      if (b === "Sin categoría") return -1;
      return a.localeCompare(b);
    });
    return entries;
  }, [temasFiltrados]);

  return (
    <div className="space-y-6">
      {/* Search */}
      <div className="relative">
        <span
          className="absolute left-3 top-1/2 -translate-y-1/2 text-sm"
          style={{ color: "#4b5060" }}
        >
          🔍
        </span>
        <input
          type="text"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre, categoría o descripción…"
          className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm outline-none"
          style={{
            background: "#1a1f2e",
            border: "1px solid rgba(255,255,255,0.08)",
            color: "#e8e9ed",
          }}
          onFocus={(e) => (e.currentTarget.style.borderColor = "#1e6deb")}
          onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)")}
        />
        {busqueda && (
          <button
            onClick={() => setBusqueda("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs"
            style={{ color: "#4b5060" }}
          >
            ✕
          </button>
        )}
      </div>

      {temasFiltrados.length === 0 && (
        <div
          className="rounded-2xl p-10 text-center"
          style={{ background: "#1a1f2e", border: "1px dashed rgba(255,255,255,0.08)" }}
        >
          <p className="text-3xl mb-2">🔍</p>
          <p className="text-sm" style={{ color: "#8b8fa3" }}>
            No hay temas que coincidan con &ldquo;{busqueda}&rdquo;
          </p>
        </div>
      )}

      {grupos.map(([categoria, items]) => (
        <div key={categoria} className="space-y-3">
          {/* Categoria header */}
          <div className="flex items-center gap-3">
            <span
              className="text-xs font-bold uppercase tracking-widest px-2.5 py-1 rounded-lg"
              style={{
                background:
                  categoria === "Sin categoría"
                    ? "rgba(107,111,130,0.12)"
                    : "rgba(30,109,235,0.12)",
                color: categoria === "Sin categoría" ? "#4b5060" : "#4d94ff",
              }}
            >
              {categoria}
            </span>
            <span className="text-xs" style={{ color: "#4b5060" }}>
              {items.length} tema{items.length !== 1 ? "s" : ""}
            </span>
            <div
              className="flex-1 h-px"
              style={{ background: "rgba(255,255,255,0.05)" }}
            />
          </div>

          {/* Temas */}
          {items.map((tema) => (
            <div
              key={tema.id}
              className="rounded-2xl p-5"
              style={{
                background: "#1a1f2e",
                border: "1px solid rgba(255,255,255,0.06)",
              }}
            >
              <div className="flex items-start gap-4">
                {/* Icono */}
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0"
                  style={{ background: "rgba(30,109,235,0.15)" }}
                >
                  {tema.icono ?? "📚"}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold" style={{ color: "#e8e9ed" }}>
                    {tema.nombre}
                  </p>
                  {tema.descripcion && (
                    <p
                      className="text-sm mt-0.5 truncate"
                      style={{ color: "#8b8fa3" }}
                    >
                      {tema.descripcion}
                    </p>
                  )}

                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <span
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{
                        background: "rgba(77,148,255,0.15)",
                        color: "#4d94ff",
                      }}
                    >
                      {tema.criterios.length} criterio
                      {tema.criterios.length !== 1 ? "s" : ""}
                    </span>
                    <span
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{
                        background: "rgba(107,111,130,0.15)",
                        color: "#6b6f82",
                      }}
                    >
                      {tema.duracion_max_min} min máx
                    </span>
                    <span
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{
                        background: "rgba(107,111,130,0.08)",
                        color: "#6b6f82",
                      }}
                    >
                      Pesos: {tema.criterios.reduce((s, c) => s + c.peso, 0)}%
                    </span>
                  </div>

                  {/* Preview criterios */}
                  <div className="mt-3 space-y-1">
                    {tema.criterios.map((c, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div
                          className="h-1 rounded-full"
                          style={{
                            width: `${c.peso}%`,
                            maxWidth: "60%",
                            background: "#1e6deb",
                            opacity: 0.6,
                          }}
                        />
                        <span className="text-xs" style={{ color: "#6b6f82" }}>
                          {c.nombre} ({c.peso}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Acciones */}
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/app/superadmin/temas/${tema.id}/editar`}
                    className="text-xs px-3 py-1.5 rounded-lg transition-all"
                    style={{
                      background: "rgba(255,255,255,0.06)",
                      color: "#8b8fa3",
                    }}
                  >
                    Editar
                  </Link>
                  <EliminarTemaBtn id={tema.id} nombre={tema.nombre} />
                </div>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
