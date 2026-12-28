create or replace function set_assignment(p_giver uuid, p_recipient uuid) returns text language plpgsql set search_path=public as $$
begin
  lock table participants, blocks, assignments in share row exclusive mode;
  if p_giver = p_recipient then return 'SELF'; end if;
  if exists(select 1 from blocks where (a=p_giver and b=p_recipient) or (a=p_recipient and b=p_giver)) then return 'BLOCKED'; end if;
  if exists(select 1 from assignments where recipient_id=p_recipient and giver_id<>p_giver) then return 'TAKEN'; end if;
  if exists(select 1 from assignments where giver_id=p_giver and recipient_id=p_recipient) then return 'SAME'; end if;
  delete from assignments where giver_id=p_giver;
  insert into assignments(giver_id, recipient_id) values(p_giver, p_recipient);
  return 'OK';
end $$;
revoke execute on function set_assignment(uuid,uuid) from public, anon, authenticated;
grant execute on function set_assignment(uuid,uuid) to service_role;
