-- 014: A real daily cap for the Host AI fallback (/api/host).
-- The per-instance counters in pages/api/host.js reset on every cold start and are not shared across
-- server copies, so they are not a quota. This counter lives in the database and is shared.
-- Only the server key can call holm_host_take; the table has RLS on and no policies. Safe to re-run.

begin;

create table if not exists public.holm_host_usage (
  day   date primary key,
  count int  not null default 0
);
alter table public.holm_host_usage enable row level security;

-- Count one question for today (UTC) if today is under p_limit. Returns true when the question may go.
create or replace function public.holm_host_take(p_limit int)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into holm_host_usage as u (day, count) values ((now() at time zone 'utc')::date, 1)
  on conflict (day) do update set count = u.count + 1 where u.count < p_limit
  returning u.count into n;
  return n is not null;
end $$;
revoke all on function public.holm_host_take(int) from public, anon, authenticated;
grant execute on function public.holm_host_take(int) to service_role;

commit;
