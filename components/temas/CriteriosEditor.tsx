"use client";

import { useState } from "react";
import { Criterio } from "@/types";

interface Props {
  initial?: Criterio[];
}

const criterioVacio = (): Criterio => ({
  nombre: "",
  descripcion: "",
  frases_ejemplo: [],
  peso: 33,
});

export function CriteriosEditor({ initial = [] }: Props) {
  const [criterios, setCriterios] = useState<Criterio[]>(
    initial.length > 0 ? initial : [criterioVacio()]
  );

  const agregar = () => setCriterios((prev) => [...prev, criterioVacio()]);

  const eliminar = (i: number) =>
    setCriterios((prev) => prev.filter((_, idx) => idx !== i));

  const actualizar = (i: number, field: keyof Criterio, value: string | number) =>
    setCriterios((prev) =>
      prev.map((c, idx) => (idx === i ? { ...c, [field]: value } : c))
    );

  const pesoTotal = criterios.reduce((sum, c) => sum + (Number(c.peso) || 0), 0);
  const pesoError = pesoTotal !== 100;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold" style={{ color: "#e8e9ed" }}>
          Criterios de evaluación
        </h3>
        <div className="flex items-center gap-3">
          <span
            className="text-xs px-2 py-0.5 rounded-full"
            style={{
              background: pesoError ? "rgba(239,68,68,0.15)" : "rgba(34,197,94,0.15)",
              color: pesoError ? "#ef4444" : "#22c55e",
            }}
          >
            Pesos: {pesoTotal}% {pesoError ? "(debe sumar 100%)" : "✓"}
          </span>
          <button
            type="button"
            onClick={agregar}
            className="text-xs px-3 py-1.5 rounded-lg font-medium transition-all"
            style={{ background: "rgba(30,109,235,0.15)", color: "#4d94ff", border: "1px solid rgba(30,109,235,0.25)" }}
          >
            + Agregar criterio
          </button>
        </div>
      </div>

      {criterios.map((c, i) => (
        <div
          key={i}
          className="rounded-xl p-5 space-y-4"
          style={{ background: "#0f1117", border: "1px solid rgba(255,255,255,0.08)" }}
        >
          {/* Header criterio */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium px-2 py-0.5 rounded-full" style={{ background: "rgba(77,148,255,0.15)", color: "#4d94ff" }}>
              Criterio {i + 1}
            </span>
            {criterios.length > 1 && (
              <button
                type="button"
                onClick={() => eliminar(i)}
                className="text-xs px-2 py-1 rounded-lg transition-all"
                style={{ color: "#ef4444", background: "rgba(239,68,68,0.1)" }}
              >
                Eliminar
              </button>
            )}
          </div>

          {/* Nombre */}
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2 space-y-1">
              <label className="text-xs font-medium" style={{ color: "#8b8fa3" }}>
                Nombre del criterio *
              </label>
              <input
                name="criterio_nombre"
                required
                value={c.nombre}
                onChange={(e) => actualizar(i, "nombre", e.target.value)}
                placeholder="ej: Apertura y clima"
                className="w-full px-3 py-2 rounded-lg text-sm outline-none"
                style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.08)", color: "#e8e9ed" }}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium" style={{ color: "#8b8fa3" }}>
                Peso (%) *
              </label>
              <input
                name="criterio_peso"
                type="number"
                min="1"
                max="100"
                required
                value={c.peso}
                onChange={(e) => actualizar(i, "peso", parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-lg text-sm outline-none"
                style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.08)", color: "#e8e9ed" }}
              />
            </div>
          </div>

          {/* Descripción */}
          <div className="space-y-1">
            <label className="text-xs font-medium" style={{ color: "#8b8fa3" }}>
              Descripción (qué observa este criterio) *
            </label>
            <textarea
              name="criterio_descripcion"
              required
              rows={3}
              value={c.descripcion}
              onChange={(e) => actualizar(i, "descripcion", e.target.value)}
              placeholder="El líder genera un espacio de confianza..."
              className="w-full px-3 py-2 rounded-lg text-sm outline-none resize-none"
              style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.08)", color: "#e8e9ed" }}
            />
          </div>

          {/* Frases ejemplo */}
          <div className="space-y-1">
            <label className="text-xs font-medium" style={{ color: "#8b8fa3" }}>
              Frases ejemplo (una por línea)
            </label>
            <textarea
              name="criterio_frases"
              rows={3}
              value={c.frases_ejemplo.join("\n")}
              onChange={(e) =>
                setCriterios((prev) =>
                  prev.map((cr, idx) =>
                    idx === i
                      ? {
                          ...cr,
                          frases_ejemplo: e.target.value
                            .split("\n")
                            .map((f) => f.trim())
                            .filter(Boolean),
                        }
                      : cr
                  )
                )
              }
              placeholder={"Quería que conversáramos...\nMe interesa saber cómo te sientes..."}
              className="w-full px-3 py-2 rounded-lg text-sm outline-none resize-none"
              style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.08)", color: "#e8e9ed" }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
