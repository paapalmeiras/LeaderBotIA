-- ══════════════════════════════════════════════════════════════════════════════
-- Migración 004: Planes, token_usage, audit_log, columnas en empresas
-- ══════════════════════════════════════════════════════════════════════════════

-- ─── 1. Tabla planes ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS planes (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre           text NOT NULL UNIQUE,
  activo           boolean NOT NULL DEFAULT true,
  desafios_mes     int  NOT NULL DEFAULT 10,   -- créditos por líder/mes
  mensajes_sesion  int  NOT NULL DEFAULT 50,   -- rate limit chat/sesión
  evaluaciones_hora int NOT NULL DEFAULT 5,   -- rate limit evaluaciones/hora
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

INSERT INTO planes (nombre, desafios_mes, mensajes_sesion, evaluaciones_hora) VALUES
  ('basico',       5,  30,  3),
  ('profesional', 15,  50, 10),
  ('enterprise',  50, 100, 30)
ON CONFLICT (nombre) DO NOTHING;

-- Trigger updated_at para planes
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

DROP TRIGGER IF EXISTS planes_set_updated_at ON planes;
CREATE TRIGGER planes_set_updated_at
  BEFORE UPDATE ON planes
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─── 2. Nuevas columnas en empresas ───────────────────────────────────────────
ALTER TABLE empresas
  ADD COLUMN IF NOT EXISTS plan_id           uuid REFERENCES planes(id),
  ADD COLUMN IF NOT EXISTS tokens_totales_mes int  NOT NULL DEFAULT 50000,
  ADD COLUMN IF NOT EXISTS tokens_usados_mes  int  NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS override_activo    boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS fecha_reset        date NOT NULL DEFAULT
    (date_trunc('month', now()) + interval '1 month')::date;

-- Asignar plan 'profesional' a empresas existentes sin plan
UPDATE empresas
SET plan_id = (SELECT id FROM planes WHERE nombre = 'profesional' LIMIT 1)
WHERE plan_id IS NULL;

-- ─── 3. Tabla token_usage ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS token_usage (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id        uuid NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  usuario_id        uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  sesion_id         uuid,
  tokens_consumidos int  NOT NULL DEFAULT 0,
  tipo              text NOT NULL CHECK (tipo IN ('chat', 'evaluacion')),
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS token_usage_empresa_mes_idx
  ON token_usage (empresa_id, created_at DESC);
CREATE INDEX IF NOT EXISTS token_usage_usuario_mes_idx
  ON token_usage (usuario_id, created_at DESC);
CREATE INDEX IF NOT EXISTS token_usage_tipo_idx
  ON token_usage (usuario_id, tipo, created_at DESC);

-- ─── 4. Tabla audit_log ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_log (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tabla            text NOT NULL,
  operacion        text NOT NULL,         -- 'UPDATE' | 'INSERT' | 'DELETE'
  registro_id      text NOT NULL,
  datos_anteriores jsonb,
  datos_nuevos     jsonb,
  realizado_por    uuid REFERENCES usuarios(id) ON DELETE SET NULL,
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS audit_log_tabla_ts_idx
  ON audit_log (tabla, created_at DESC);

-- ─── 5. RPC: incrementar tokens usados (atómico) ──────────────────────────────
CREATE OR REPLACE FUNCTION increment_tokens_usados(
  p_empresa_id uuid,
  p_tokens     int
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE empresas
  SET tokens_usados_mes = tokens_usados_mes + p_tokens
  WHERE id = p_empresa_id;
END;
$$;

-- ─── 6. RPC: resetear tokens de una empresa ───────────────────────────────────
CREATE OR REPLACE FUNCTION reset_empresa_tokens(
  p_empresa_id uuid
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE empresas
  SET
    tokens_usados_mes = 0,
    fecha_reset = (date_trunc('month', now()) + interval '1 month')::date
  WHERE id = p_empresa_id;
END;
$$;

-- ─── 7. RLS ───────────────────────────────────────────────────────────────────
ALTER TABLE planes       ENABLE ROW LEVEL SECURITY;
ALTER TABLE token_usage  ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log    ENABLE ROW LEVEL SECURITY;

-- planes: lectura pública, escritura solo superadmin
DROP POLICY IF EXISTS "planes_select_all"      ON planes;
DROP POLICY IF EXISTS "planes_all_superadmin"  ON planes;
CREATE POLICY "planes_select_all"
  ON planes FOR SELECT USING (true);
CREATE POLICY "planes_all_superadmin"
  ON planes FOR ALL
  USING  ((SELECT rol FROM usuarios WHERE id = auth.uid()) = 'superadmin')
  WITH CHECK ((SELECT rol FROM usuarios WHERE id = auth.uid()) = 'superadmin');

-- token_usage: superadmin todo, admin su empresa, líder sus propios
DROP POLICY IF EXISTS "token_usage_superadmin"    ON token_usage;
DROP POLICY IF EXISTS "token_usage_admin_empresa" ON token_usage;
DROP POLICY IF EXISTS "token_usage_lider_own"     ON token_usage;
CREATE POLICY "token_usage_superadmin"
  ON token_usage FOR ALL
  USING ((SELECT rol FROM usuarios WHERE id = auth.uid()) = 'superadmin');
CREATE POLICY "token_usage_admin_empresa"
  ON token_usage FOR SELECT
  USING (
    empresa_id = (SELECT empresa_id FROM usuarios WHERE id = auth.uid())
    AND (SELECT rol FROM usuarios WHERE id = auth.uid()) = 'admin_empresa'
  );
CREATE POLICY "token_usage_lider_own"
  ON token_usage FOR SELECT
  USING (usuario_id = auth.uid());

-- audit_log: solo superadmin
DROP POLICY IF EXISTS "audit_log_superadmin" ON audit_log;
CREATE POLICY "audit_log_superadmin"
  ON audit_log FOR ALL
  USING ((SELECT rol FROM usuarios WHERE id = auth.uid()) = 'superadmin');
