import { createClient } from "@/lib/supabase/server";
import { crearPrograma } from "@/app/actions/programas";
import Link from "next/link";

export default async function NuevoProgramaPage() {
  const supabase = await createClient();
  const { data: empresas } = await supabase
    .from("empresas")
    .select("id, nombre")
    .eq("activa", true)
    .order("nombre");

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link href="/app/superadmin/programas" className="text-sm flex items-center gap-1 mb-4 w-fit" style={{ color: "#6b6f82" }}>
          ← Volver a programas
        </Link>
        <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>Nuevo programa</h1>
        <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>
          Crea un programa de desarrollo para una empresa
        </p>
      </div>

      <form
        action={crearPrograma}
        className="rounded-2xl p-6 space-y-5"
        style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        {/* Empresa */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium" style={{ color: "#e8e9ed" }}>
            Empresa <span style={{ color: "#ef4444" }}>*</span>
          </label>
          <select
            name="empresa_id"
            required
            className="w-full px-4 py-2.5 rounded-xl text-sm outline-none appearance-none"
            style={{ background: "#0f1117", border: "1px solid rgba(255,255,255,0.08)", color: "#e8e9ed" }}
          >
            <option value="">Selecciona una empresa</option>
            {empresas?.map((e) => (
              <option key={e.id} value={e.id}>{e.nombre}</option>
            ))}
          </select>
        </div>

        {/* Nombre */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium" style={{ color: "#e8e9ed" }}>
            Nombre del programa <span style={{ color: "#ef4444" }}>*</span>
          </label>
          <input
            name="nombre"
            required
            placeholder="ej: Programa Liderazgo 2026"
            className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
            style={{ background: "#0f1117", border: "1px solid rgba(255,255,255,0.08)", color: "#e8e9ed" }}
          />
        </div>

        {/* Descripción */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium" style={{ color: "#e8e9ed" }}>Descripción</label>
          <textarea
            name="descripcion"
            rows={3}
            placeholder="Descripción del programa..."
            className="w-full px-4 py-2.5 rounded-xl text-sm outline-none resize-none"
            style={{ background: "#0f1117", border: "1px solid rgba(255,255,255,0.08)", color: "#e8e9ed" }}
          />
        </div>

        {/* Duración + Fecha inicio */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium" style={{ color: "#e8e9ed" }}>
              Duración (meses)
            </label>
            <input
              name="duracion_meses"
              type="number"
              min="1"
              max="24"
              defaultValue="12"
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
              style={{ background: "#0f1117", border: "1px solid rgba(255,255,255,0.08)", color: "#e8e9ed" }}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium" style={{ color: "#e8e9ed" }}>
              Fecha de inicio <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <input
              name="fecha_inicio"
              type="date"
              required
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
              style={{ background: "#0f1117", border: "1px solid rgba(255,255,255,0.08)", color: "#e8e9ed" }}
            />
          </div>
        </div>

        <div className="flex items-center gap-3 justify-end pt-2">
          <Link
            href="/app/superadmin/programas"
            className="px-5 py-2.5 rounded-xl text-sm font-medium"
            style={{ background: "rgba(255,255,255,0.06)", color: "#8b8fa3" }}
          >
            Cancelar
          </Link>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl text-sm font-medium"
            style={{ background: "#1e6deb", color: "#ffffff" }}
          >
            Crear programa
          </button>
        </div>
      </form>
    </div>
  );
}
