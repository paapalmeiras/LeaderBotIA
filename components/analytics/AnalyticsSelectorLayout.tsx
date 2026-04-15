"use client";

import { useState } from "react";
import { AnalyticsDashboard, AnalyticsDashboardProps } from "./AnalyticsDashboard";

export interface ProgramaConTemas {
  id: string;
  nombre: string;
  temas: { id: string; nombre: string; icono: string | null }[];
}

export interface TemaData {
  id: string;
  nombre: string;
  icono: string | null;
  criterios: { nombre: string; peso: number }[];
}

export interface SesionData {
  temaId: string;
  rows: AnalyticsDashboardProps["sesiones"];
}

interface Props {
  programas: ProgramaConTemas[];
  empresas: { id: string; nombre: string }[];
  temasMap: Record<string, TemaData>;
  sesionesMap: Record<string, AnalyticsDashboardProps["sesiones"]>;
  liderBasePath: string;
  initialProgramaId?: string | null;
}

export function AnalyticsSelectorLayout({
  programas,
  empresas,
  temasMap,
  sesionesMap,
  liderBasePath,
  initialProgramaId,
}: Props) {
  const [expandedPrograma, setExpandedPrograma] = useState<string | null>(
    initialProgramaId ?? (programas.length === 1 ? programas[0].id : null)
  );
  const [selectedTemaId, setSelectedTemaId] = useState<string | null>(null);

  const selectedTema = selectedTemaId ? temasMap[selectedTemaId] : null;
  const selectedSesiones = selectedTemaId ? (sesionesMap[selectedTemaId] ?? []) : [];

  return (
    <div style={{ display: "flex", gap: 0, height: "calc(100vh - 80px)", minHeight: 0 }}>
      {/* ── Left panel: selector ───────────────────────────────────────── */}
      <div
        style={{
          width: 260,
          flexShrink: 0,
          background: "#1a1f2e",
          border: "1px solid rgba(255,255,255,0.06)",
          borderRadius: 16,
          overflowY: "auto",
          padding: "16px 8px",
        }}
      >
        <p
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: "#4b5060",
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            padding: "0 8px 10px",
          }}
        >
          Programas y escenarios
        </p>

        {programas.length === 0 && (
          <p
            style={{
              fontSize: 13,
              color: "#6b6f82",
              textAlign: "center",
              padding: "20px 12px",
            }}
          >
            Sin programas activos
          </p>
        )}

        {programas.map((prog) => {
          const isOpen = expandedPrograma === prog.id;
          const hasSelected = prog.temas.some((t) => t.id === selectedTemaId);

          return (
            <div key={prog.id} style={{ marginBottom: 2 }}>
              {/* Programa toggle */}
              <button
                onClick={() => setExpandedPrograma(isOpen ? null : prog.id)}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "8px 10px",
                  borderRadius: 10,
                  border: "none",
                  cursor: "pointer",
                  background:
                    isOpen || hasSelected
                      ? "rgba(30,109,235,0.12)"
                      : "transparent",
                  color: isOpen || hasSelected ? "#4d94ff" : "#8b8fa3",
                  fontSize: 13,
                  fontWeight: isOpen || hasSelected ? 600 : 400,
                  textAlign: "left",
                  transition: "all 0.15s",
                }}
              >
                <span style={{ fontSize: 14 }}>📊</span>
                <span
                  style={{
                    flex: 1,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {prog.nombre}
                </span>
                <span
                  style={{
                    fontSize: 9,
                    color: "#4b5060",
                    transition: "transform 0.2s",
                    transform: isOpen ? "rotate(90deg)" : "rotate(0deg)",
                    display: "inline-block",
                  }}
                >
                  ▶
                </span>
              </button>

              {/* Temas */}
              {isOpen && (
                <div style={{ paddingLeft: 8, paddingBottom: 4 }}>
                  {prog.temas.length === 0 && (
                    <p
                      style={{
                        fontSize: 12,
                        color: "#4b5060",
                        padding: "4px 10px",
                      }}
                    >
                      Sin temas asignados
                    </p>
                  )}
                  {prog.temas.map((tema) => {
                    const active = tema.id === selectedTemaId;
                    return (
                      <button
                        key={tema.id}
                        onClick={() => setSelectedTemaId(tema.id)}
                        style={{
                          width: "100%",
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          padding: "7px 10px",
                          borderRadius: 8,
                          border: "none",
                          cursor: "pointer",
                          background: active
                            ? "rgba(30,109,235,0.2)"
                            : "transparent",
                          color: active ? "#4d94ff" : "#6b6f82",
                          fontSize: 12,
                          textAlign: "left",
                          borderLeft: `2px solid ${active ? "#4d94ff" : "rgba(255,255,255,0.06)"}`,
                          marginBottom: 2,
                          transition: "all 0.12s",
                          fontWeight: active ? 600 : 400,
                        }}
                      >
                        <span style={{ fontSize: 14 }}>{tema.icono ?? "📚"}</span>
                        <span
                          style={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            flex: 1,
                          }}
                        >
                          {tema.nombre}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Right panel: analytics ─────────────────────────────────────── */}
      <div style={{ flex: 1, minWidth: 0, overflowY: "auto", paddingLeft: 20 }}>
        {!selectedTema ? (
          <div
            style={{
              height: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
            }}
          >
            <span style={{ fontSize: 48 }}>📊</span>
            <p
              style={{
                fontSize: 16,
                fontWeight: 600,
                color: "#e8e9ed",
              }}
            >
              Selecciona un escenario
            </p>
            <p style={{ fontSize: 13, color: "#6b6f82" }}>
              Elige un programa y luego un tema para ver su analytics
            </p>
          </div>
        ) : (
          <AnalyticsDashboard
            escenario={selectedTema}
            sesiones={selectedSesiones}
            empresas={empresas}
            liderBasePath={liderBasePath}
          />
        )}
      </div>
    </div>
  );
}
