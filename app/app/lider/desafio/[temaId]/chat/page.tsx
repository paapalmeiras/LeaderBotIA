import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { Tema } from "@/types";
import { ChatWindow } from "@/components/desafio/ChatWindow";

interface Props {
  params: Promise<{ temaId: string }>;
  searchParams: Promise<{ sesion?: string }>;
}

export default async function ChatPage({ params, searchParams }: Props) {
  const { temaId } = await params;
  const { sesion: sesionId } = await searchParams;

  if (!sesionId) redirect(`/app/lider/desafio/${temaId}`);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: sesion } = await supabase
    .from("sesiones")
    .select("id, estado, transcripcion")
    .eq("id", sesionId)
    .eq("usuario_id", user!.id)
    .single();

  if (!sesion) notFound();

  // Si ya estaba completada, ir al informe
  if (sesion.estado === "completada") {
    redirect(`/app/lider/informe/${sesionId}`);
  }

  const { data: tema } = await supabase
    .from("temas")
    .select("id, nombre, icono, duracion_max_min")
    .eq("id", temaId)
    .single<Pick<Tema, "id" | "nombre" | "icono" | "duracion_max_min">>();

  if (!tema) notFound();

  type MensajeTranscripcion = {
    rol: "lider" | "liderado";
    contenido: string;
    timestamp: string;
  };

  const mensajesIniciales = (sesion.transcripcion as MensajeTranscripcion[] | null) ?? [];

  return (
    <ChatWindow
      sesionId={sesionId}
      temaId={temaId}
      temaNombre={tema.nombre}
      temaIcono={tema.icono}
      limiteMinutos={tema.duracion_max_min}
      mensajesIniciales={mensajesIniciales}
    />
  );
}
