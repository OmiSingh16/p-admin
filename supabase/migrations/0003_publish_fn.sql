-- ============================================================================
-- 0003_publish_fn.sql
-- publish_snapshot(): atomic swap. SECURITY DEFINER, owner-only.
-- ============================================================================

create or replace function public.publish_snapshot()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_summary jsonb;
  v_profile_count int;
  v_licence_count int;
  v_pharmacist_count int;
  v_category_count int;
  v_medicine_count int;
  v_now timestamptz := now();
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if not public.is_owner() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  select count(*) into v_profile_count from public.pharmacy_profile;
  if v_profile_count = 0 then
    raise exception 'pharmacy_profile_missing';
  end if;

  delete from public.published_pharmacy;
  delete from public.published_licences;
  delete from public.published_pharmacists;
  delete from public.published_categories;
  delete from public.published_medicines;

  insert into public.published_pharmacy (
    id, name_en, name_hi, tagline_en, tagline_hi, about_en, about_hi,
    logo_path, phone, whatsapp, email,
    address_en, address_hi, locality, district, state, pincode,
    map_lat, map_lng, map_link, hours, photos, default_locale,
    announcement, availability_notice, show_medicine_availability, published_at
  )
  select
    p.id, p.name_en, p.name_hi, p.tagline_en, p.tagline_hi, p.about_en, p.about_hi,
    p.logo_path, p.phone, p.whatsapp, p.email,
    p.address_en, p.address_hi, p.locality, p.district, p.state, p.pincode,
    p.map_lat, p.map_lng, p.map_link,
    coalesce((
      select jsonb_agg(jsonb_build_object(
        'weekday', oh.weekday, 'is_closed', oh.is_closed,
        'open', oh.open_time, 'close', oh.close_time,
        'closes_next_day', oh.closes_next_day
      ) order by oh.weekday)
      from public.opening_hours oh where oh.pharmacy_id = p.id
    ), '[]'::jsonb),
    coalesce((
      select jsonb_agg(jsonb_build_object(
        'path', ph.storage_path, 'alt_en', ph.alt_en, 'alt_hi', ph.alt_hi
      ) order by ph.sort_order)
      from public.pharmacy_photos ph where ph.pharmacy_id = p.id
    ), '[]'::jsonb),
    p.default_locale,
    case when ws.announcement_en is not null or ws.announcement_hi is not null then
      jsonb_build_object('en', ws.announcement_en, 'hi', ws.announcement_hi, 'ends_at', ws.announcement_ends_at)
    else null end,
    case when ws.availability_notice_en is not null or ws.availability_notice_hi is not null then
      jsonb_build_object('en', ws.availability_notice_en, 'hi', ws.availability_notice_hi)
    else null end,
    coalesce(ws.show_medicine_availability, true),
    v_now
  from public.pharmacy_profile p
  left join public.website_settings ws on true
  limit 1;

  insert into public.published_licences (
    id, licence_type, licence_number, holder_name, issuing_authority,
    issue_date, date_kind, valid_until, document_public_path, published_at
  )
  select l.id, l.licence_type, l.licence_number, l.holder_name, l.issuing_authority,
         l.issue_date, l.date_kind, l.valid_until,
         case when l.show_document_publicly then l.document_path else null end,
         v_now
  from public.licences l
  where l.show_on_website = true;

  insert into public.published_pharmacists (
    id, full_name, qualification, registration_number, registering_council,
    registration_valid_until, photo_path, duty_hours, published_at
  )
  select ph.id, ph.full_name, ph.qualification, ph.registration_number, ph.registering_council,
         ph.registration_valid_until, ph.photo_path, ph.duty_hours, v_now
  from public.pharmacists ph
  where ph.show_on_website = true and ph.is_active = true;

  insert into public.published_categories (id, name_en, name_hi, icon, sort_order, published_at)
  select c.id, c.name_en, c.name_hi, c.icon, c.sort_order, v_now
  from public.categories c;

  insert into public.published_medicines (
    id, brand_name, generic_name, strength, form, manufacturer,
    category_id, category_name_en, category_name_hi,
    unit_label, status, mrp, show_mrp, published_at
  )
  select
    m.id, m.brand_name, m.generic_name, m.strength, m.form, m.manufacturer,
    m.category_id, c.name_en, c.name_hi, m.unit_label,
    case
      when coalesce(sellable.qty, 0) = 0 then 'not_available'
      when coalesce(sellable.qty, 0) <= m.reorder_level then 'limited'
      else 'available'
    end,
    case when m.show_mrp then m.mrp else null end,
    m.show_mrp,
    v_now
  from public.medicines m
  left join public.categories c on c.id = m.category_id
  left join lateral (
    select coalesce(sum(b.quantity), 0) as qty
    from public.medicine_batches b
    where b.medicine_id = m.id
      and (b.expiry_year * 12 + b.expiry_month) >= (extract(year from v_today)::int * 12 + extract(month from v_today)::int)
  ) sellable on true
  where m.show_on_website = true;

  select count(*) into v_licence_count    from public.published_licences;
  select count(*) into v_pharmacist_count from public.published_pharmacists;
  select count(*) into v_category_count   from public.published_categories;
  select count(*) into v_medicine_count   from public.published_medicines;

  v_summary := jsonb_build_object(
    'pharmacy', 1,
    'licences', v_licence_count,
    'pharmacists', v_pharmacist_count,
    'categories', v_category_count,
    'medicines', v_medicine_count
  );

  insert into public.publish_records (published_by, published_at, summary, result)
  values (v_uid, v_now, v_summary, 'success');

  return v_summary;
end;
$$;

revoke all on function public.publish_snapshot() from public;
grant execute on function public.publish_snapshot() to authenticated;