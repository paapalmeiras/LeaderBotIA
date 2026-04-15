export const dynamic = "force-dynamic";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import LandingPage from "@/components/landing/LandingPage";

const ROL_REDIRECT = {
  superadmin: "/app/superadmin/dashboard",
  admin_empresa: "/app/admin/dashboard",
  lider: "/app/lider/dashboard",
} as const;

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // No session → show landing page
  if (!user) return <LandingPage />;

  // Session → redirect to role dashboard
  const { data: usuario } = await supabase
    .from("usuarios")
    .select("rol")
    .eq("id", user.id)
    .single();

  if (usuario?.rol && usuario.rol in ROL_REDIRECT) {
    redirect(ROL_REDIRECT[usuario.rol as keyof typeof ROL_REDIRECT]);
  }

  redirect("/auth/login");
}
