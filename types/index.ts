// ============================================================
// LeaderBot — Tipos TypeScript globales
// ============================================================

export type Rol = 'superadmin' | 'admin_empresa' | 'lider';
export type EstadoInscripcion = 'activa' | 'pausada' | 'completada' | 'cancelada';
export type EstadoSesion = 'en_curso' | 'completada' | 'abandonada';
export type Plan = 'starter' | 'professional' | 'enterprise';

// -------------------------------------------------------
// Entidades de base de datos
// -------------------------------------------------------

export interface Empresa {
  id: string;
  nombre: string;
  logo_url: string | null;
  activa: boolean;
  created_at: string;
}

export interface Usuario {
  id: string;
  empresa_id: string | null;
  nombre: string;
  email: string;
  rol: Rol;
  avatar_url: string | null;
  activo: boolean;
  created_at: string;
}

export interface Programa {
  id: string;
  empresa_id: string;
  nombre: string;
  descripcion: string | null;
  duracion_meses: number;
  fecha_inicio: string;
  activo: boolean;
  created_at: string;
}

export interface Criterio {
  nombre: string;
  descripcion: string;
  frases_ejemplo: string[];
  peso: number;
}

export interface SeccionContenido {
  titulo: string;
  tipo: "pdf";
  url: string;
  nombre_archivo: string;
}

export interface ContenidoTeorico {
  secciones: SeccionContenido[];
}

export interface Tema {
  id: string;
  nombre: string;
  descripcion: string | null;
  contenido_teorico: ContenidoTeorico | null;
  icono: string | null;
  system_prompt: string;
  contexto_lider: string | null;
  criterios: Criterio[];
  duracion_max_min: number;
  categoria: string | null;
  created_at: string;
}

export interface ProgramaTema {
  id: string;
  programa_id: string;
  tema_id: string;
  mes: number;
  fecha_desbloqueo: string | null;
  activo: boolean;
  tema?: Tema;
}

export interface Inscripcion {
  id: string;
  usuario_id: string;
  programa_id: string;
  fecha_inscripcion: string;
  estado: EstadoInscripcion;
  programa?: Programa;
}

export interface MensajeChat {
  rol: 'lider' | 'liderado';
  contenido: string;
  timestamp?: string;
}

export interface FeedbackCriterio {
  nombre: string;
  puntaje: number;
  feedback: string;
}

export interface Informe {
  puntaje_global: number;
  resumen: string;
  criterios: FeedbackCriterio[];
  fortalezas: string[];
  areas_mejora: string[];
  recomendaciones: string[];
}

export interface Sesion {
  id: string;
  usuario_id: string;
  tema_id: string;
  programa_tema_id: string | null;
  transcripcion: MensajeChat[] | null;
  informe: Informe | null;
  feedback_criterios: FeedbackCriterio[] | null;
  puntaje_global: number | null;
  duracion_segundos: number | null;
  estado: EstadoSesion;
  created_at: string;
  completed_at: string | null;
  tema?: Tema;
}

export interface ProgresoMensual {
  id: string;
  usuario_id: string;
  programa_tema_id: string;
  contenido_visto: boolean;
  mejor_puntaje: number | null;
  intentos: number;
  completado: boolean;
  updated_at: string;
  programa_tema?: ProgramaTema;
}

export interface UsoUsuario {
  id: string;
  usuario_id: string;
  fecha: string;
  sesiones_hoy: number;
  mensajes_hoy: number;
  updated_at: string;
}

// -------------------------------------------------------
// Tipos para la UI / vistas enriquecidas
// -------------------------------------------------------

export interface ProgramaTemaConProgreso extends ProgramaTema {
  progreso?: ProgresoMensual;
  desbloqueado: boolean;
}

export interface UsuarioConProgreso extends Usuario {
  inscripcion?: Inscripcion;
  progreso?: ProgresoMensual[];
}

// -------------------------------------------------------
// Tipos para las APIs
// -------------------------------------------------------

export interface ChatRequest {
  tema_id: string;
  sesion_id: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface EvaluarRequest {
  sesion_id: string;
  tema_id: string;
  transcripcion: MensajeChat[];
}

export interface LimitesUsuario {
  sesiones_dia: number;
  mensajes_sesion: number;
  duracion_max_min: number;
}

export const LIMITES_POR_PLAN: Record<Plan, LimitesUsuario> = {
  starter: { sesiones_dia: 3, mensajes_sesion: 30, duracion_max_min: 10 },
  professional: { sesiones_dia: 5, mensajes_sesion: 50, duracion_max_min: 15 },
  enterprise: { sesiones_dia: 10, mensajes_sesion: 50, duracion_max_min: 20 },
};

// -------------------------------------------------------
// Planes y tokens
// -------------------------------------------------------

export interface PlanDB {
  id: string;
  nombre: string;
  activo: boolean;
  desafios_mes: number;
  mensajes_sesion: number;
  evaluaciones_hora: number;
  created_at: string;
  updated_at: string;
}

export interface EmpresaConPlan extends Empresa {
  plan_id: string | null;
  tokens_totales_mes: number;
  tokens_usados_mes: number;
  override_activo: boolean;
  fecha_reset: string;
  plan?: PlanDB | null;
}

export interface TokenUsage {
  id: string;
  empresa_id: string;
  usuario_id: string;
  sesion_id: string | null;
  tokens_consumidos: number;
  tipo: 'chat' | 'evaluacion';
  created_at: string;
}

export interface AuditLog {
  id: string;
  tabla: string;
  operacion: string;
  registro_id: string;
  datos_anteriores: Record<string, unknown> | null;
  datos_nuevos: Record<string, unknown> | null;
  realizado_por: string | null;
  created_at: string;
}

export interface TokenCheckResult {
  allowed: boolean;
  empresa_id: string | null;
  tokens_disponibles: number;
  tokens_usados: number;
  tokens_totales: number;
}
