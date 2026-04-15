-- ============================================================
-- LeaderBot — Migración inicial: tablas principales
-- ============================================================

-- -------------------------------------------------------
-- EMPRESAS
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS empresas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  logo_url TEXT,
  activa BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- -------------------------------------------------------
-- USUARIOS (referencia a auth.users de Supabase)
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  empresa_id UUID REFERENCES empresas(id) ON DELETE SET NULL,
  nombre TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  rol TEXT NOT NULL CHECK (rol IN ('superadmin', 'admin_empresa', 'lider')),
  avatar_url TEXT,
  activo BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- -------------------------------------------------------
-- PROGRAMAS
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS programas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id UUID REFERENCES empresas(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  descripcion TEXT,
  duracion_meses INTEGER DEFAULT 12,
  fecha_inicio DATE NOT NULL,
  activo BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- -------------------------------------------------------
-- TEMAS (contenido mensual + configuración del desafío)
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS temas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  descripcion TEXT,
  contenido_teorico JSONB,
  icono TEXT,
  system_prompt TEXT NOT NULL,
  contexto_lider TEXT,
  criterios JSONB NOT NULL DEFAULT '[]'::jsonb,
  duracion_max_min INTEGER DEFAULT 15,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- -------------------------------------------------------
-- PROGRAMA_TEMAS (qué tema va en qué mes del programa)
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS programa_temas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  programa_id UUID NOT NULL REFERENCES programas(id) ON DELETE CASCADE,
  tema_id UUID NOT NULL REFERENCES temas(id) ON DELETE CASCADE,
  mes INTEGER NOT NULL CHECK (mes BETWEEN 1 AND 24),
  fecha_desbloqueo DATE,
  activo BOOLEAN DEFAULT true,
  UNIQUE(programa_id, mes)
);

-- -------------------------------------------------------
-- INSCRIPCIONES (líder en programa)
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS inscripciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  programa_id UUID NOT NULL REFERENCES programas(id) ON DELETE CASCADE,
  fecha_inscripcion TIMESTAMPTZ DEFAULT now(),
  estado TEXT NOT NULL CHECK (estado IN ('activa', 'pausada', 'completada', 'cancelada')),
  UNIQUE(usuario_id, programa_id)
);

-- -------------------------------------------------------
-- SESIONES (cada intento de desafío)
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS sesiones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  tema_id UUID NOT NULL REFERENCES temas(id),
  programa_tema_id UUID REFERENCES programa_temas(id),
  transcripcion JSONB,
  informe JSONB,
  feedback_criterios JSONB,
  puntaje_global NUMERIC(4,1),
  duracion_segundos INTEGER,
  estado TEXT NOT NULL CHECK (estado IN ('en_curso', 'completada', 'abandonada')),
  created_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

-- -------------------------------------------------------
-- PROGRESO_MENSUAL (resumen por mes/tema por usuario)
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS progreso_mensual (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  programa_tema_id UUID NOT NULL REFERENCES programa_temas(id) ON DELETE CASCADE,
  contenido_visto BOOLEAN DEFAULT false,
  mejor_puntaje NUMERIC(4,1),
  intentos INTEGER DEFAULT 0,
  completado BOOLEAN DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(usuario_id, programa_tema_id)
);

-- -------------------------------------------------------
-- USO_USUARIO (rate limiting por usuario)
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS uso_usuario (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  sesiones_hoy INTEGER DEFAULT 0,
  mensajes_hoy INTEGER DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(usuario_id, fecha)
);
