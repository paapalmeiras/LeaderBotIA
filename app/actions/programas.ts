"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function requireSuperadmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");
  const { data: u } = await supabase.from("usuarios").select("rol").eq("id", user.id).single();
  if (u?.rol !== "superadmin") redirect("/app/lider/dashboard");
  return supabase;
}

// -------------------------------------------------------
// Calcular fecha_desbloqueo para cada mes
// -------------------------------------------------------
function calcularFechaDesbloqueo(fechaInicio: string, mes: number): string {
  const fecha = new Date(fechaInicio);
  fecha.setMonth(fecha.getMonth() + mes - 1);
  return fecha.toISOString().split("T")[0];
}

// -------------------------------------------------------
// Crear programa
// -------------------------------------------------------
export async function crearPrograma(formData: FormData) {
  const supabase = await requireSuperadmin();

  const { data, error } = await supabase
    .from("programas")
    .insert({
      empresa_id: formData.get("empresa_id") as string,
      nombre: formData.get("nombre") as string,
      descripcion: formData.get("descripcion") as string || null,
      duracion_meses: parseInt(formData.get("duracion_meses") as string ?? "12", 10),
      fecha_inicio: formData.get("fecha_inicio") as string,
      activo: true,
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/app/superadmin/programas");
  redirect(`/app/superadmin/programas/${data.id}`);
}

// -------------------------------------------------------
// Actualizar programa
// -------------------------------------------------------
export async function actualizarPrograma(id: string, formData: FormData) {
  const supabase = await requireSuperadmin();

  const fechaInicio = formData.get("fecha_inicio") as string;

  const { error } = await supabase
    .from("programas")
    .update({
      nombre: formData.get("nombre") as string,
      descripcion: formData.get("descripcion") as string || null,
      duracion_meses: parseInt(formData.get("duracion_meses") as string ?? "12", 10),
      fecha_inicio: fechaInicio,
      activo: formData.get("activo") === "true",
    })
    .eq("id", id);

  if (error) throw new Error(error.message);

  // Recalcular fechas_desbloqueo de los temas del programa
  const { data: pt } = await supabase
    .from("programa_temas")
    .select("id, mes")
    .eq("programa_id", id);

  if (pt && pt.length > 0) {
    await Promise.all(
      pt.map((item) =>
        supabase
          .from("programa_temas")
          .update({ fecha_desbloqueo: calcularFechaDesbloqueo(fechaInicio, item.mes) })
          .eq("id", item.id)
      )
    );
  }

  revalidatePath("/app/superadmin/programas");
  revalidatePath(`/app/superadmin/programas/${id}`);
  redirect(`/app/superadmin/programas/${id}`);
}

// -------------------------------------------------------
// Eliminar programa
// -------------------------------------------------------
export async function eliminarPrograma(id: string) {
  const supabase = await requireSuperadmin();

  const { count } = await supabase
    .from("inscripciones")
    .select("*", { count: "exact", head: true })
    .eq("programa_id", id);

  if (count && count > 0) {
    throw new Error("Este programa tiene líderes inscritos. Desincríbelos primero.");
  }

  // Borrar programa_temas primero
  await supabase.from("programa_temas").delete().eq("programa_id", id);
  const { error } = await supabase.from("programas").delete().eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/app/superadmin/programas");
}

// -------------------------------------------------------
// Asignar tema a un mes del programa
// -------------------------------------------------------
export async function asignarTema(programaId: string, mes: number, temaId: string, fechaInicio: string) {
  const supabase = await requireSuperadmin();

  const fechaDesbloqueo = calcularFechaDesbloqueo(fechaInicio, mes);

  const { error } = await supabase
    .from("programa_temas")
    .upsert(
      {
        programa_id: programaId,
        tema_id: temaId,
        mes,
        fecha_desbloqueo: fechaDesbloqueo,
        activo: true,
      },
      { onConflict: "programa_id,mes" }
    );

  if (error) throw new Error(error.message);

  revalidatePath(`/app/superadmin/programas/${programaId}`);
}

// -------------------------------------------------------
// Remover tema de un mes del programa
// -------------------------------------------------------
export async function removerTema(programaId: string, mes: number) {
  const supabase = await requireSuperadmin();

  const { error } = await supabase
    .from("programa_temas")
    .delete()
    .eq("programa_id", programaId)
    .eq("mes", mes);

  if (error) throw new Error(error.message);

  revalidatePath(`/app/superadmin/programas/${programaId}`);
}

// -------------------------------------------------------
// Inscribir líder en programa
// -------------------------------------------------------
export async function inscribirLider(programaId: string, usuarioId: string) {
  const supabase = await requireSuperadmin();

  const { error } = await supabase
    .from("inscripciones")
    .upsert(
      { usuario_id: usuarioId, programa_id: programaId, estado: "activa" },
      { onConflict: "usuario_id,programa_id" }
    );

  if (error) throw new Error(error.message);

  revalidatePath(`/app/superadmin/programas/${programaId}`);
}

// -------------------------------------------------------
// Cambiar estado inscripción
// -------------------------------------------------------
export async function cambiarEstadoInscripcion(inscripcionId: string, estado: string, programaId: string) {
  const supabase = await requireSuperadmin();

  const { error } = await supabase
    .from("inscripciones")
    .update({ estado })
    .eq("id", inscripcionId);

  if (error) throw new Error(error.message);

  revalidatePath(`/app/superadmin/programas/${programaId}`);
}
