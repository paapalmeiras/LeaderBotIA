import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function AdminLideres() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: yo } = await supabase
    .from("usuarios")
    .select("empresa_id")
    .eq("id", user!.id)
    .single();

  const { data: lideres } = await supabase
    .from("usuarios")
    .select("*, inscripciones(estado, programas(nombre))")
    .eq("empresa_id", yo?.empresa_id)
    .eq("rol", "lider")
    .order("nombre");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>Líderes</h1>
        <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>
          {lideres?.length ?? 0} líder{(lideres?.length ?? 0) !== 1 ? "es" : ""} en tu empresa
        </p>
      </div>

      <div className="space-y-3">
        {lideres && lideres.length > 0 ? (
          lideres.map((lider) => {
            const inscripcion = (lider.inscripciones as { estado: string; programas: { nombre: string } | null }[] | null)?.[0];
            const initials = lider.nombre.split(" ").slice(0, 2).map((w: string) => w[0]).join("").toUpperCase();

            return (
              <Link
                key={lider.id}
                href={`/app/admin/lideres/${lider.id}`}
                className="flex items-center gap-4 rounded-xl p-5 transition-all"
                style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold shrink-0"
                  style={{ background: "rgba(30,109,235,0.2)", color: "#4d94ff" }}
                >
                  {initials}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium" style={{ color: "#e8e9ed" }}>{lider.nombre}</p>
                  <p className="text-sm" style={{ color: "#6b6f82" }}>{lider.email}</p>
                </div>
                {inscripcion && (
                  <div className="text-right shrink-0">
                    <p className="text-xs" style={{ color: "#8b8fa3" }}>
                      {inscripcion.programas?.nombre}
                    </p>
                    <span
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{
                        background: inscripcion.estado === "activa" ? "rgba(34,197,94,0.15)" : "rgba(107,111,130,0.15)",
                        color: inscripcion.estado === "activa" ? "#22c55e" : "#6b6f82",
                      }}
                    >
                      {inscripcion.estado}
                    </span>
                  </div>
                )}
              </Link>
            );
          })
        ) : (
          <div
            className="rounded-xl p-8 text-center"
            style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
          >
            <p style={{ color: "#8b8fa3" }}>No hay líderes en tu empresa todavía.</p>
          </div>
        )}
      </div>
    </div>
  );
}
