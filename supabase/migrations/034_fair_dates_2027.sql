-- 034: the 2027 fair runs 16–19 February. Dates on the site, homepage text, and the last day of the fair
-- (companies keep access to profiles and CVs for company_access_months after it).

update site_settings set value = '16–19 February 2027' where key = 'forum_date';
update site_settings set value = replace(value, 'Over two days, companies hiring for Africa', 'From 16 to 19 February, companies hiring for Africa')
where key = 'hero_text';
insert into site_settings (key, value) values ('fair_end_date', '2027-02-19')
on conflict (key) do update set value = excluded.value;

insert into supabase_migrations.schema_migrations (version, name)
values ('034', 'fair_dates_2027') on conflict do nothing;
