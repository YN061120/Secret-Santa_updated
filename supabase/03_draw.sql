-- Stage 3. Run once, after 02. Safe to run again.
create unique index if not exists participants_name_ci on participants(lower(name));

create or replace function draw_data() returns jsonb language sql stable set search_path=public as $$
  select jsonb_build_object(
    'ids', coalesce((select jsonb_agg(id order by id) from participants), '[]'::jsonb),
    'blocks', coalesce((select jsonb_agg(jsonb_build_array(a,b) order by a,b) from blocks), '[]'::jsonb),
    'done', coalesce((select jsonb_agg(jsonb_build_array(giver_id,recipient_id) order by giver_id) from assignments), '[]'::jsonb))
$$;
create or replace function draw_state() returns jsonb language sql stable set search_path=public as
$$ select draw_data() || jsonb_build_object('fp', md5(draw_data()::text)) $$;

-- Atomic save: nothing else can change these tables until it finishes.
create or replace function commit_draw(p_giver uuid, p_recipient uuid, p_fp text) returns text language plpgsql set search_path=public as $$
begin
  lock table participants, blocks, assignments in share row exclusive mode;
  if not (select draws_open from settings where id=1) then return 'CLOSED'; end if;
  if exists(select 1 from assignments where giver_id=p_giver) then return 'DONE'; end if;
  if md5(draw_data()::text) <> p_fp then return 'RETRY'; end if;
  insert into assignments(giver_id, recipient_id) values(p_giver, p_recipient);
  return 'OK';
end $$;
revoke execute on function draw_data(), draw_state(), commit_draw(uuid,uuid,text) from public, anon, authenticated;
grant execute on function draw_data(), draw_state(), commit_draw(uuid,uuid,text) to service_role;

-- A whole group can share one Wi-Fi, so participants get 30 tries per 15 minutes (moderator stays at 5).
create or replace function check_user_rate(p_key text) returns boolean language plpgsql set search_path=public as $$
begin
  perform pg_advisory_xact_lock(hashtext(p_key));
  delete from rate_hits where at < now() - interval '15 minutes';
  if (select count(*) from rate_hits where key=p_key) >= 30 then return false; end if;
  insert into rate_hits(key) values(p_key); return true;
end $$;
revoke execute on function check_user_rate(text) from public, anon, authenticated;
grant execute on function check_user_rate(text) to service_role;
