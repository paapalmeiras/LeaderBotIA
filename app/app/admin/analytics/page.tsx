import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { AnalyticsSelectorLayout } from "@/components/analytics/AnalyticsSelectorLayout";
import type { AnalyticsDashboardProps } from "@/components/analytics/AnalyticsDashboard";

export default async function AdminAnalyticsIndexPage() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  const { data: yo } = await supabase
    .from("usuarios")
    .select("rol, empresa_id")
    .eq("id", user!.id)
    .single();
  if (!yo || !["admin_empresa", "superadmin"].includes(yo.rol)) notFound();

  const empresaId = yo.empresa_id as string | null;

  // Fetch programas de esta empresa
  const { data: programasRaw } = empresaId
    ? await supabase
        .from("programas")
        .select(`
          id, nombre,
          programa_temas(
            tema_id, mes,
            temas(id, nombre, icono, criterios)
          )
        `)
        .eq("empresa_id", empresaId)
        .eq("activo", true)
        .order("nombre")
    : { data: [] };

  type PTRaw = {
    tema_id: string;
    mes: number;
    temas: { id: string; nombre: string; icono: string | null; criterios: { nombre: string; peso: number }[] } | null;
  };

  const programas = (programasRaw ?? []).map((p) => ({
    id: p.id as string,
    nombre: p.nombre as string,
    temas: ((p.programa_temas as unknown as PTRaw[]) ?? [])
      .sort((a, b) => a.mes - b.mes)
      .flatMap((pt) =>
        pt.temas ? [{ id: pt.temas.id, nombre: pt.temas.nombre, icono: pt.temas.icono }] : []
      ),
  }));

  const temasMap: Record<string, { id: string; nombre: string; icono: string | null; criterios: { nombre: string; peso: number }[] }> = {};
  for (const p of programasRaw ?? []) {
    for (const pt of (p.programa_temas as unknown as PTRaw[]) ?? []) {
      if (pt.temas && !temasMap[pt.temas.id]) {
        temasMap[pt.temas.id] = pt.temas;
      }
    }
  }

  const temaIds = Object.keys(temasMap);

  // Fetch sesiones scoped to this empresa's users
  const { data: sesiones } = temaIds.length
    ? await supabase
        .from("sesiones")
        .select(`
          id, usuario_id, tema_id, estado, puntaje_global, duracion_segundos,
          informe, feedback_criterios, created_at,
          usuarios!inner(nombre, email, rol, empresa_id, empresas(nombre))
        `)
        .in("tema_id", temaIds)
        .eq("usuarios.empresa_id", empresaId!)
        .order("created_at", { ascending: false })
    : { data: [] };

  type UsuarioJoin = {
    nombre: string;
    email: string;
    rol: string;
    empresa_id: string | null;
    empresas: { nombre: string } | null;
  };

  const sesionesMap: Record<string, AnalyticsDashboardProps["sesiones"]> = {};
  for (const s of sesiones ?? []) {
    const u = s.usuarios as unknown as UsuarioJoin;
    const row = {
      id: s.id as string,
      usuario_id: s.usuario_id as string,
      usuario_nombre: u.nombre,
      usuario_email: u.email,
      usuario_rol: u.rol,
      empresa_id: u.empresa_id,
      empresa_nombre: u.empresas?.nombre ?? null,
      created_at: s.created_at as string,
      duracion_segundos: s.duracion_segundos as number | null,
      estado: s.estado as string,
      puntaje_global: s.puntaje_global as number | null,
      informe: s.informe as AnalyticsDashboardProps["sesiones"][number]["informe"],
      feedback_criterios: s.feedback_criterios as AnalyticsDashboardProps["sesiones"][number]["feedback_criterios"],
    };
    const tid = s.tema_id as string;
    if (!sesionesMap[tid]) sesionesMap[tid] = [];
    sesionesMap[tid].push(row);
  }

  return (
    <AnalyticsSelectorLayout
      programas={programas}
      empresas={[]} // admin ya está scoped a su empresa, no necesita filtro de grupo
      temasMap={temasMap}
      sesionesMap={sesionesMap}
      liderBasePath="/app/admin/lideres"
    />
  );
}
