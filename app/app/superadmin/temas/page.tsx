import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Tema } from "@/types";
import { TemasListClient } from "@/components/temas/TemasListClient";

export default async function SuperadminTemas() {
  const supabase = await createClient();

  const { data: temas } = await supabase
    .from("temas")
    .select("*")
    .order("nombre");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>Temas</h1>
          <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>
            {temas?.length ?? 0} tema{(temas?.length ?? 0) !== 1 ? "s" : ""} disponibles
          </p>
        </div>
        <Link
          href="/app/superadmin/temas/nuevo"
          className="px-4 py-2 rounded-xl text-sm font-medium transition-all"
          style={{ background: "#1e6deb", color: "#ffffff" }}
        >
          + Nuevo tema
        </Link>
      </div>

      {(!temas || temas.length === 0) ? (
        <div
          className="rounded-2xl p-12 text-center"
          style={{ background: "#1a1f2e", border: "1px dashed rgba(255,255,255,0.1)" }}
        >
          <p className="text-4xl mb-3">📚</p>
          <p className="font-medium mb-1" style={{ color: "#e8e9ed" }}>Sin temas todavía</p>
          <p className="text-sm mb-5" style={{ color: "#8b8fa3" }}>
            Crea el primer tema con su desafío y criterios de evaluación
          </p>
          <Link
            href="/app/superadmin/temas/nuevo"
            className="inline-flex px-5 py-2.5 rounded-xl text-sm font-medium"
            style={{ background: "#1e6deb", color: "#ffffff" }}
          >
            Crear primer tema
          </Link>
        </div>
      ) : (
        <TemasListClient temas={temas as Tema[]} />
      )}
    </div>
  );
}
