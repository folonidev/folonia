begin;
create extension if not exists supabase_vault with schema vault;
create schema if not exists folonia_private;
revoke all on schema folonia_private from public, anon, authenticated;

create table folonia_private.students (
  owner uuid primary key references auth.users(id) on delete cascade,
  revision uuid not null default gen_random_uuid(),
  progress jsonb not null default '{"profile":{},"cards":{},"history":[]}',
  secret_id uuid unique references vault.secrets(id),
  suffix text check (length(suffix)=4),
  constraint key_pair check ((secret_id is null) = (suffix is null))
);
alter table folonia_private.students enable row level security;
revoke all on folonia_private.students from public, anon, authenticated;

create function folonia_private.cleanup() returns trigger language plpgsql
security definer set search_path = '' as $$
begin
  if old.secret_id is not null then
    delete from vault.secrets where id = old.secret_id;
  end if;
  return old;
end $$;
create trigger cleanup_key after delete on folonia_private.students
for each row execute function folonia_private.cleanup();

-- Only the Edge Function may call this RPC. The owner always comes from Auth.
create function public.folonia_account(
  account_id uuid, operation text, payload jsonb default '{}'::jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  student folonia_private.students%rowtype;
  sid uuid;
  value text;
begin
  if operation = 'erase' then
    delete from folonia_private.students where owner=account_id;
    return '{}'::jsonb;
  end if;
  insert into folonia_private.students(owner) values(account_id) on conflict do nothing;
  select * into strict student from folonia_private.students where owner=account_id for update;
  sid := student.secret_id;
  if operation = 'read' then
    return jsonb_build_object('data',student.progress,'revision',student.revision,'suffix',student.suffix);
  elsif operation = 'save' then
    if student.revision::text is distinct from payload->>'revision' then
      return '{"conflict":true}'::jsonb;
    end if;
    update folonia_private.students set progress=payload->'data',revision=gen_random_uuid()
      where owner=account_id returning revision into student.revision;
    return jsonb_build_object('revision',student.revision);
  elsif operation = 'store' then
    value := payload->>'value';
    if value is null or length(value) not between 10 and 256 then raise exception 'invalid key'; end if;
    if sid is null then
      sid := vault.create_secret(value);
    else
      perform vault.update_secret(sid,value);
    end if;
    update folonia_private.students set secret_id=sid,suffix=right(value,4) where owner=account_id;
  elsif operation = 'remove' then
    update folonia_private.students set secret_id=null,suffix=null where owner=account_id;
    delete from vault.secrets where id=sid;
  elsif operation = 'resolve' then
    select decrypted_secret into value from vault.decrypted_secrets where id=sid;
    return jsonb_build_object('value',value);
  else
    raise exception 'unknown operation';
  end if;
  return '{}'::jsonb;
end $$;
revoke all on function public.folonia_account(uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.folonia_account(uuid,text,jsonb) to service_role;
commit;
