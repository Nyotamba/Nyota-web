-- 032: longer role and sector lists for the student profile (students can also type their own under "Other"),
-- and nationality is now required: the consent text says so. Admins can still edit the lists in Admin → Lists.

insert into profile_options (kind, name) values
  ('function', 'Strategy'),
  ('function', 'Business development'),
  ('function', 'Finance'),
  ('function', 'Investment'),
  ('function', 'Operations'),
  ('function', 'Product'),
  ('function', 'Marketing'),
  ('function', 'Consulting'),
  ('function', 'General management'),
  ('function', 'Corporate finance'),
  ('function', 'Investment banking'),
  ('function', 'Private equity'),
  ('function', 'Venture capital'),
  ('function', 'Asset management'),
  ('function', 'Sales'),
  ('function', 'Supply chain & logistics'),
  ('function', 'Human resources'),
  ('function', 'Technology & data'),
  ('function', 'Project management'),
  ('function', 'Entrepreneurship'),
  ('function', 'Impact & sustainability'),
  ('function', 'Public policy & development'),
  ('sector', 'Energy'),
  ('sector', 'Infrastructure'),
  ('sector', 'Financial services'),
  ('sector', 'Consumer goods'),
  ('sector', 'Healthcare'),
  ('sector', 'Agriculture'),
  ('sector', 'Banking'),
  ('sector', 'Private equity & venture capital'),
  ('sector', 'Insurance'),
  ('sector', 'Fintech'),
  ('sector', 'Consulting'),
  ('sector', 'Technology'),
  ('sector', 'Telecoms'),
  ('sector', 'Mining & metals'),
  ('sector', 'Oil & gas'),
  ('sector', 'Real estate & construction'),
  ('sector', 'Manufacturing & industry'),
  ('sector', 'Logistics & transport'),
  ('sector', 'Retail & e-commerce'),
  ('sector', 'Media & entertainment'),
  ('sector', 'Education'),
  ('sector', 'Pharmaceuticals & life sciences'),
  ('sector', 'Hospitality & tourism'),
  ('sector', 'Public sector'),
  ('sector', 'Development finance & NGOs')
on conflict do nothing;

update site_settings
set value = replace(value, 'Your gender and nationality, if you give them, are never shown to companies.',
                           'Your nationality and your gender, if you give it, are never shown to companies.')
where key = 'consent_text';

insert into supabase_migrations.schema_migrations (version, name)
values ('032', 'longer_lists_and_required_nationality') on conflict do nothing;
