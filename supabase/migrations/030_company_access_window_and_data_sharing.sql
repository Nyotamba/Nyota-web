-- 030 — Companies see candidate profiles and CVs only until a set number of months after the fair.
-- Owners set the last day of the fair and the number of months in Settings. Empty date = no limit yet.
-- Also adds the two data-sharing texts shown to students and companies. Safe to run again.

insert into site_settings (key, value) values
  ('fair_end_date', ''),
  ('company_access_months', '3'),
  ('data_sharing_students', 'To run the fair, we share your profile, your CV and your contact details with the companies taking part and with the MBA clubs that run Nyota. Companies use them only to recruit for jobs and internships.'),
  ('data_sharing_companies', 'To run the fair, we share your company details, the names and work emails of your team, your sessions and your openings with the students taking part and with the MBA clubs that run Nyota.')
on conflict (key) do nothing;

-- True while companies may still see candidate data.
create or replace function public.company_access_open() returns boolean
language sql stable security definer set search_path = public as $$
  with s as (
    select max(value) filter (where key = 'fair_end_date') as d,
           max(value) filter (where key = 'company_access_months') as m
    from site_settings
  )
  select coalesce(
    case when coalesce(d, '') !~ '^\d{4}-\d{2}-\d{2}$' then true
         else current_date <= (d::date + make_interval(months => case when coalesce(m, '') ~ '^\d{1,2}$' then m::int else 3 end))::date
    end, true)
  from s
$$;
grant execute on function public.company_access_open() to anon, authenticated;

-- Every company read of profiles, CVs (storage policy), shortlists, interests and dashboards goes through is_visible.
create or replace function public.is_visible(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from candidates c
    where c.id = cid and c.verified_at is not null and c.cv_path is not null
      and exists (select 1 from consents k where k.candidate_id = c.id and k.withdrawn_at is null)
  ) and (my_role() is distinct from 'company' or company_access_open())
$$;

-- Session registrants list names and LinkedIn whatever the profile visibility: close it for companies too.
create or replace function public.session_registrants(sid uuid)
 returns table(candidate_id uuid, name text, school text, programme text, graduation_year integer, linkedin_url text, visible boolean,
   registered_at timestamp with time zone, joined_at timestamp with time zone, attended_at timestamp with time zone,
   left_at timestamp with time zone, last_seen_at timestamp with time zone, seconds_present integer)
 language plpgsql stable security definer set search_path to 'public'
as $function$
begin
  if not is_session_organiser(sid) then raise exception 'Only the organiser can see who registered'; end if;
  if my_role() = 'company' and not company_access_open() then return; end if;
  return query
    select r.candidate_id, trim(c.first_name || ' ' || c.last_name), c.school, c.programme, c.graduation_year,
      nullif(c.linkedin_url, ''), is_visible(c.id), r.created_at, r.joined_at, r.attended_at,
      r.left_at, r.last_seen_at, r.seconds_present
    from session_registrations r join candidates c on c.id = r.candidate_id
    where r.session_id = sid order by r.created_at;
end $function$;
