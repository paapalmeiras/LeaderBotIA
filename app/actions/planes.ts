"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

// ─── Guard superadmin ────────────────────────────────────────────────────────

async function requireSuperadmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: u } = await supabase
    .from("usuarios")
    .select("id, rol")
    .eq("id", user.id)
    .single();

  if (u?.rol !== "superadmin") redirect("/app/lider/dashboard");
  return { supabase, userId: user.id };
}

// ─── Audit log ───────────────────────────────────────────────────────────────

async function insertarAudit(
  supabase: Awaited<ReturnType<typeof createClient>>,
  tabla: string,
  operacion: string,
  registroId: string,
  datosAnteriores: Record<string, unknown> | null,
  datosNuevos: Record<string, unknown>,
  realizadoPor: string
) {
  await supabase.from("audit_log").insert({
    tabla,
    operacion,
    registro_id: registroId,
    datos_anteriores: datosAnteriores,
    datos_nuevos: datosNuevos,
    realizado_por: realizadoPor,
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// PLANES
// ═══════════════════════════════════════════════════════════════════════════════

export async function actualizarPlan(
  planId: string,
  formData: FormData
): Promise<{ error?: string }> {
  const { supabase, userId } = await requireSuperadmin();

  const activo = formData.get("activo") === "true";
  const desafios_mes = Number(formData.get("desafios_mes"));
  const mensajes_sesion = Number(formData.get("mensajes_sesion"));
  const evaluaciones_hora = Number(formData.get("evaluaciones_hora"));

  if (
    isNaN(desafios_mes) || desafios_mes < 1 ||
    isNaN(mensajes_sesion) || mensajes_sesion < 1 ||
    isNaN(evaluaciones_hora) || evaluaciones_hora < 1
  ) {
    return { error: "Los valores numéricos deben ser mayores a 0" };
  }

  // Guardar estado anterior para audit
  const { data: anterior } = await supabase
    .from("planes")
    .select("*")
    .eq("id", planId)
    .single();

  const { error } = await supabase
    .from("planes")
    .update({ activo, desafios_mes, mensajes_sesion, evaluaciones_hora })
    .eq("id", planId);

  if (error) return { error: error.message };

  await insertarAudit(
    supabase, "planes", "UPDATE", planId,
    anterior as Record<string, unknown>,
    { activo, desafios_mes, mensajes_sesion, evaluaciones_hora },
    userId
  );

  revalidatePath("/app/superadmin/planes");
  return {};
}

// ═══════════════════════════════════════════════════════════════════════════════
// EMPRESA — PLAN Y TOKENS
// ═══════════════════════════════════════════════════════════════════════════════

export async function actualizarEmpresaPlan(
  empresaId: string,
  formData: FormData
): Promise<{ error?: string }> {
  const { supabase, userId } = await requireSuperadmin();

  const plan_id = (formData.get("plan_id") as string) || null;
  const override_activo = formData.get("override_activo") === "true";
  const tokens_totales_mes = Number(formData.get("tokens_totales_mes"));
  const fecha_reset = formData.get("fecha_reset") as string;

  if (override_activo && (isNaN(tokens_totales_mes) || tokens_totales_mes < 1000)) {
    return { error: "Con override activo, los tokens totales deben ser al menos 1.000" };
  }

  const { data: anterior } = await supabase
    .from("empresas")
    .select("plan_id, override_activo, tokens_totales_mes, fecha_reset")
    .eq("id", empresaId)
    .single();

  const updates: Record<string, unknown> = {
    plan_id,
    override_activo,
    fecha_reset: fecha_reset || null,
  };

  if (override_activo) {
    updates.tokens_totales_mes = tokens_totales_mes;
  }

  const { error } = await supabase
    .from("empresas")
    .update(updates)
    .eq("id", empresaId);

  if (error) return { error: error.message };

  await insertarAudit(
    supabase, "empresas", "UPDATE", empresaId,
    anterior as Record<string, unknown>,
    updates,
    userId
  );

  revalidatePath("/app/superadmin/planes");
  return {};
}

// ─── Resetear tokens de una empresa ──────────────────────────────────────────

export async function resetTokensEmpresa(
  empresaId: string
): Promise<{ error?: string }> {
  const { supabase, userId } = await requireSuperadmin();

  const { data: anterior } = await supabase
    .from("empresas")
    .select("tokens_usados_mes, fecha_reset")
    .eq("id", empresaId)
    .single();

  const { error } = await supabase.rpc("reset_empresa_tokens", {
    p_empresa_id: empresaId,
  });

  if (error) return { error: error.message };

  await insertarAudit(
    supabase, "empresas", "RESET_TOKENS", empresaId,
    anterior as Record<string, unknown>,
    { tokens_usados_mes: 0, accion: "reset_manual" },
    userId
  );

  revalidatePath("/app/superadmin/planes");
  return {};
}
