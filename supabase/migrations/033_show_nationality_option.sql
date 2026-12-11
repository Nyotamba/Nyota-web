-- 033: students can choose to show their nationality to companies (a box to tick, off by default).
-- The nationality stays in candidate_private, which companies cannot read; shown_nationality() returns it
-- only when the student ticked the box and companies can see the profile. Never used in company search.

alter table candidate_private add column if not exists show_nationality boolean not null default false;

create or replace function shown_nationality(cid uuid) returns text
language sql stable security definer set search_path = public as $$
  select p.nationalities from candidate_private p
  where p.candidate_id = cid and p.show_nationality and coalesce(p.nationalities, '') <> ''
    and (coalesce(my_role() = 'admin', false) or my_candidate() = cid or is_visible(cid))
$$;
revoke execute on function shown_nationality(uuid) from public, anon;
grant execute on function shown_nationality(uuid) to authenticated;

-- Consent text: whichever earlier wording is live becomes the new one.
update site_settings
set value = replace(replace(value,
  'Your gender and nationality, if you give them, are never shown to companies.',
  'Your gender is never shown to companies, and your nationality only if you choose to show it.'),
  'Your nationality and your gender, if you give it, are never shown to companies.',
  'Your gender is never shown to companies, and your nationality only if you choose to show it.')
where key = 'consent_text';

insert into supabase_migrations.schema_migrations (version, name)
values ('033', 'show_nationality_option') on conflict do nothing;
