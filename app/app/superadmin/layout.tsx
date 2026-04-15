export const dynamic = "force-dynamic";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";

export default async function SuperadminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

  const { data: usuario } = await supabase
    .from("usuarios")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!usuario || usuario.rol !== "superadmin") redirect("/auth/login");

  return (
    <AppShell
      rol="superadmin"
      nombreUsuario={usuario.nombre}
      avatarUrl={usuario.avatar_url}
    >
      {children}
    </AppShell>
  );
}
