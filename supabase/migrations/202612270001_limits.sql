begin;
-- One row per pseudonymous bucket. Only the backend chooses the bucket.
create table folonia_private.budgets (
  bucket text primary key,
  minute timestamptz not null,
  hits integer not null
);
alter table folonia_private.budgets enable row level security;
revoke all on folonia_private.budgets from public, anon, authenticated;
create index budgets_minute on folonia_private.budgets(minute);

create function public.folonia_allow(scope_key text, capacity integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  window_start timestamptz := date_trunc('minute', statement_timestamp());
  total integer;
begin
  if capacity not between 1 and 600 or length(scope_key) not between 1 and 96
    then return false; end if;
  insert into folonia_private.budgets as b values(scope_key, window_start, 1)
  on conflict (bucket) do update set
    hits = case when b.minute < window_start then 1 else b.hits + 1 end,
    minute = greatest(b.minute,window_start)
  returning hits into total;
  if total = 1 then
    delete from folonia_private.budgets where minute < window_start - interval '1 hour';
  end if;
  return total <= capacity;
end $$;
revoke all on function public.folonia_allow(text,integer) from public, anon, authenticated;
grant execute on function public.folonia_allow(text,integer) to service_role;
commit;
