import { createClient } from "@/lib/supabase/server";
import { NuevaEmpresaBtn } from "@/components/empresas/NuevaEmpresaBtn";
import { EmpresaCard } from "@/components/empresas/EmpresaCard";

export default async function SuperadminEmpresas() {
  const supabase = await createClient();

  const { data: empresas } = await supabase
    .from("empresas")
    .select("*")
    .order("nombre");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>Empresas</h1>
          <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>
            {empresas?.length ?? 0} empresa{(empresas?.length ?? 0) !== 1 ? "s" : ""} registradas
          </p>
        </div>
        <NuevaEmpresaBtn />
      </div>

      {(!empresas || empresas.length === 0) && (
        <div
          className="rounded-2xl p-12 text-center"
          style={{ background: "#1a1f2e", border: "1px dashed rgba(255,255,255,0.1)" }}
        >
          <p className="text-4xl mb-3">🏢</p>
          <p className="font-medium mb-1" style={{ color: "#e8e9ed" }}>Sin empresas todavía</p>
          <p className="text-sm" style={{ color: "#8b8fa3" }}>Crea la primera empresa para empezar.</p>
        </div>
      )}

      <div className="space-y-3">
        {empresas?.map((empresa) => (
          <EmpresaCard key={empresa.id} empresa={empresa} />
        ))}
      </div>
    </div>
  );
}
