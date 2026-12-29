-- ============================================================================
-- 0004_storage.sql
-- Storage buckets + policies.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('licence-documents', 'licence-documents', false, 5242880,
    array['application/pdf','image/jpeg','image/png']),
  ('branding', 'branding', true, 5242880,
    array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "owner_all_licence_docs"
  on storage.objects for all
  using (bucket_id = 'licence-documents' and public.is_owner())
  with check (bucket_id = 'licence-documents' and public.is_owner());

create policy "owner_write_branding"
  on storage.objects for insert
  with check (bucket_id = 'branding' and public.is_owner());
create policy "owner_update_branding"
  on storage.objects for update
  using (bucket_id = 'branding' and public.is_owner())
  with check (bucket_id = 'branding' and public.is_owner());
create policy "owner_delete_branding"
  on storage.objects for delete
  using (bucket_id = 'branding' and public.is_owner());
create policy "public_read_branding"
  on storage.objects for select
  using (bucket_id = 'branding');