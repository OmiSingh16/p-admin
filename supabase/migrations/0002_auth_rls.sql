-- ============================================================================
-- 0002_auth_rls.sql
-- Auth trigger, RLS, grants.
-- ============================================================================

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.email,
    'owner'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- enable RLS
alter table public.profiles              enable row level security;
alter table public.pharmacy_profile      enable row level security;
alter table public.opening_hours         enable row level security;
alter table public.pharmacy_photos       enable row level security;
alter table public.licences              enable row level security;
alter table public.pharmacists           enable row level security;
alter table public.categories            enable row level security;
alter table public.medicines             enable row level security;
alter table public.medicine_batches      enable row level security;
alter table public.stock_changes         enable row level security;
alter table public.website_settings      enable row level security;
alter table public.publish_records       enable row level security;
alter table public.published_pharmacy    enable row level security;
alter table public.published_licences    enable row level security;
alter table public.published_pharmacists enable row level security;
alter table public.published_categories  enable row level security;
alter table public.published_medicines   enable row level security;

create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'owner');
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'pharmacy_profile','opening_hours','pharmacy_photos','licences',
    'pharmacists','categories','medicines','medicine_batches','website_settings'
  ]
  loop
    execute format('create policy owner_all on public.%I for all using (public.is_owner()) with check (public.is_owner());', t);
  end loop;
end $$;

create policy owner_self_select on public.profiles for select using (auth.uid() = id);
create policy owner_self_update on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy owner_select_stock_changes on public.stock_changes for select using (public.is_owner());
create policy owner_insert_stock_changes on public.stock_changes for insert with check (public.is_owner());

create policy owner_select_publish_records on public.publish_records for select using (public.is_owner());

do $$
declare t text;
begin
  foreach t in array array[
    'published_pharmacy','published_licences','published_pharmacists',
    'published_categories','published_medicines'
  ]
  loop
    execute format('create policy public_read on public.%I for select using (true);', t);
  end loop;
end $$;

revoke insert, update, delete, truncate on all tables in schema public from anon, authenticated;

grant select on public.published_pharmacy,
               public.published_licences,
               public.published_pharmacists,
               public.published_categories,
               public.published_medicines
  to anon, authenticated;

grant select, insert, update, delete on
  public.profiles, public.pharmacy_profile, public.opening_hours,
  public.pharmacy_photos, public.licences, public.pharmacists,
  public.categories, public.medicines, public.medicine_batches,
  public.stock_changes, public.website_settings, public.publish_records
  to authenticated;

revoke all on public.profiles from anon;