-- ============================================================================
-- 0001_schema.sql
-- Single-pharmacy schema. UUID PKs. No multi-tenancy.
-- ============================================================================

create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- profiles ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text unique,
  role text not null default 'owner' check (role in ('owner')),
  preferred_locale text not null default 'en' check (preferred_locale in ('en','hi')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------- pharmacy_profile (singleton) ----------
create table public.pharmacy_profile (
  id uuid primary key default '00000000-0000-0000-0000-000000000001',
  name_en text not null,
  name_hi text,
  tagline_en text,
  tagline_hi text,
  about_en text,
  about_hi text,
  logo_path text,
  phone text,
  whatsapp text,
  email text,
  address_en text,
  address_hi text,
  locality text,
  district text,
  state text,
  pincode text,
  map_lat numeric(10,7),
  map_lng numeric(10,7),
  map_link text,
  default_locale text not null default 'en' check (default_locale in ('en','hi')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pharmacy_profile_singleton check (id = '00000000-0000-0000-0000-000000000001')
);
create trigger trg_pharmacy_profile_updated_at
  before update on public.pharmacy_profile
  for each row execute function public.set_updated_at();

-- ---------- opening_hours ----------
create table public.opening_hours (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacy_profile(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  is_closed boolean not null default false,
  open_time time,
  close_time time,
  closes_next_day boolean not null default false,
  unique (pharmacy_id, weekday)
);

-- ---------- pharmacy_photos ----------
create table public.pharmacy_photos (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacy_profile(id) on delete cascade,
  storage_path text not null,
  alt_en text,
  alt_hi text,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- licences ----------
create table public.licences (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacy_profile(id) on delete cascade,
  licence_type text not null,
  licence_number text not null,
  holder_name text,
  issuing_authority text,
  issue_date date,
  date_kind text check (date_kind in ('valid_until','renewal_due')),
  valid_until date,
  document_path text,
  show_on_website boolean not null default false,
  show_document_publicly boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (pharmacy_id, licence_number)
);
create index idx_licences_pharmacy on public.licences(pharmacy_id);
create trigger trg_licences_updated_at
  before update on public.licences
  for each row execute function public.set_updated_at();

-- ---------- pharmacists ----------
create table public.pharmacists (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacy_profile(id) on delete cascade,
  full_name text not null,
  qualification text,
  registration_number text not null unique,
  registering_council text,
  registration_valid_until date,
  photo_path text,
  duty_hours text,
  show_on_website boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_pharmacists_pharmacy on public.pharmacists(pharmacy_id);
create trigger trg_pharmacists_updated_at
  before update on public.pharmacists
  for each row execute function public.set_updated_at();

-- ---------- categories ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name_en text not null unique,
  name_hi text,
  icon text not null default 'Package',
  is_builtin boolean not null default false,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- medicines ----------
create table public.medicines (
  id uuid primary key default gen_random_uuid(),
  brand_name text not null,
  generic_name text,
  strength text,
  form text not null check (form in ('tablet','capsule','syrup','injection','ointment','drops','other')),
  category_id uuid references public.categories(id) on delete set null,
  manufacturer text,
  unit_label text not null default 'strip' check (unit_label in ('strip','bottle','tube','piece','other')),
  reorder_level int not null default 10 check (reorder_level >= 0),
  mrp numeric(10,2) check (mrp is null or mrp >= 0),
  show_on_website boolean not null default true,
  show_mrp boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_medicines_brand on public.medicines(lower(brand_name));
create index idx_medicines_generic on public.medicines(lower(generic_name));
create index idx_medicines_category on public.medicines(category_id);
create unique index uq_medicines_dedupe
  on public.medicines(lower(brand_name), lower(coalesce(strength,'')), form);
create trigger trg_medicines_updated_at
  before update on public.medicines
  for each row execute function public.set_updated_at();

-- ---------- medicine_batches ----------
create table public.medicine_batches (
  id uuid primary key default gen_random_uuid(),
  medicine_id uuid not null references public.medicines(id) on delete cascade,
  batch_number text,
  expiry_month smallint not null check (expiry_month between 1 and 12),
  expiry_year smallint not null check (expiry_year between 2000 and 2100),
  quantity int not null default 0 check (quantity >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_batches_medicine on public.medicine_batches(medicine_id);
create index idx_batches_expiry on public.medicine_batches(expiry_year, expiry_month);
create trigger trg_batches_updated_at
  before update on public.medicine_batches
  for each row execute function public.set_updated_at();

-- ---------- stock_changes (append-only) ----------
create table public.stock_changes (
  id uuid primary key default gen_random_uuid(),
  medicine_id uuid not null references public.medicines(id) on delete cascade,
  batch_id uuid references public.medicine_batches(id) on delete set null,
  old_quantity int,
  new_quantity int,
  reason text not null check (reason in ('purchase','sale','expired_removed','correction','other')),
  changed_by uuid references public.profiles(id) on delete set null,
  changed_at timestamptz not null default now()
);
create index idx_stock_changes_med on public.stock_changes(medicine_id, changed_at desc);

-- ---------- website_settings (singleton) ----------
create table public.website_settings (
  id uuid primary key default '00000000-0000-0000-0000-000000000002',
  public_website_enabled boolean not null default false,
  show_medicine_availability boolean not null default true,
  availability_notice_en text,
  availability_notice_hi text,
  announcement_en text,
  announcement_hi text,
  announcement_ends_at timestamptz,
  expiry_warning_days int not null default 90,
  licence_warning_days int not null default 60,
  date_format text not null default 'DD-MM-YYYY',
  updated_at timestamptz not null default now(),
  constraint website_settings_singleton check (id = '00000000-0000-0000-0000-000000000002')
);
create trigger trg_website_settings_updated_at
  before update on public.website_settings
  for each row execute function public.set_updated_at();

-- ---------- publish_records ----------
create table public.publish_records (
  id uuid primary key default gen_random_uuid(),
  published_by uuid references public.profiles(id) on delete set null,
  published_at timestamptz not null default now(),
  summary jsonb,
  result text not null check (result in ('success','failed'))
);
create index idx_publish_records_time on public.publish_records(published_at desc);

-- ============================================================================
-- PUBLISHED SNAPSHOT TABLES (anon-readable; written only by publish_snapshot())
-- ============================================================================

create table public.published_pharmacy (
  id uuid primary key default '00000000-0000-0000-0000-000000000001',
  name_en text not null,
  name_hi text,
  tagline_en text,
  tagline_hi text,
  about_en text,
  about_hi text,
  logo_path text,
  phone text,
  whatsapp text,
  email text,
  address_en text,
  address_hi text,
  locality text,
  district text,
  state text,
  pincode text,
  map_lat numeric(10,7),
  map_lng numeric(10,7),
  map_link text,
  hours jsonb not null default '[]'::jsonb,
  photos jsonb not null default '[]'::jsonb,
  default_locale text not null default 'en',
  announcement jsonb,
  availability_notice jsonb,
  show_medicine_availability boolean not null default true,
  published_at timestamptz not null default now(),
  constraint published_pharmacy_singleton check (id = '00000000-0000-0000-0000-000000000001')
);

create table public.published_licences (
  id uuid primary key,
  licence_type text not null,
  licence_number text not null,
  holder_name text,
  issuing_authority text,
  issue_date date,
  date_kind text,
  valid_until date,
  document_public_path text,
  published_at timestamptz not null default now()
);

create table public.published_pharmacists (
  id uuid primary key,
  full_name text not null,
  qualification text,
  registration_number text not null,
  registering_council text,
  registration_valid_until date,
  photo_path text,
  duty_hours text,
  published_at timestamptz not null default now()
);

create table public.published_categories (
  id uuid primary key,
  name_en text not null,
  name_hi text,
  icon text not null default 'Package',
  sort_order smallint not null default 0,
  published_at timestamptz not null default now()
);

create table public.published_medicines (
  id uuid primary key,
  brand_name text not null,
  generic_name text,
  strength text,
  form text not null,
  manufacturer text,
  category_id uuid,
  category_name_en text,
  category_name_hi text,
  unit_label text not null,
  status text not null check (status in ('available','limited','not_available')),
  mrp numeric(10,2),
  show_mrp boolean not null default false,
  published_at timestamptz not null default now()
);
create index idx_pub_med_brand on public.published_medicines(lower(brand_name));
create index idx_pub_med_generic on public.published_medicines(lower(generic_name));
create index idx_pub_med_status on public.published_medicines(status);
create index idx_pub_med_category on public.published_medicines(category_id);