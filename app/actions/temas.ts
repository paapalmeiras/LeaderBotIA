"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Criterio } from "@/types";

// -------------------------------------------------------
// Helpers
// -------------------------------------------------------

async function requireSuperadmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: usuario } = await supabase
    .from("usuarios")
    .select("rol")
    .eq("id", user.id)
    .single();

  if (usuario?.rol !== "superadmin") redirect("/app/lider/dashboard");
  return supabase;
}

function parseCriterios(formData: FormData): Criterio[] {
  const nombres = formData.getAll("criterio_nombre") as string[];
  const descripciones = formData.getAll("criterio_descripcion") as string[];
  const pesos = formData.getAll("criterio_peso") as string[];
  const frases = formData.getAll("criterio_frases") as string[];

  return nombres.map((nombre, i) => ({
    nombre,
    descripcion: descripciones[i] ?? "",
    peso: parseInt(pesos[i] ?? "33", 10),
    frases_ejemplo: (frases[i] ?? "")
      .split("\n")
      .map((f) => f.trim())
      .filter(Boolean),
  }));
}

// -------------------------------------------------------
// Crear tema
// -------------------------------------------------------
export async function crearTema(formData: FormData) {
  const supabase = await requireSuperadmin();

  const criterios = parseCriterios(formData);

  const contenidoRaw = formData.get("contenido_teorico") as string;
  const contenido_teorico = contenidoRaw ? JSON.parse(contenidoRaw) : null;

  const { error } = await supabase.from("temas").insert({
    nombre: formData.get("nombre") as string,
    descripcion: formData.get("descripcion") as string || null,
    icono: formData.get("icono") as string || null,
    system_prompt: formData.get("system_prompt") as string,
    contexto_lider: formData.get("contexto_lider") as string || null,
    contenido_teorico,
    criterios,
    duracion_max_min: parseInt(formData.get("duracion_max_min") as string ?? "15", 10),
    categoria: formData.get("categoria") as string || null,
  });

  if (error) throw new Error(error.message);

  revalidatePath("/app/superadmin/temas");
  redirect("/app/superadmin/temas");
}

// -------------------------------------------------------
// Actualizar tema
// -------------------------------------------------------
export async function actualizarTema(id: string, formData: FormData) {
  const supabase = await requireSuperadmin();

  const criterios = parseCriterios(formData);

  const contenidoRaw = formData.get("contenido_teorico") as string;
  const contenido_teorico = contenidoRaw ? JSON.parse(contenidoRaw) : null;

  const { error } = await supabase.from("temas").update({
    nombre: formData.get("nombre") as string,
    descripcion: formData.get("descripcion") as string || null,
    icono: formData.get("icono") as string || null,
    system_prompt: formData.get("system_prompt") as string,
    contexto_lider: formData.get("contexto_lider") as string || null,
    contenido_teorico,
    criterios,
    duracion_max_min: parseInt(formData.get("duracion_max_min") as string ?? "15", 10),
    categoria: formData.get("categoria") as string || null,
  }).eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/app/superadmin/temas");
  redirect("/app/superadmin/temas");
}

// -------------------------------------------------------
// Eliminar tema
// -------------------------------------------------------
export async function eliminarTema(id: string) {
  const supabase = await requireSuperadmin();

  // Verificar que no esté en uso en ningún programa
  const { count } = await supabase
    .from("programa_temas")
    .select("*", { count: "exact", head: true })
    .eq("tema_id", id);

  if (count && count > 0) {
    throw new Error("Este tema está asignado a uno o más programas y no puede eliminarse.");
  }

  const { error } = await supabase.from("temas").delete().eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/app/superadmin/temas");
}
