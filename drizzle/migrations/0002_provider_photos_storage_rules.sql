CREATE POLICY "provider_photos_select_own" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'provider-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "provider_photos_insert_own" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'provider-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "provider_photos_update_own" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'provider-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text)
  WITH CHECK (bucket_id = 'provider-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "provider_photos_delete_own" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'provider-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);