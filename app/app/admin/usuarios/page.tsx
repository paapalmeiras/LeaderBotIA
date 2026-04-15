import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { LideresTableConModal } from "@/components/usuarios/LideresTableConModal";

export default async function AdminUsuarios() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: yo } = await supabase
    .from("usuarios")
    .select("rol, empresa_id")
    .eq("id", user.id)
    .single();

  if (!yo || yo.rol !== "admin_empresa") redirect("/auth/login");

  const empresaId = yo.empresa_id as string;

  const [{ data: usuarios }, { data: programas }] = await Promise.all([
    supabase
      .from("usuarios")
      .select("*, empresas(nombre)")
      .eq("empresa_id", empresaId)
      .eq("rol", "lider")
      .order("nombre"),

    supabase
      .from("programas")
      .select("id, nombre")
      .eq("empresa_id", empresaId)
      .eq("activo", true)
      .order("nombre"),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>Líderes</h1>
        <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>
          {usuarios?.length ?? 0} líder{(usuarios?.length ?? 0) !== 1 ? "es" : ""} en tu empresa
        </p>
      </div>

      <LideresTableConModal
        usuarios={(usuarios ?? []).map((u) => ({
          ...u,
          empresas: (u.empresas as { nombre: string } | null),
        }))}
        programas={programas ?? []}
      />
    </div>
  );
}
