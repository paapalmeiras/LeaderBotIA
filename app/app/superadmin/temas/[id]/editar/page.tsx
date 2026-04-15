import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { TemaForm } from "@/components/temas/TemaForm";
import { actualizarTema } from "@/app/actions/temas";
import { Tema } from "@/types";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditarTemaPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: tema } = await supabase
    .from("temas")
    .select("*")
    .eq("id", id)
    .single<Tema>();

  if (!tema) notFound();

  // Bind el id al server action
  const actionConId = actualizarTema.bind(null, id);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <a
          href="/app/superadmin/temas"
          className="text-sm flex items-center gap-1 mb-4 w-fit"
          style={{ color: "#6b6f82" }}
        >
          ← Volver a temas
        </a>
        <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>
          Editar tema
        </h1>
        <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>
          {tema.nombre}
        </p>
      </div>

      <TemaForm action={actionConId} tema={tema} submitLabel="Guardar cambios" />
    </div>
  );
}
