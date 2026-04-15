-- ============================================================
-- LeaderBot — Migración: Row Level Security (RLS)
-- ============================================================

-- Habilitar RLS en todas las tablas
ALTER TABLE empresas ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE programas ENABLE ROW LEVEL SECURITY;
ALTER TABLE temas ENABLE ROW LEVEL SECURITY;
ALTER TABLE programa_temas ENABLE ROW LEVEL SECURITY;
ALTER TABLE inscripciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE sesiones ENABLE ROW LEVEL SECURITY;
ALTER TABLE progreso_mensual ENABLE ROW LEVEL SECURITY;
ALTER TABLE uso_usuario ENABLE ROW LEVEL SECURITY;

-- -------------------------------------------------------
-- Función helper: obtener el rol del usuario actual
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION get_user_rol()
RETURNS TEXT AS $$
  SELECT rol FROM usuarios WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Función helper: obtener empresa_id del usuario actual
CREATE OR REPLACE FUNCTION get_user_empresa_id()
RETURNS UUID AS $$
  SELECT empresa_id FROM usuarios WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- -------------------------------------------------------
-- EMPRESAS
-- -------------------------------------------------------
CREATE POLICY "empresas_superadmin_all" ON empresas
  FOR ALL USING (get_user_rol() = 'superadmin');

CREATE POLICY "empresas_admin_own" ON empresas
  FOR SELECT USING (
    get_user_rol() = 'admin_empresa'
    AND id = get_user_empresa_id()
  );

CREATE POLICY "empresas_lider_own" ON empresas
  FOR SELECT USING (
    get_user_rol() = 'lider'
    AND id = get_user_empresa_id()
  );

-- -------------------------------------------------------
-- USUARIOS
-- -------------------------------------------------------
CREATE POLICY "usuarios_superadmin_all" ON usuarios
  FOR ALL USING (get_user_rol() = 'superadmin');

CREATE POLICY "usuarios_admin_empresa" ON usuarios
  FOR SELECT USING (
    get_user_rol() = 'admin_empresa'
    AND empresa_id = get_user_empresa_id()
  );

CREATE POLICY "usuarios_own" ON usuarios
  FOR SELECT USING (id = auth.uid());

-- -------------------------------------------------------
-- PROGRAMAS
-- -------------------------------------------------------
CREATE POLICY "programas_superadmin_all" ON programas
  FOR ALL USING (get_user_rol() = 'superadmin');

CREATE POLICY "programas_admin_empresa" ON programas
  FOR SELECT USING (
    get_user_rol() = 'admin_empresa'
    AND empresa_id = get_user_empresa_id()
  );

CREATE POLICY "programas_lider_inscrito" ON programas
  FOR SELECT USING (
    get_user_rol() = 'lider'
    AND id IN (
      SELECT programa_id FROM inscripciones WHERE usuario_id = auth.uid()
    )
  );

-- -------------------------------------------------------
-- TEMAS (todos los autenticados pueden leer)
-- -------------------------------------------------------
CREATE POLICY "temas_superadmin_all" ON temas
  FOR ALL USING (get_user_rol() = 'superadmin');

CREATE POLICY "temas_authenticated_read" ON temas
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- -------------------------------------------------------
-- PROGRAMA_TEMAS
-- -------------------------------------------------------
CREATE POLICY "programa_temas_superadmin_all" ON programa_temas
  FOR ALL USING (get_user_rol() = 'superadmin');

CREATE POLICY "programa_temas_authenticated_read" ON programa_temas
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- -------------------------------------------------------
-- INSCRIPCIONES
-- -------------------------------------------------------
CREATE POLICY "inscripciones_superadmin_all" ON inscripciones
  FOR ALL USING (get_user_rol() = 'superadmin');

CREATE POLICY "inscripciones_admin_empresa" ON inscripciones
  FOR ALL USING (
    get_user_rol() = 'admin_empresa'
    AND usuario_id IN (
      SELECT id FROM usuarios WHERE empresa_id = get_user_empresa_id()
    )
  );

CREATE POLICY "inscripciones_lider_own" ON inscripciones
  FOR SELECT USING (
    get_user_rol() = 'lider'
    AND usuario_id = auth.uid()
  );

-- -------------------------------------------------------
-- SESIONES
-- -------------------------------------------------------
CREATE POLICY "sesiones_superadmin_all" ON sesiones
  FOR ALL USING (get_user_rol() = 'superadmin');

CREATE POLICY "sesiones_admin_empresa" ON sesiones
  FOR SELECT USING (
    get_user_rol() = 'admin_empresa'
    AND usuario_id IN (
      SELECT id FROM usuarios WHERE empresa_id = get_user_empresa_id()
    )
  );

CREATE POLICY "sesiones_lider_own" ON sesiones
  FOR ALL USING (
    get_user_rol() = 'lider'
    AND usuario_id = auth.uid()
  );

-- -------------------------------------------------------
-- PROGRESO_MENSUAL
-- -------------------------------------------------------
CREATE POLICY "progreso_superadmin_all" ON progreso_mensual
  FOR ALL USING (get_user_rol() = 'superadmin');

CREATE POLICY "progreso_admin_empresa" ON progreso_mensual
  FOR SELECT USING (
    get_user_rol() = 'admin_empresa'
    AND usuario_id IN (
      SELECT id FROM usuarios WHERE empresa_id = get_user_empresa_id()
    )
  );

CREATE POLICY "progreso_lider_own" ON progreso_mensual
  FOR ALL USING (
    get_user_rol() = 'lider'
    AND usuario_id = auth.uid()
  );

-- -------------------------------------------------------
-- USO_USUARIO
-- -------------------------------------------------------
CREATE POLICY "uso_superadmin_all" ON uso_usuario
  FOR ALL USING (get_user_rol() = 'superadmin');

CREATE POLICY "uso_lider_own" ON uso_usuario
  FOR ALL USING (usuario_id = auth.uid());
