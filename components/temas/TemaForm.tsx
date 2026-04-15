"use client";

import { useActionState } from "react";
import { CriteriosEditor } from "./CriteriosEditor";
import { MaterialAdicionalEditor } from "./MaterialAdicionalEditor";
import { Tema } from "@/types";

interface Props {
  action: (formData: FormData) => Promise<void>;
  tema?: Tema;
  submitLabel?: string;
}

const ICONOS = ["💬", "📊", "🎯", "🤝", "💡", "🔥", "📈", "🧠", "⚡", "🌱"];

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-sm font-medium mb-1.5" style={{ color: "#e8e9ed" }}>
      {children}
      {required && <span style={{ color: "#ef4444" }}> *</span>}
    </label>
  );
}

function InputStyle({ style, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className="w-full px-4 py-2.5 rounded-xl text-sm outline-none transition-all"
      style={{
        background: "#0f1117",
        border: "1px solid rgba(255,255,255,0.08)",
        color: "#e8e9ed",
        ...style,
      }}
      onFocus={(e) => (e.currentTarget.style.borderColor = "#1e6deb")}
      onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)")}
      {...props}
    />
  );
}

function TextareaStyle({ style, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className="w-full px-4 py-2.5 rounded-xl text-sm outline-none transition-all resize-none font-mono"
      style={{
        background: "#0f1117",
        border: "1px solid rgba(255,255,255,0.08)",
        color: "#e8e9ed",
        ...style,
      }}
      onFocus={(e) => (e.currentTarget.style.borderColor = "#1e6deb")}
      onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)")}
      {...props}
    />
  );
}

export function TemaForm({ action, tema, submitLabel = "Crear tema" }: Props) {
  return (
    <form action={action} className="space-y-8">

      {/* Sección: Info básica */}
      <section
        className="rounded-2xl p-6 space-y-5"
        style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        <h2 className="font-semibold" style={{ color: "#e8e9ed" }}>Información básica</h2>

        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-2">
            <FieldLabel required>Nombre del tema</FieldLabel>
            <InputStyle
              name="nombre"
              required
              defaultValue={tema?.nombre}
              placeholder="ej: Feedback sobre rendimiento"
            />
          </div>
          <div>
            <FieldLabel>Duración máx (min)</FieldLabel>
            <InputStyle
              name="duracion_max_min"
              type="number"
              min="5"
              max="60"
              defaultValue={tema?.duracion_max_min ?? 15}
            />
          </div>
        </div>

        <div>
          <FieldLabel>Descripción</FieldLabel>
          <InputStyle
            name="descripcion"
            defaultValue={tema?.descripcion ?? ""}
            placeholder="Breve descripción del tema para el líder"
          />
        </div>

        <div>
          <FieldLabel>Categoría</FieldLabel>
          <InputStyle
            name="categoria"
            defaultValue={tema?.categoria ?? ""}
            placeholder="ej: Comunicación, Feedback, Gestión del equipo…"
          />
        </div>

        <div>
          <FieldLabel>Icono</FieldLabel>
          <div className="flex flex-wrap gap-2 mt-1">
            {ICONOS.map((icono) => (
              <label key={icono} className="cursor-pointer">
                <input
                  type="radio"
                  name="icono"
                  value={icono}
                  defaultChecked={tema?.icono === icono || (!tema?.icono && icono === "💬")}
                  className="sr-only"
                />
                <span
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-xl transition-all cursor-pointer select-none"
                  style={{ background: "rgba(255,255,255,0.06)" }}
                  onClick={(e) => {
                    const label = e.currentTarget.parentElement;
                    const input = label?.querySelector("input");
                    if (input) input.checked = true;
                    // Visual feedback
                    document.querySelectorAll("[data-icono]").forEach((el) => {
                      (el as HTMLElement).style.background = "rgba(255,255,255,0.06)";
                    });
                    (e.currentTarget as HTMLElement).dataset.selected = "true";
                    (e.currentTarget as HTMLElement).style.background = "rgba(30,109,235,0.3)";
                  }}
                  data-icono={icono}
                >
                  {icono}
                </span>
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* Sección: Configuración del desafío */}
      <section
        className="rounded-2xl p-6 space-y-5"
        style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        <div>
          <h2 className="font-semibold" style={{ color: "#e8e9ed" }}>Configuración del desafío</h2>
          <p className="text-xs mt-0.5" style={{ color: "#6b6f82" }}>
            Define la personalidad del liderado y el briefing que verá el líder
          </p>
        </div>

        <div>
          <FieldLabel required>System prompt del liderado (GPT-4o)</FieldLabel>
          <p className="text-xs mb-2" style={{ color: "#6b6f82" }}>
            Define la personalidad, contexto y comportamiento del liderado virtual
          </p>
          <TextareaStyle
            name="system_prompt"
            required
            rows={14}
            defaultValue={tema?.system_prompt}
            placeholder={"Eres [Nombre], un/a [rol] de [edad] años...\n\nPERSONALIDAD:\n- ...\n\nCOMPORTAMIENTO:\n- ..."}
          />
        </div>

        <div>
          <FieldLabel>Contexto para el líder (briefing pre-desafío)</FieldLabel>
          <p className="text-xs mb-2" style={{ color: "#6b6f82" }}>
            Texto que verá el líder antes de iniciar el roleplay
          </p>
          <TextareaStyle
            name="contexto_lider"
            rows={6}
            defaultValue={tema?.contexto_lider ?? ""}
            placeholder={"Vas a tener una conversación con [nombre]...\n\nTu objetivo es..."}
          />
        </div>
      </section>

      {/* Sección: Material adicional */}
      <section
        className="rounded-2xl p-6 space-y-5"
        style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        <div>
          <h2 className="font-semibold" style={{ color: "#e8e9ed" }}>Material adicional</h2>
          <p className="text-xs mt-0.5" style={{ color: "#6b6f82" }}>
            Links, lecturas o recursos de apoyo que el líder puede consultar antes del desafío
          </p>
        </div>
        <MaterialAdicionalEditor initial={tema?.contenido_teorico} />
      </section>

      {/* Sección: Criterios */}
      <section
        className="rounded-2xl p-6 space-y-5"
        style={{ background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        <div>
          <h2 className="font-semibold" style={{ color: "#e8e9ed" }}>Criterios de evaluación</h2>
          <p className="text-xs mt-0.5" style={{ color: "#6b6f82" }}>
            Los criterios se usan para que Claude Sonnet evalúe el desempeño del líder. Los pesos deben sumar 100%.
          </p>
        </div>
        <CriteriosEditor initial={tema?.criterios ?? []} />
      </section>

      {/* Botones */}
      <div className="flex items-center gap-3 justify-end">
        <a
          href="/app/superadmin/temas"
          className="px-5 py-2.5 rounded-xl text-sm font-medium transition-all"
          style={{ background: "rgba(255,255,255,0.06)", color: "#8b8fa3" }}
        >
          Cancelar
        </a>
        <button
          type="submit"
          className="px-6 py-2.5 rounded-xl text-sm font-medium transition-all"
          style={{ background: "#1e6deb", color: "#ffffff" }}
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
