"use client";

import { useRef, useState, useTransition } from "react";
import { crearEmpresa } from "@/app/actions/empresas";

export function NuevaEmpresaBtn() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        await crearEmpresa(formData);
        setOpen(false);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Error al crear empresa");
      }
    });
  }

  return (
    <>
      <button
        onClick={() => { setOpen(true); setError(null); formRef.current?.reset(); }}
        className="px-4 py-2 rounded-lg text-sm font-medium"
        style={{ background: "#1e6deb", color: "#ffffff" }}
      >
        + Nueva empresa
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
          onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
        >
          <div
            className="w-full max-w-md rounded-2xl p-6 space-y-5"
            style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.1)" }}
          >
            <div>
              <h2 className="text-lg font-semibold" style={{ color: "#e8e9ed" }}>Nueva empresa</h2>
              <p className="text-sm mt-0.5" style={{ color: "#8b8fa3" }}>Completa los datos para registrar la empresa</p>
            </div>

            <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "#e8e9ed" }}>
                  Nombre <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  name="nombre"
                  required
                  placeholder="ej: Empresa Demo SpA"
                  className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: "#0f1117", border: "1px solid rgba(255,255,255,0.08)", color: "#e8e9ed" }}
                  onFocus={(e) => (e.currentTarget.style.borderColor = "#1e6deb")}
                  onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)")}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "#e8e9ed" }}>
                  Logo URL <span style={{ color: "#6b6f82" }}>(opcional)</span>
                </label>
                <input
                  name="logo_url"
                  type="url"
                  placeholder="https://..."
                  className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: "#0f1117", border: "1px solid rgba(255,255,255,0.08)", color: "#e8e9ed" }}
                  onFocus={(e) => (e.currentTarget.style.borderColor = "#1e6deb")}
                  onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)")}
                />
              </div>

              {error && (
                <div
                  className="rounded-xl px-4 py-3 text-sm"
                  style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.2)" }}
                >
                  {error}
                </div>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex-1 py-2.5 rounded-xl text-sm font-medium"
                  style={{ background: "rgba(255,255,255,0.06)", color: "#8b8fa3" }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex-1 py-2.5 rounded-xl text-sm font-medium"
                  style={{
                    background: isPending ? "rgba(30,109,235,0.5)" : "#1e6deb",
                    color: "#fff",
                    cursor: isPending ? "not-allowed" : "pointer",
                  }}
                >
                  {isPending ? "Creando..." : "Crear empresa"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
