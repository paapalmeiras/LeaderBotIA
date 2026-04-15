import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { PlanesPanel } from "@/components/planes/PlanesPanel";
import type { PlanDB, EmpresaConPlan } from "@/types";

export const dynamic = "force-dynamic";

export default async function SuperadminPlanesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: yo } = await supabase
    .from("usuarios")
    .select("rol")
    .eq("id", user.id)
    .single();

  if (yo?.rol !== "superadmin") redirect("/auth/login");

  // ─── Planes ───────────────────────────────────────────────────────────────
  const { data: planes } = await supabase
    .from("planes")
    .select("*")
    .order("created_at");

  // ─── Empresas con plan ────────────────────────────────────────────────────
  const { data: empresas } = await supabase
    .from("empresas")
    .select(`
      id, nombre, activa,
      plan_id, tokens_totales_mes, tokens_usados_mes,
      override_activo, fecha_reset,
      planes(id, nombre, desafios_mes, mensajes_sesion, evaluaciones_hora, activo, created_at, updated_at)
    `)
    .order("nombre") as {
      data: (EmpresaConPlan & { planes: PlanDB | null })[] | null;
    };

  // ─── Contar líderes activos por empresa ───────────────────────────────────
  const { data: lideresPorEmpresa } = await supabase
    .from("usuarios")
    .select("empresa_id")
    .eq("rol", "lider")
    .eq("activo", true);

  const lideresMap: Record<string, number> = {};
  for (const u of lideresPorEmpresa ?? []) {
    if (u.empresa_id) {
      lideresMap[u.empresa_id] = (lideresMap[u.empresa_id] ?? 0) + 1;
    }
  }

  // ─── Combinar datos ───────────────────────────────────────────────────────
  const empresasConInfo = (empresas ?? []).map((emp) => ({
    ...emp,
    // Normalizar el join de planes (Supabase devuelve objeto, no array)
    plan: emp.planes ?? null,
    lideres_activos: lideresMap[emp.id] ?? 0,
    // created_at no existe en empresas, añadir valor placeholder
    created_at: (emp as unknown as { created_at?: string }).created_at ?? "",
    logo_url: (emp as unknown as { logo_url?: string }).logo_url ?? null,
  }));

  return (
    <div className="space-y-2">
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>
          Planes y límites
        </h1>
        <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>
          Configura planes globales, asigna planes a empresas y gestiona presupuestos de tokens.
        </p>
      </div>

      <PlanesPanel
        planes={(planes as PlanDB[]) ?? []}
        empresas={empresasConInfo}
      />
    </div>
  );
}
