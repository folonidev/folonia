-- Run privately in Supabase SQL Editor. No keys, student records or token values.
select
  has_function_privilege('service_role','public.folonia_account(uuid,text,jsonb)','execute')
    as service_can_use_accounts,
  not has_function_privilege('anon','public.folonia_account(uuid,text,jsonb)','execute')
    and not has_function_privilege('authenticated','public.folonia_account(uuid,text,jsonb)','execute')
    as accounts_rpc_private,
  not has_schema_privilege('anon','folonia_private','usage')
    and not has_schema_privilege('authenticated','folonia_private','usage')
    as schema_private,
  (select relrowsecurity from pg_class where oid='folonia_private.students'::regclass) as students_rls,
  exists(select 1 from pg_extension where extname='supabase_vault') as vault_installed,
  case when to_regprocedure('public.folonia_allow(text,integer)') is null then false
       else has_function_privilege('service_role','public.folonia_allow(text,integer)','execute')
        and not has_function_privilege('anon','public.folonia_allow(text,integer)','execute')
        and not has_function_privilege('authenticated','public.folonia_allow(text,integer)','execute')
  end as rates_ready;
