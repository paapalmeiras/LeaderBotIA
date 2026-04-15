import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function SuperadminProgramas() {
  const supabase = await createClient();

  const { data: programas } = await supabase
    .from("programas")
    .select("*, empresas(nombre)")
    .order("nombre");

  // Para cada programa, contar temas asignados e inscritos activos
  const programasConStats = await Promise.all(
    (programas ?? []).map(async (p) => {
      const [{ count: temas }, { count: inscritos }] = await Promise.all([
        supabase.from("programa_temas").select("*", { count: "exact", head: true }).eq("programa_id", p.id),
        supabase.from("inscripciones").select("*", { count: "exact", head: true }).eq("programa_id", p.id).eq("estado", "activa"),
      ]);
      return { ...p, temas: temas ?? 0, inscritos: inscritos ?? 0 };
    })
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>Programas</h1>
          <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>
            {programasConStats.length} programa{programasConStats.length !== 1 ? "s" : ""} creados
          </p>
        </div>
        <Link
          href="/app/superadmin/programas/nuevo"
          className="px-4 py-2 rounded-xl text-sm font-medium"
          style={{ background: "#1e6deb", color: "#ffffff" }}
        >
          + Nuevo programa
        </Link>
      </div>

      {programasConStats.length === 0 && (
        <div
          className="rounded-2xl p-12 text-center"
          style={{ background: "#1a1f2e", border: "1px dashed rgba(255,255,255,0.1)" }}
        >
          <p className="text-4xl mb-3">📅</p>
          <p className="font-medium mb-1" style={{ color: "#e8e9ed" }}>Sin programas todavía</p>
          <p className="text-sm mb-5" style={{ color: "#8b8fa3" }}>
            Crea un programa y asigna temas por mes
          </p>
          <Link
            href="/app/superadmin/programas/nuevo"
            className="inline-flex px-5 py-2.5 rounded-xl text-sm font-medium"
            style={{ background: "#1e6deb", color: "#ffffff" }}
          >
            Crear programa
          </Link>
        </div>
      )}

      <div className="space-y-3">
        {programasConStats.map((p) => {
          const empresa = p.empresas as { nombre: string } | null;
          const progreso = p.duracion_meses > 0 ? (p.temas / p.duracion_meses) * 100 : 0;

          return (
            <Link
              key={p.id}
              href={`/app/superadmin/programas/${p.id}`}
              className="block rounded-2xl p-5 transition-all"
              style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold" style={{ color: "#e8e9ed" }}>{p.nombre}</p>
                    <span
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{
                        background: p.activo ? "rgba(34,197,94,0.15)" : "rgba(107,111,130,0.15)",
                        color: p.activo ? "#22c55e" : "#6b6f82",
                      }}
                    >
                      {p.activo ? "Activo" : "Inactivo"}
                    </span>
                  </div>
                  <p className="text-sm mt-0.5" style={{ color: "#8b8fa3" }}>
                    {empresa?.nombre} · inicio {new Date(p.fecha_inicio).toLocaleDateString("es-CL", { month: "long", year: "numeric" })}
                  </p>

                  {/* Barra de progreso de temas */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs" style={{ color: "#6b6f82" }}>
                        {p.temas} / {p.duracion_meses} temas asignados
                      </span>
                      <span className="text-xs" style={{ color: "#6b6f82" }}>
                        {p.inscritos} líder{p.inscritos !== 1 ? "es" : ""} activo{p.inscritos !== 1 ? "s" : ""}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${progreso}%`, background: progreso === 100 ? "#22c55e" : "#1e6deb" }}
                      />
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0 space-y-1">
                  <p className="text-xs" style={{ color: "#6b6f82" }}>
                    {p.duracion_meses} meses
                  </p>
                  <span
                    className="text-xs px-2 py-0.5 rounded-full block"
                    style={{ background: "rgba(77,148,255,0.15)", color: "#4d94ff" }}
                  >
                    Ver detalle →
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
