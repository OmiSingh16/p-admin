-- ============================================================================
-- 0005_seed_categories.sql
-- Built-in categories (EN + HI). No medicine seed data.
-- ============================================================================

insert into public.categories (name_en, name_hi, icon, is_builtin, sort_order) values
  ('Antibiotics', 'एंटीबायोटिक्स', 'Pill',       true, 1),
  ('Pain relief', 'दर्द निवारक',    'Bandage',    true, 2),
  ('Vitamins',    'विटामिन',        'Apple',      true, 3),
  ('Antiviral',   'एंटीवायरल',      'ShieldPlus', true, 4),
  ('Diabetes',    'डायबिटीज़',      'Syringe',    true, 5),
  ('Cardiac',     'हृदय',           'HeartPulse', true, 6),
  ('Allergy',     'एलर्जी',         'Flower2',    true, 7),
  ('Respiratory', 'श्वसन',          'Wind',       true, 8),
  ('Other',       'अन्य',           'Package',    true, 9)
on conflict (name_en) do nothing;