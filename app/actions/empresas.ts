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

export async function crearEmpresa(formData: FormData) {
  const supabase = await requireSuperadmin();

  const { error } = await supabase.from("empresas").insert({
    nombre: (formData.get("nombre") as string).trim(),
    logo_url: (formData.get("logo_url") as string)?.trim() || null,
    activa: true,
  });

  if (error) throw new Error(error.message);

  revalidatePath("/app/superadmin/empresas");
  redirect("/app/superadmin/empresas");
}
