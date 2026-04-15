import { createClient } from "@/lib/supabase/server";
import { checkRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { checkEmpresaTokens, registrarTokens } from "@/lib/tokens";
import { NextRequest } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY ?? "sk-placeholder",
});

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }

  // Rate limiting en memoria: 20 mensajes/minuto
  const rl = checkRateLimit(`chat:${user.id}`, 20, 60_000);
  if (!rl.allowed) {
    return Response.json(
      { error: "Demasiados mensajes. Espera un momento." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil(rl.resetIn / 1000)),
          ...rateLimitHeaders(rl, 20),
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

  const body = (await req.json()) as {
    sesionId: string;
    temaId: string;
    mensajes: { rol: "lider" | "liderado"; contenido: string; timestamp?: string }[];
    nuevoMensaje: string;
  };

  const { sesionId, temaId, mensajes, nuevoMensaje } = body;

  // Verificar sesión
  const { data: sesion } = await supabase
    .from("sesiones")
    .select("id, estado")
    .eq("id", sesionId)
    .eq("usuario_id", user.id)
    .single();

  if (!sesion || sesion.estado !== "en_curso") {
    return Response.json({ error: "Sesión no válida o ya finalizada" }, { status: 400 });
  }

  // Obtener system prompt
  const { data: tema } = await supabase
    .from("temas")
    .select("system_prompt, nombre")
    .eq("id", temaId)
    .single();

  if (!tema?.system_prompt) {
    return Response.json({ error: "Tema no encontrado o sin system prompt" }, { status: 404 });
  }

  // Construir historial para OpenAI
  const historial: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: "system", content: tema.system_prompt as string },
    ...mensajes.map((m) => ({
      role: m.rol === "lider" ? ("user" as const) : ("assistant" as const),
      content: m.contenido,
    })),
    { role: "user", content: nuevoMensaje },
  ];

  const encoder = new TextEncoder();
  const empresa_id = tokenCheck.empresa_id;

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const completion = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: historial,
          stream: true,
          max_tokens: 300,
          temperature: 0.85,
          stream_options: { include_usage: true },
        });

        let fullText = "";
        let tokensUsados = 0;

        for await (const chunk of completion) {
          const delta = chunk.choices[0]?.delta?.content ?? "";
          if (delta) {
            fullText += delta;
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ delta })}\n\n`)
            );
          }
          // El último chunk incluye usage cuando stream_options.include_usage = true
          if (chunk.usage) {
            tokensUsados = chunk.usage.total_tokens ?? 0;
          }
        }

        // Guardar transcripción actualizada
        const now = new Date().toISOString();
        const transcripcionActualizada = [
          ...mensajes,
          { rol: "lider" as const, contenido: nuevoMensaje, timestamp: now },
          { rol: "liderado" as const, contenido: fullText, timestamp: now },
        ];

        await supabase
          .from("sesiones")
          .update({ transcripcion: transcripcionActualizada })
          .eq("id", sesionId);

        // Registrar tokens consumidos (sin await para no bloquear el stream)
        if (empresa_id && tokensUsados > 0) {
          registrarTokens({
            empresa_id,
            usuario_id: user.id,
            sesion_id: sesionId,
            tokens_consumidos: tokensUsados,
            tipo: "chat",
          }).catch(console.error);
        }

        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({
              done: true,
              respuesta: fullText,
              transcripcion: transcripcionActualizada,
            })}\n\n`
          )
        );
        controller.close();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Error del servidor";
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ error: msg })}\n\n`)
        );
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      ...rateLimitHeaders(rl, 20),
    },
  });
}
