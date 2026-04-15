import { createClient } from "@/lib/supabase/server";
import { AgregarUsuarioBtn } from "@/components/usuarios/AgregarUsuarioBtn";
import { UsuariosTableConModal } from "@/components/usuarios/UsuariosTableConModal";

export default async function SuperadminUsuarios() {
  const supabase = await createClient();

  const [{ data: usuarios }, { data: empresas }, { data: programas }] = await Promise.all([
    supabase
      .from("usuarios")
      .select("*, empresas(nombre)")
      .order("nombre"),
    supabase
      .from("empresas")
      .select("id, nombre")
      .eq("activa", true)
      .order("nombre"),
    supabase
      .from("programas")
      .select("id, nombre, empresa_id")
      .eq("activo", true)
      .order("nombre"),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>Usuarios</h1>
          <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>
            {usuarios?.length ?? 0} usuario{(usuarios?.length ?? 0) !== 1 ? "s" : ""} registrados
          </p>
        </div>
        <AgregarUsuarioBtn empresas={empresas ?? []} />
      </div>

      <UsuariosTableConModal
        usuarios={(usuarios ?? []).map((u) => ({
          ...u,
          empresas: (u.empresas as { nombre: string } | null),
        }))}
        empresas={empresas ?? []}
        programas={programas ?? []}
      />
    </div>
  );
}
