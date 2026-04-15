"use client";

import { useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { ContenidoTeorico, SeccionContenido } from "@/types";

interface Props {
  initial?: ContenidoTeorico | null;
}

interface SeccionState extends SeccionContenido {
  uploading?: boolean;
  error?: string;
}

export function MaterialAdicionalEditor({ initial }: Props) {
  const [secciones, setSecciones] = useState<SeccionState[]>(
    (initial?.secciones ?? []).map((s) => ({ ...s }))
  );
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  function actualizarTitulo(i: number, titulo: string) {
    setSecciones((prev) => prev.map((s, idx) => (idx === i ? { ...s, titulo } : s)));
  }

  function eliminar(i: number) {
    setSecciones((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function handleFile(i: number, file: File) {
    if (file.type !== "application/pdf") {
      setSecciones((prev) =>
        prev.map((s, idx) => idx === i ? { ...s, error: "Solo se permiten archivos PDF" } : s)
      );
      return;
    }

    setSecciones((prev) =>
      prev.map((s, idx) => idx === i ? { ...s, uploading: true, error: undefined } : s)
    );

    const supabase = createClient();
    const ext = file.name.split(".").pop();
    const path = `contenido/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("temas-contenido")
      .upload(path, file, { contentType: "application/pdf", upsert: false });

    if (uploadError) {
      setSecciones((prev) =>
        prev.map((s, idx) => idx === i ? { ...s, uploading: false, error: uploadError.message } : s)
      );
      return;
    }

    const { data } = supabase.storage.from("temas-contenido").getPublicUrl(path);

    setSecciones((prev) =>
      prev.map((s, idx) =>
        idx === i
          ? { ...s, uploading: false, url: data.publicUrl, nombre_archivo: file.name, error: undefined }
          : s
      )
    );
  }

  function agregarSlot() {
    setSecciones((prev) => [
      ...prev,
      { titulo: "", tipo: "pdf", url: "", nombre_archivo: "" },
    ]);
  }

  // Solo serializar las secciones con URL completada
  const serializable: SeccionContenido[] = secciones
    .filter((s) => s.url)
    .map(({ titulo, tipo, url, nombre_archivo }) => ({ titulo, tipo, url, nombre_archivo }));

  const json = JSON.stringify({ secciones: serializable });

  return (
    <div className="space-y-4">
      <input type="hidden" name="contenido_teorico" value={json} />

      {secciones.length === 0 && (
        <p className="text-sm italic" style={{ color: "#6b6f82" }}>
          Sin PDFs cargados. Agrega los documentos que el líder debe revisar antes del ejercicio.
        </p>
      )}

      {secciones.map((s, i) => (
        <div
          key={i}
          className="rounded-xl p-4 space-y-3"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}
        >
          {/* Título */}
          <div className="flex items-center gap-2">
            <input
              value={s.titulo}
              onChange={(e) => actualizarTitulo(i, e.target.value)}
              placeholder="Título del documento (ej: Guía de feedback)"
              className="flex-1 px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0f1117", border: "1px solid rgba(255,255,255,0.08)", color: "#e8e9ed" }}
              onFocus={(e) => (e.currentTarget.style.borderColor = "#1e6deb")}
              onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)")}
            />
            <button
              type="button"
              onClick={() => eliminar(i)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-sm"
              style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}
            >
              ✕
            </button>
          </div>

          {/* Zona de upload / estado */}
          {s.url ? (
            /* PDF ya cargado */
            <div
              className="flex items-center gap-3 px-4 py-3 rounded-xl"
              style={{ background: "rgba(30,109,235,0.08)", border: "1px solid rgba(30,109,235,0.2)" }}
            >
              <span className="text-2xl">📄</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate" style={{ color: "#e8e9ed" }}>{s.nombre_archivo}</p>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs"
                  style={{ color: "#4d94ff" }}
                >
                  Ver PDF →
                </a>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSecciones((prev) =>
                    prev.map((sec, idx) => idx === i ? { ...sec, url: "", nombre_archivo: "" } : sec)
                  );
                  if (inputRefs.current[i]) inputRefs.current[i]!.value = "";
                }}
                className="text-xs px-2 py-1 rounded-lg"
                style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}
              >
                Reemplazar
              </button>
            </div>
          ) : s.uploading ? (
            /* Subiendo */
            <div
              className="flex items-center gap-3 px-4 py-3 rounded-xl"
              style={{ background: "rgba(255,255,255,0.03)", border: "1px dashed rgba(255,255,255,0.1)" }}
            >
              <div
                className="w-5 h-5 rounded-full border-2 border-t-transparent animate-spin"
                style={{ borderColor: "#1e6deb", borderTopColor: "transparent" }}
              />
              <p className="text-sm" style={{ color: "#8b8fa3" }}>Subiendo PDF...</p>
            </div>
          ) : (
            /* Zona de drop/click */
            <label
              className="flex flex-col items-center gap-2 px-4 py-6 rounded-xl cursor-pointer transition-all"
              style={{ background: "rgba(255,255,255,0.02)", border: "2px dashed rgba(255,255,255,0.1)" }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(30,109,235,0.4)")}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)")}
              onDragOver={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = "rgba(30,109,235,0.5)"; }}
              onDragLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)")}
              onDrop={(e) => {
                e.preventDefault();
                e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)";
                const file = e.dataTransfer.files[0];
                if (file) handleFile(i, file);
              }}
            >
              <span className="text-3xl">📄</span>
              <p className="text-sm" style={{ color: "#8b8fa3" }}>
                Arrastra un PDF o <span style={{ color: "#4d94ff" }}>haz clic para seleccionar</span>
              </p>
              <p className="text-xs" style={{ color: "#6b6f82" }}>Solo archivos .pdf</p>
              <input
                ref={(el) => { inputRefs.current[i] = el; }}
                type="file"
                accept="application/pdf"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(i, file);
                }}
              />
            </label>
          )}

          {s.error && (
            <p className="text-xs" style={{ color: "#ef4444" }}>{s.error}</p>
          )}
        </div>
      ))}

      <button
        type="button"
        onClick={agregarSlot}
        className="text-sm px-4 py-2 rounded-lg"
        style={{ background: "rgba(255,255,255,0.06)", color: "#8b8fa3" }}
      >
        + Agregar PDF
      </button>
    </div>
  );
}
