import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { Informe } from "@/types";
import { InformeView } from "@/components/desafio/InformeView";

interface Props {
  params: Promise<{ sesionId: string }>;
}

export default async function InformePage({ params }: Props) {
  const { sesionId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: sesion } = await supabase
    .from("sesiones")
    .select("id, estado, informe, duracion_segundos, tema_id, temas(nombre, icono)")
    .eq("id", sesionId)
    .eq("usuario_id", user!.id)
    .single();

  if (!sesion) notFound();

  // Solo se puede ver el informe de sesiones completadas
  if (sesion.estado !== "completada") notFound();

  const tema = sesion.temas as unknown as { nombre: string; icono: string | null } | null;

  return (
    <InformeView
      sesionId={sesionId}
      temaId={sesion.tema_id as string}
      temaNombre={tema?.nombre ?? "Desafío"}
      temaIcono={tema?.icono ?? null}
      duracionSegundos={sesion.duracion_segundos as number | null}
      informePrecargado={(sesion.informe as Informe | null) ?? null}
    />
  );
}
