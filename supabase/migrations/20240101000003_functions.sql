-- ============================================================
-- LeaderBot — Migración: Funciones SQL
-- ============================================================

-- -------------------------------------------------------
-- Trigger: crear registro en usuarios cuando se registra
-- un usuario en auth.users (via Supabase Auth)
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.usuarios (id, email, nombre, rol)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'nombre', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'rol', 'lider')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- -------------------------------------------------------
-- Rate limiting: incrementar sesiones del día
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION increment_sesiones_hoy(user_id UUID)
RETURNS void AS $$
BEGIN
  INSERT INTO uso_usuario (usuario_id, fecha, sesiones_hoy, mensajes_hoy)
  VALUES (user_id, CURRENT_DATE, 1, 0)
  ON CONFLICT (usuario_id, fecha)
  DO UPDATE SET
    sesiones_hoy = uso_usuario.sesiones_hoy + 1,
    updated_at = now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- -------------------------------------------------------
-- Rate limiting: incrementar mensajes del día
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION increment_mensajes_hoy(user_id UUID)
RETURNS void AS $$
BEGIN
  INSERT INTO uso_usuario (usuario_id, fecha, sesiones_hoy, mensajes_hoy)
  VALUES (user_id, CURRENT_DATE, 0, 1)
  ON CONFLICT (usuario_id, fecha)
  DO UPDATE SET
    mensajes_hoy = uso_usuario.mensajes_hoy + 1,
    updated_at = now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- -------------------------------------------------------
-- Actualizar updated_at automáticamente en progreso_mensual
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER progreso_mensual_updated_at
  BEFORE UPDATE ON progreso_mensual
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE OR REPLACE TRIGGER uso_usuario_updated_at
  BEFORE UPDATE ON uso_usuario
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
