-- ============================================================
-- AgroDirecto — Storage bucket para fotos de publicaciones
-- ============================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'publication-images',
  'publication-images',
  true,
  5242880,  -- 5 MB
  ARRAY['image/jpeg','image/jpg','image/png','image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Cualquier usuario autenticado puede subir fotos
CREATE POLICY "Authenticated upload" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'publication-images');

-- Lectura pública (el bucket es público)
CREATE POLICY "Public read" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'publication-images');

-- Solo el dueño (subcarpeta = uid) puede editar o borrar
CREATE POLICY "Owner update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'publication-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Owner delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'publication-images' AND auth.uid()::text = (storage.foldername(name))[1]);
