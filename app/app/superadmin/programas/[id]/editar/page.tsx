import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { actualizarPrograma } from "@/app/actions/programas";
import Link from "next/link";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditarProgramaPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: programa } = await supabase
    .from("programas")
    .select("*, empresas(nombre)")
    .eq("id", id)
    .single();

  if (!programa) notFound();

  const actionConId = actualizarPrograma.bind(null, id);

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link href={`/app/superadmin/programas/${id}`} className="text-sm flex items-center gap-1 mb-4 w-fit" style={{ color: "#6b6f82" }}>
          ← Volver al programa
        </Link>
        <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>Editar programa</h1>
        <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>{programa.nombre}</p>
      </div>

      <form
        action={actionConId}
        className="rounded-2xl p-6 space-y-5"
        style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        <div className="space-y-1.5">
          <label className="text-sm font-medium" style={{ color: "#e8e9ed" }}>Empresa</label>
          <input
            readOnly
            value={(programa.empresas as { nombre: string } | null)?.nombre ?? ""}
            className="w-full px-4 py-2.5 rounded-xl text-sm"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", color: "#6b6f82" }}
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium" style={{ color: "#e8e9ed" }}>
            Nombre <span style={{ color: "#ef4444" }}>*</span>
          </label>
          <input
            name="nombre"
            required
            defaultValue={programa.nombre}
            className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
            style={{ background: "#0f1117", border: "1px solid rgba(255,255,255,0.08)", color: "#e8e9ed" }}
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium" style={{ color: "#e8e9ed" }}>Descripción</label>
          <textarea
            name="descripcion"
            rows={3}
            defaultValue={programa.descripcion ?? ""}
            className="w-full px-4 py-2.5 rounded-xl text-sm outline-none resize-none"
            style={{ background: "#0f1117", border: "1px solid rgba(255,255,255,0.08)", color: "#e8e9ed" }}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium" style={{ color: "#e8e9ed" }}>Duración (meses)</label>
            <input
              name="duracion_meses"
              type="number"
              min="1"
              max="24"
              defaultValue={programa.duracion_meses}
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
              defaultValue={programa.fecha_inicio}
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
              style={{ background: "#0f1117", border: "1px solid rgba(255,255,255,0.08)", color: "#e8e9ed" }}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium" style={{ color: "#e8e9ed" }}>Estado</label>
          <select
            name="activo"
            defaultValue={programa.activo ? "true" : "false"}
            className="w-full px-4 py-2.5 rounded-xl text-sm outline-none appearance-none"
            style={{ background: "#0f1117", border: "1px solid rgba(255,255,255,0.08)", color: "#e8e9ed" }}
          >
            <option value="true">Activo</option>
            <option value="false">Inactivo</option>
          </select>
        </div>

        <div className="flex items-center gap-3 justify-end pt-2">
          <Link
            href={`/app/superadmin/programas/${id}`}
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
            Guardar cambios
          </button>
        </div>
      </form>
    </div>
  );
}
