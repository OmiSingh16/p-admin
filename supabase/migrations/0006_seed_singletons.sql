-- ============================================================================
-- 0006_seed_singletons.sql
-- Placeholder singleton rows so app can UPDATE them later.
-- ============================================================================

insert into public.pharmacy_profile (id, name_en)
values ('00000000-0000-0000-0000-000000000001', 'My Pharmacy')
on conflict (id) do nothing;

insert into public.website_settings (id)
values ('00000000-0000-0000-0000-000000000002')
on conflict (id) do nothing;