-- ============================================================
-- LeaderBot — Storage bucket para PDFs de temas
-- ============================================================

-- Crear el bucket si no existe
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'temas-contenido',
  'temas-contenido',
  true,
  20971520,  -- 20 MB por archivo
  ARRAY['application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- Política: cualquiera puede leer (acceso público para los líderes)
CREATE POLICY "Lectura pública de PDFs"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'temas-contenido');

-- Política: solo superadmin puede subir
CREATE POLICY "Solo superadmin puede subir PDFs"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'temas-contenido'
    AND EXISTS (
      SELECT 1 FROM usuarios
      WHERE id = auth.uid()
      AND rol = 'superadmin'
    )
  );

-- Política: solo superadmin puede eliminar
CREATE POLICY "Solo superadmin puede eliminar PDFs"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'temas-contenido'
    AND EXISTS (
      SELECT 1 FROM usuarios
      WHERE id = auth.uid()
      AND rol = 'superadmin'
    )
  );
