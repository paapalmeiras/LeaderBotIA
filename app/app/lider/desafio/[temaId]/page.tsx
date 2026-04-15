import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { Tema } from "@/types";
import { BriefingScreen } from "@/components/desafio/BriefingScreen";

interface Props {
  params: Promise<{ temaId: string }>;
}

export default async function DesafioPage({ params }: Props) {
  const { temaId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: tema } = await supabase
    .from("temas")
    .select("*")
    .eq("id", temaId)
    .single<Tema>();

  if (!tema) notFound();

  // Buscar programa_tema para el usuario
  const { data: inscripcion } = await supabase
    .from("inscripciones")
    .select("programa_id")
    .eq("usuario_id", user!.id)
    .eq("estado", "activa")
    .single();

  const { data: programaTema } = inscripcion
    ? await supabase
        .from("programa_temas")
        .select("id, fecha_desbloqueo")
        .eq("programa_id", inscripcion.programa_id)
        .eq("tema_id", temaId)
        .single()
    : { data: null };

  // Verificar desbloqueo
  if (programaTema?.fecha_desbloqueo) {
    const desbloqueado = new Date(programaTema.fecha_desbloqueo) <= new Date();
    if (!desbloqueado) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center space-y-3">
            <p className="text-4xl">🔒</p>
            <p className="font-semibold" style={{ color: "#e8e9ed" }}>
              Este desafío no está disponible aún
            </p>
            <p className="text-sm" style={{ color: "#8b8fa3" }}>
              Se desbloquea el{" "}
              {new Date(programaTema.fecha_desbloqueo).toLocaleDateString("es-CL", {
                day: "numeric", month: "long", year: "numeric",
              })}
            </p>
          </div>
        </div>
      );
    }
  }

  // Progreso previo
  const { data: progreso } = programaTema
    ? await supabase
        .from("progreso_mensual")
        .select("mejor_puntaje, intentos")
        .eq("usuario_id", user!.id)
        .eq("programa_tema_id", programaTema.id)
        .single()
    : { data: null };

  return (
    <div className="py-2">
      <BriefingScreen
        tema={tema}
        programaTemaId={programaTema?.id ?? null}
        mejorPuntaje={progreso?.mejor_puntaje ?? null}
        intentosPrevios={progreso?.intentos ?? 0}
        limiteMinutos={tema.duracion_max_min}
      />
    </div>
  );
}
