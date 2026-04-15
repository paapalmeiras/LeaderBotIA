import { TemaForm } from "@/components/temas/TemaForm";
import { crearTema } from "@/app/actions/temas";

export default function NuevoTemaPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <a
          href="/app/superadmin/temas"
          className="text-sm flex items-center gap-1 mb-4 w-fit"
          style={{ color: "#6b6f82" }}
        >
          ← Volver a temas
        </a>
        <h1 className="text-2xl font-bold" style={{ color: "#e8e9ed" }}>
          Nuevo tema
        </h1>
        <p className="text-sm mt-1" style={{ color: "#8b8fa3" }}>
          Crea un nuevo tema con su desafío de roleplay y criterios de evaluación
        </p>
      </div>

      <TemaForm action={crearTema} submitLabel="Crear tema" />
    </div>
  );
}
