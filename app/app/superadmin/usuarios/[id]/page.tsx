import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { UsuarioDetalle } from "@/components/usuarios/UsuarioDetalle";
import type { SesionDetalle } from "@/components/usuarios/UsuarioDetalle";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function SuperadminUsuarioDetallePage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  // Auth guard
  const { data: { user } } = await supabase.auth.getUser();
  const { data: yo } = await supabase.from("usuarios").select("rol").eq("id", user!.id).single();
  if (yo?.rol !== "superadmin") notFound();

  // Fetch usuario
  const { data: u } = await supabase
    .from("usuarios")
    .select("*, empresas(nombre)")
    .eq("id", id)
    .single();
  if (!u) notFound();

  // Inscripción activa
  const { data: inscripcion } = await supabase
    .from("inscripciones")
    .select("programa_id, programas(nombre)")
    .eq("usuario_id", id)
    .eq("estado", "activa")
    .maybeSingle();

  // Sesiones con informe completo
  const { data: sesionesRaw } = await supabase
    .from("sesiones")
    .select("id, created_at, duracion_segundos, estado, puntaje_global, informe, feedback_criterios, temas(nombre, icono)")
    .eq("usuario_id", id)
    .order("created_at", { ascending: false });

  type TemaJoin = { nombre: string; icono: string | null } | null;

  const sesiones: SesionDetalle[] = (sesionesRaw ?? []).map((s) => {
    const t = s.temas as unknown as TemaJoin;
    return {
      id: s.id as string,
      created_at: s.created_at as string,
      duracion_segundos: s.duracion_segundos as number | null,
      estado: s.estado as string,
      puntaje_global: s.puntaje_global as number | null,
      tema_nombre: t?.nombre ?? null,
      tema_icono: t?.icono ?? null,
      informe: s.informe as SesionDetalle["informe"],
      feedback_criterios: s.feedback_criterios as SesionDetalle["feedback_criterios"],
    };
  });

  // Listas para el formulario de edición
  const [{ data: empresas }, { data: programas }] = await Promise.all([
    supabase.from("empresas").select("id, nombre").eq("activa", true).order("nombre"),
    supabase.from("programas").select("id, nombre, empresa_id").eq("activo", true).order("nombre"),
  ]);

  const empresa = u.empresas as { nombre: string } | null;
  const insc = inscripcion as { programa_id: string; programas: { nombre: string } | null } | null;

  return (
    <UsuarioDetalle
      id={u.id}
      nombre={u.nombre}
      email={u.email}
      rol={u.rol}
      activo={u.activo}
      empresa_id={u.empresa_id}
      empresa_nombre={empresa?.nombre ?? null}
      created_at={u.created_at}
      programa_id={insc?.programa_id ?? null}
      programa_nombre={(insc?.programas as { nombre: string } | null)?.nombre ?? null}
      sesiones={sesiones}
      empresas={empresas ?? []}
      programas={(programas ?? []) as { id: string; nombre: string; empresa_id?: string }[]}
      mode="superadmin"
      backHref="/app/superadmin/usuarios"
    />
  );
}
