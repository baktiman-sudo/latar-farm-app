CREATE POLICY "farm photos readable" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'farm-photos' AND public.current_role_name() IS NOT NULL);
CREATE POLICY "farm photos upload" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'farm-photos' AND public.has_min_role(ARRAY['owner','manager','worker']) AND owner = auth.uid());
CREATE POLICY "farm photos update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'farm-photos' AND (owner = auth.uid() OR public.has_min_role(ARRAY['owner','manager'])));
CREATE POLICY "farm photos delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'farm-photos' AND (owner = auth.uid() OR public.has_min_role(ARRAY['owner','manager'])));