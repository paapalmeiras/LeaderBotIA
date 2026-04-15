export const dynamic = "force-dynamic";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

  const { data: usuario } = await supabase
    .from("usuarios")
    .select("*, empresas(nombre)")
    .eq("id", user.id)
    .single();

  if (!usuario || usuario.rol !== "admin_empresa") redirect("/auth/login");

  return (
    <AppShell
      rol="admin_empresa"
      nombreUsuario={usuario.nombre}
      nombreEmpresa={(usuario.empresas as { nombre: string } | null)?.nombre}
      avatarUrl={usuario.avatar_url}
    >
      {children}
    </AppShell>
  );
}
