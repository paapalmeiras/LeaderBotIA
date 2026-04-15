import { createClient } from "@/lib/supabase/server";
import { checkRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { checkEmpresaTokens, checkEvalHoraLimit, registrarTokens } from "@/lib/tokens";
import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY ?? "sk-ant-placeholder",
});

// ── Tipos internos ────────────────────────────────────────────────────────────

interface Criterio {
  nombre: string;
  descripcion: string;
  peso: number;
}

interface MensajeChat {
  rol: "lider" | "liderado";
  contenido: string;
}

interface FeedbackCriterio {
  nombre: string;
  puntaje: number;
  feedback: string;
}

interface InformeGenerado {
  puntaje_global: number;
  resumen: string;
  criterios: FeedbackCriterio[];
  fortalezas: string[];
  areas_mejora: string[];
  recomendaciones: string[];
}

// ── Prompt de evaluación ──────────────────────────────────────────────────────

function buildPrompt(
  temaNombre: string,
  contextoLider: string,
  criterios: Criterio[],
  transcripcion: MensajeChat[]
): string {
  const transcripcionFmt = transcripcion
    .map((m) => `[${m.rol === "lider" ? "LÍDER" : "LIDERADO"}]: ${m.contenido}`)
    .join("\n");

  const criteriosFmt = criterios
    .map((c) => `- ${c.nombre} (${c.peso}%): ${c.descripcion}`)
    .join("\n");

  return `Eres un experto en desarrollo de liderazgo. Debes evaluar la conversación de roleplay de un líder con su liderado virtual.

## Contexto del escenario
Tema: ${temaNombre}
Misión del líder: ${contextoLider}

## Criterios de evaluación
${criteriosFmt}

## Transcripción de la conversación
${transcripcionFmt}

## Tu tarea
Evalúa el desempeño del LÍDER (no del liderado) en esta conversación y genera un informe detallado en formato JSON.

Responde ÚNICAMENTE con un objeto JSON válido con esta estructura exacta:
{
  "puntaje_global": <número del 1 al 10, con un decimal>,
  "resumen": "<párrafo de 3-4 oraciones describiendo el desempeño general del líder>",
  "criterios": [
    {
      "nombre": "<nombre exacto del criterio>",
      "puntaje": <número del 1 al 10, con un decimal>,
      "feedback": "<2-3 oraciones de feedback específico sobre este criterio>"
    }
  ],
  "fortalezas": ["<fortaleza 1>", "<fortaleza 2>", "<fortaleza 3>"],
  "areas_mejora": ["<área 1>", "<área 2>", "<área 3>"],
  "recomendaciones": ["<recomendación práctica 1>", "<recomendación práctica 2>", "<recomendación práctica 3>"]
}

El puntaje_global debe ser el promedio ponderado de los criterios según su peso.
Los criterios deben aparecer en el mismo orden y con los mismos nombres que se te proporcionaron.
Sé honesto y constructivo. Si la conversación fue muy corta o el líder no participó bien, refleja eso en los puntajes.
Responde en español.`;
}

// ── Handler ───────────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }

  // Rate limiting en memoria: 5 evaluaciones/minuto
  const rl = checkRateLimit(`evaluar:${user.id}`, 5, 60_000);
  if (!rl.allowed) {
    return Response.json(
      { error: "Demasiadas evaluaciones. Espera un momento." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil(rl.resetIn / 1000)),
          ...rateLimitHeaders(rl, 5),
        },
      }
    );
  }

  // Verificar presupuesto de tokens de la empresa
  const tokenCheck = await checkEmpresaTokens(user.id);
  if (!tokenCheck.allowed) {
    return Response.json(
      {
        error: "Tu empresa ha agotado el presupuesto de tokens para este mes.",
        tokens_usados: tokenCheck.tokens_usados,
        tokens_totales: tokenCheck.tokens_totales,
      },
      { status: 429 }
    );
  }

  // Verificar límite de evaluaciones por hora según plan
  const evalLimit = await checkEvalHoraLimit(user.id);
  if (!evalLimit.allowed) {
    return Response.json(
      {
        error: `Límite de ${evalLimit.limite} evaluaciones por hora alcanzado. Intenta más tarde.`,
      },
      { status: 429 }
    );
  }

  const { sesionId } = (await req.json()) as { sesionId: string };

  // Verificar sesión
  const { data: sesion } = await supabase
    .from("sesiones")
    .select("id, estado, transcripcion, informe, tema_id, programa_tema_id, duracion_segundos")
    .eq("id", sesionId)
    .eq("usuario_id", user.id)
    .single();

  if (!sesion) {
    return Response.json({ error: "Sesión no encontrada" }, { status: 404 });
  }

  if (sesion.estado !== "completada") {
    return Response.json({ error: "La sesión no está completada aún" }, { status: 400 });
  }

  // Si ya tiene informe, devolverlo directamente (sin gastar tokens)
  if (sesion.informe) {
    return Response.json({ informe: sesion.informe, cached: true });
  }

  // Obtener datos del tema
  const { data: tema } = await supabase
    .from("temas")
    .select("nombre, criterios, contexto_lider")
    .eq("id", sesion.tema_id)
    .single();

  if (!tema) {
    return Response.json({ error: "Tema no encontrado" }, { status: 404 });
  }

  const transcripcion = (sesion.transcripcion as MensajeChat[] | null) ?? [];

  if (transcripcion.length === 0) {
    return Response.json({ error: "La sesión no tiene transcripción" }, { status: 400 });
  }

  // ── Llamada a Claude ──────────────────────────────────────────────────────

  const prompt = buildPrompt(
    tema.nombre as string,
    (tema.contexto_lider as string) ?? "",
    tema.criterios as Criterio[],
    transcripcion
  );

  let informeGenerado: InformeGenerado;
  let tokensUsados = 0;

  try {
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 1500,
      messages: [{ role: "user", content: prompt }],
    });

    tokensUsados =
      (response.usage?.input_tokens ?? 0) + (response.usage?.output_tokens ?? 0);

    const texto = response.content[0].type === "text" ? response.content[0].text : "";

    const jsonMatch = texto.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Claude no devolvió JSON válido");

    informeGenerado = JSON.parse(jsonMatch[0]) as InformeGenerado;

    if (
      typeof informeGenerado.puntaje_global !== "number" ||
      !Array.isArray(informeGenerado.criterios) ||
      !informeGenerado.resumen
    ) {
      throw new Error("Estructura de informe inválida");
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Error desconocido";
    return Response.json({ error: `Error al evaluar: ${msg}` }, { status: 500 });
  }

  // ── Guardar en Supabase ───────────────────────────────────────────────────

  const { error: updateError } = await supabase
    .from("sesiones")
    .update({
      informe: informeGenerado,
      puntaje_global: informeGenerado.puntaje_global,
      feedback_criterios: informeGenerado.criterios,
    })
    .eq("id", sesionId);

  if (updateError) {
    return Response.json({ error: "Error al guardar el informe" }, { status: 500 });
  }

  // ── Actualizar progreso_mensual ───────────────────────────────────────────

  if (sesion.programa_tema_id) {
    const { data: progresoActual } = await supabase
      .from("progreso_mensual")
      .select("mejor_puntaje, intentos, completado")
      .eq("usuario_id", user.id)
      .eq("programa_tema_id", sesion.programa_tema_id)
      .maybeSingle();

    const nuevoMejor = progresoActual?.mejor_puntaje != null
      ? Math.max(Number(progresoActual.mejor_puntaje), informeGenerado.puntaje_global)
      : informeGenerado.puntaje_global;

    const nuevosIntentos = (progresoActual?.intentos ?? 0) + 1;
    const completado = progresoActual?.completado || informeGenerado.puntaje_global >= 6;

    await supabase.from("progreso_mensual").upsert(
      {
        usuario_id: user.id,
        programa_tema_id: sesion.programa_tema_id,
        mejor_puntaje: nuevoMejor,
        intentos: nuevosIntentos,
        completado,
        contenido_visto: true,
      },
      { onConflict: "usuario_id,programa_tema_id" }
    );
  }

  // ── Registrar tokens consumidos ───────────────────────────────────────────

  if (tokenCheck.empresa_id && tokensUsados > 0) {
    registrarTokens({
      empresa_id: tokenCheck.empresa_id,
      usuario_id: user.id,
      sesion_id: sesionId,
      tokens_consumidos: tokensUsados,
      tipo: "evaluacion",
    }).catch(console.error);
  }

  return Response.json(
    { informe: informeGenerado, cached: false },
    { headers: rateLimitHeaders(rl, 5) }
  );
}
