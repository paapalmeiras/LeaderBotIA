/**
 * lib/tokens.ts
 * Helpers para verificar y registrar el consumo de tokens por empresa.
 * Usado en /api/chat y /api/evaluar.
 */

import { createClient } from "@/lib/supabase/server";
import type { TokenCheckResult } from "@/types";

// ─── Verificar presupuesto de tokens ────────────────────────────────────────

/**
 * Verifica si el usuario (y su empresa) tienen tokens disponibles este mes.
 * - Si el usuario no tiene empresa (superadmin) → siempre permitido.
 * - Si override_activo = true → verifica tokens_usados_mes < tokens_totales_mes.
 * - Si override_activo = false → usa el plan pero aún verifica el cap mensual.
 */
export async function checkEmpresaTokens(
  userId: string
): Promise<TokenCheckResult> {
  const supabase = await createClient();

  // 1. Obtener empresa_id del usuario
  const { data: usuario } = await supabase
    .from("usuarios")
    .select("empresa_id")
    .eq("id", userId)
    .single();

  if (!usuario?.empresa_id) {
    // Superadmin u otro sin empresa: sin límite
    return {
      allowed: true,
      empresa_id: null,
      tokens_disponibles: 999_999,
      tokens_usados: 0,
      tokens_totales: 999_999,
    };
  }

  const empresa_id: string = usuario.empresa_id;

  // 2. Leer datos de tokens de la empresa
  const { data: empresa } = await supabase
    .from("empresas")
    .select("tokens_totales_mes, tokens_usados_mes, override_activo")
    .eq("id", empresa_id)
    .single();

  if (!empresa) {
    // Sin datos de empresa: permitir (fail-open para no bloquear)
    return {
      allowed: true,
      empresa_id,
      tokens_disponibles: 0,
      tokens_usados: 0,
      tokens_totales: 0,
    };
  }

  const total = empresa.tokens_totales_mes ?? 50_000;
  const usados = empresa.tokens_usados_mes ?? 0;
  const disponibles = Math.max(0, total - usados);

  return {
    allowed: usados < total,
    empresa_id,
    tokens_disponibles: disponibles,
    tokens_usados: usados,
    tokens_totales: total,
  };
}

// ─── Registrar consumo de tokens ────────────────────────────────────────────

/**
 * Inserta en token_usage e incrementa empresas.tokens_usados_mes.
 * Fire-and-forget seguro: los errores no abortan la respuesta al cliente.
 */
export async function registrarTokens({
  empresa_id,
  usuario_id,
  sesion_id,
  tokens_consumidos,
  tipo,
}: {
  empresa_id: string;
  usuario_id: string;
  sesion_id: string | null;
  tokens_consumidos: number;
  tipo: "chat" | "evaluacion";
}): Promise<void> {
  if (!empresa_id || tokens_consumidos <= 0) return;

  const supabase = await createClient();

  // Insertar en token_usage
  await supabase.from("token_usage").insert({
    empresa_id,
    usuario_id,
    sesion_id,
    tokens_consumidos,
    tipo,
  });

  // Incrementar contador atómico en empresas
  await supabase.rpc("increment_tokens_usados", {
    p_empresa_id: empresa_id,
    p_tokens: tokens_consumidos,
  });
}

// ─── Verificar límite de evaluaciones por hora ───────────────────────────────

/**
 * Devuelve true si el usuario está dentro de su cuota de evaluaciones/hora
 * según el plan de su empresa.
 */
export async function checkEvalHoraLimit(userId: string): Promise<{
  allowed: boolean;
  limite: number;
  usadas: number;
}> {
  const supabase = await createClient();

  // Obtener empresa y plan
  const { data: usuario } = await supabase
    .from("usuarios")
    .select("empresa_id")
    .eq("id", userId)
    .single();

  if (!usuario?.empresa_id) {
    return { allowed: true, limite: 999, usadas: 0 };
  }

  const { data: empresa } = await supabase
    .from("empresas")
    .select("plan_id, planes(evaluaciones_hora)")
    .eq("id", usuario.empresa_id)
    .single();

  const limite =
    (empresa?.planes as { evaluaciones_hora?: number } | null)
      ?.evaluaciones_hora ?? 5;

  // Contar evaluaciones en la última hora
  const unaHoraAtras = new Date(Date.now() - 3_600_000).toISOString();
  const { count } = await supabase
    .from("token_usage")
    .select("*", { count: "exact", head: true })
    .eq("usuario_id", userId)
    .eq("tipo", "evaluacion")
    .gte("created_at", unaHoraAtras);

  const usadas = count ?? 0;
  return { allowed: usadas < limite, limite, usadas };
}

// ─── Estimación de tokens ─────────────────────────────────────────────────────

/**
 * Estima tokens a partir de texto cuando la API no los reporta directamente.
 * Aproximación: 1 token ≈ 4 caracteres en inglés/español.
 */
export function estimarTokens(texto: string): number {
  return Math.ceil(texto.length / 4);
}
