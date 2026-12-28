-- Stage 1: a tiny table used only to test the connection. Safe to run twice.
create table if not exists public.app_health (
  id int primary key,
  note text not null
);
insert into public.app_health (id, note) values (1, 'ok') on conflict (id) do nothing;

alter table public.app_health enable row level security;  -- no policies: browsers get nothing
revoke all on public.app_health from anon, authenticated;
grant usage on schema public to service_role;
grant select on public.app_health to service_role;        -- only our server can read it
