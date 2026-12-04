-- 031: close two holes found in the pre-launch security check (2026-12-04).
--
-- 1. For a visitor who is not signed in, my_role() is null. Some checks were written as
--    "if not (... my_role() = 'company' and ...)" or "if my_role() not in (...)": with a null role the
--    condition is null, plpgsql treats it as false and raises nothing. A visitor with the public key could
--    edit a company page or logo, read a company dashboard, and read the anonymous talent pool.
-- 2. Supabase grants EXECUTE to anon on every new function. "revoke ... from public" does not remove that
--    grant, so anon could call functions meant for signed-in users. Anon now keeps only what the public
--    pages use.

do $$
declare
  r record;
  src text;
  patched text;
begin
  -- 1a. Company page, logo, dashboard and benchmark: a null role now counts as "not this company".
  for r in
    select p.oid, p.oid::regprocedure::text as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('save_company_page', 'set_company_logo', 'company_dashboard', 'company_benchmark')
  loop
    src := pg_get_functiondef(r.oid);
    patched := replace(src, '(my_role() = ''company'' and my_company() = cid))',
                            'coalesce(my_role() = ''company'' and my_company() = cid, false))');
    if patched = src and position('coalesce(my_role() = ''company'' and my_company() = cid, false)' in src) = 0 then
      raise exception 'Check not found in %, nothing changed', r.sig;
    end if;
    execute patched;
  end loop;

  -- 1b. Anonymous talent pool: a null role is refused.
  src := pg_get_functiondef('company_talent_pool()'::regprocedure);
  patched := replace(src, 'if my_role() not in (', 'if coalesce(my_role()::text, '''') not in (');
  if patched = src and position('coalesce(my_role()::text' in src) = 0 then
    raise exception 'Check not found in company_talent_pool(), nothing changed';
  end if;
  execute patched;
end $$;

-- 2. Anon keeps only what the public pages call: partner logos, the programme, and the company form.
revoke execute on all functions in schema public from anon;
grant execute on function public_partners(), list_sessions(),
  register_company(text, text, text, text, text, text, text, text) to anon;
-- Future functions are no longer callable by anon unless a migration grants it.
alter default privileges in schema public revoke execute on functions from anon;

insert into supabase_migrations.schema_migrations (version, name)
values ('031', 'close_anonymous_access') on conflict do nothing;
