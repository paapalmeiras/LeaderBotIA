"use server";

import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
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

export async function crearUsuario(formData: FormData) {
  await requireSuperadmin();

  const nombre = (formData.get("nombre") as string).trim();
  const email = (formData.get("email") as string).trim().toLowerCase();
  const password = formData.get("password") as string;
  const rol = formData.get("rol") as string;
  const empresa_id = (formData.get("empresa_id") as string) || null;

  // Crear usuario en Supabase Auth usando el cliente admin (service role)
  const admin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  const { data: authData, error: authError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { nombre, rol },
  });

  if (authError) throw new Error(authError.message);

  // El trigger handle_new_user crea la fila en usuarios automáticamente,
  // pero puede tardar un instante — hacemos upsert para asegurarnos.
  const { error: dbError } = await admin.from("usuarios").upsert({
    id: authData.user.id,
    nombre,
    email,
    rol,
    empresa_id: empresa_id || null,
    activo: true,
  });

  if (dbError) throw new Error(dbError.message);

  revalidatePath("/app/superadmin/usuarios");
  redirect("/app/superadmin/usuarios");
}

export async function actualizarUsuario(usuarioId: string, formData: FormData) {
  const supabase = await requireSuperadmin();

  const nombre = (formData.get("nombre") as string).trim();
  const rol = formData.get("rol") as string;
  const empresa_id = (formData.get("empresa_id") as string) || null;
  const activo = formData.get("activo") === "true";
  const programa_id = (formData.get("programa_id") as string) || null;

  const { error } = await supabase
    .from("usuarios")
    .update({ nombre, rol, empresa_id, activo })
    .eq("id", usuarioId);

  if (error) throw new Error(error.message);

  // Gestionar inscripción al programa
  if (programa_id) {
    // Upsert inscripción activa
    await supabase.from("inscripciones").upsert(
      { usuario_id: usuarioId, programa_id, estado: "activa" },
      { onConflict: "usuario_id,programa_id" }
    );
    // Cancelar otras inscripciones activas del mismo usuario en programas distintos
    await supabase
      .from("inscripciones")
      .update({ estado: "cancelada" })
      .eq("usuario_id", usuarioId)
      .neq("programa_id", programa_id)
      .eq("estado", "activa");
  }

  revalidatePath("/app/superadmin/usuarios");
}

// Admin empresa: solo puede actualizar líderes de su misma empresa
export async function actualizarLider(liderUserId: string, formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: yo } = await supabase
    .from("usuarios")
    .select("rol, empresa_id")
    .eq("id", user.id)
    .single();
  if (!yo || yo.rol !== "admin_empresa") redirect("/app/lider/dashboard");

  // Verificar que el líder pertenece a la misma empresa
  const { data: lider } = await supabase
    .from("usuarios")
    .select("empresa_id, rol")
    .eq("id", liderUserId)
    .single();
  if (!lider || lider.empresa_id !== yo.empresa_id || lider.rol !== "lider") {
    throw new Error("No autorizado");
  }

  const nombre = (formData.get("nombre") as string).trim();
  const activo = formData.get("activo") === "true";
  const programa_id = (formData.get("programa_id") as string) || null;

  const { error } = await supabase
    .from("usuarios")
    .update({ nombre, activo })
    .eq("id", liderUserId);

  if (error) throw new Error(error.message);

  if (programa_id) {
    await supabase.from("inscripciones").upsert(
      { usuario_id: liderUserId, programa_id, estado: "activa" },
      { onConflict: "usuario_id,programa_id" }
    );
    await supabase
      .from("inscripciones")
      .update({ estado: "cancelada" })
      .eq("usuario_id", liderUserId)
      .neq("programa_id", programa_id)
      .eq("estado", "activa");
  }

  revalidatePath("/app/admin/usuarios");
}
