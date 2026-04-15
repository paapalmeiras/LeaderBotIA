"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function marcarContenidoVisto(programaTemaId: string, temaId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  await supabase
    .from("progreso_mensual")
    .upsert(
      {
        usuario_id: user.id,
        programa_tema_id: programaTemaId,
        contenido_visto: true,
      },
      { onConflict: "usuario_id,programa_tema_id" }
    );

  revalidatePath(`/app/lider/tema/${temaId}`);
  revalidatePath("/app/lider/dashboard");
}
