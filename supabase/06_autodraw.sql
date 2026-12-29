alter table assignments add column if not exists seen_at timestamptz default now();
alter table assignments alter column seen_at drop default;
alter table settings add column if not exists budget int not null default 100;
create or replace function apply_draw(p_pairs jsonb, p_blocks jsonb) returns void language plpgsql set search_path=public as $$
begin
  lock table participants, blocks, assignments in share row exclusive mode;
  insert into blocks select least(x->>0,x->>1)::uuid, greatest(x->>0,x->>1)::uuid from jsonb_array_elements(p_blocks) x on conflict do nothing;
  delete from assignments where seen_at is null and submitted_at is null and photo_path is null;
  insert into assignments(giver_id,recipient_id) select (x->>0)::uuid,(x->>1)::uuid from jsonb_array_elements(p_pairs) x;
end $$;
create or replace function check_all_rate() returns boolean language plpgsql set search_path=public as $$
begin
  perform pg_advisory_xact_lock(hashtext('mod:all'));
  delete from rate_hits where at < now() - interval '15 minutes';
  if (select count(*) from rate_hits where key='mod:all') >= 25 then return false; end if;
  insert into rate_hits(key) values('mod:all'); return true;
end $$;
revoke execute on function apply_draw(jsonb,jsonb), check_all_rate() from public, anon, authenticated;
grant execute on function apply_draw(jsonb,jsonb), check_all_rate() to service_role;
