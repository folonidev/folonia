// Real PostgreSQL execution with stand-ins for the Auth table and Vault extension.
import { PGlite } from "npm:@electric-sql/pglite@0.3.14";
Deno.test("Account RPC permissions, concurrent updates and credential lifecycle", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
  create role authenticated;
  create role anon;
  create role service_role;
  create schema auth;
  create table auth.users(id uuid primary key);
  create schema vault;
  create table vault.secrets(id uuid primary key default gen_random_uuid(), demo text);
  create view vault.decrypted_secrets as select id,demo as decrypted_secret from vault.secrets;
  create function vault.create_secret(text) returns uuid language sql as $$
    insert into vault.secrets(demo) values ($1) returning id
  $$;
  create function vault.update_secret(uuid,text) returns void language sql as $$
    update vault.secrets set demo=$2 where id=$1
  $$;`);
    const sql = await Deno.readTextFile(
      "supabase/migrations/202612260001_folonia.sql",
    );
    await db.exec(sql.replace(/^create extension .*;$/m, ""));
    await db.exec(`
   do $$
    declare
     u uuid:=gen_random_uuid();
     other_user uuid:=gen_random_uuid();
     revision jsonb;
     res jsonb;
    begin
     assert not has_function_privilege('authenticated','public.folonia_account(uuid,text,jsonb)','execute');
     assert not has_function_privilege('anon','public.folonia_account(uuid,text,jsonb)','execute');
     assert has_function_privilege('service_role','public.folonia_account(uuid,text,jsonb)','execute');
     insert into auth.users values(u),(other_user);
     revision:=public.folonia_account(u,'read')->'revision';
     res:=public.folonia_account(u,'save',jsonb_build_object('revision',revision,'data','{}'::jsonb));
     assert res->'revision'<>revision;
     assert public.folonia_account(u,'save',jsonb_build_object('revision',revision))->>'conflict'='true';
     perform public.folonia_account(u,'store','{"value":"dummy_value_0011"}');
     assert public.folonia_account(u,'read')->>'suffix'='0011';
     assert public.folonia_account(other_user,'resolve')->>'value' is null;
     perform public.folonia_account(u,'store','{"value":"dummy_value_0022"}');
     assert public.folonia_account(u,'resolve')->>'value'='dummy_value_0022';
     assert (select count(*) from vault.secrets)=1;
     perform public.folonia_account(u,'remove');
     assert (select count(*) from vault.secrets)=0;
     perform public.folonia_account(u,'store','{"value":"dummy_value_0033"}');
     delete from auth.users where id=u;
     assert (select count(*) from vault.secrets)=0;
    end $$;`);
  } finally {
    await db.close();
  }
});
