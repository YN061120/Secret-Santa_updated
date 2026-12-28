-- Stage 2. Run once, after 01. Safe to run again.
create table if not exists participants(
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(name) between 1 and 40),
  code_hash text not null unique, code_enc text not null,
  first_login_at timestamptz, last_seen_at timestamptz);
create table if not exists blocks(
  a uuid references participants on delete cascade,
  b uuid references participants on delete cascade,
  primary key(a,b), check (a<b));
create table if not exists assignments(
  giver_id uuid primary key references participants on delete cascade,
  recipient_id uuid not null unique references participants on delete cascade,
  drawn_at timestamptz not null default now(), submitted_at timestamptz,
  photo_path text, photo_token text unique, check (giver_id<>recipient_id));
create table if not exists settings(id int primary key check(id=1), draws_open boolean not null default false, party_at timestamptz);
insert into settings(id) values(1) on conflict do nothing;
create table if not exists history(id bigint generated always as identity primary key, at timestamptz default now(), actor text not null, action text not null);
create table if not exists access_log(id bigint generated always as identity primary key, at timestamptz default now(), actor text not null, action text not null, ip text,
  ip_link text generated always as ('https://ipinfo.io/'||ip) stored);
create table if not exists rate_hits(key text not null, at timestamptz not null default now());

create or replace function check_rate(p_key text) returns boolean language plpgsql set search_path=public as $$
begin
  perform pg_advisory_xact_lock(hashtext(p_key));
  delete from rate_hits where at < now() - interval '15 minutes';
  if (select count(*) from rate_hits where key=p_key) >= 5 then return false; end if;
  insert into rate_hits(key) values(p_key); return true;
end $$;

create or replace function set_blocks(p_id uuid, p_others uuid[]) returns void language plpgsql set search_path=public as $$
begin
  if exists(select 1 from assignments where (giver_id=p_id and recipient_id=any(p_others)) or (recipient_id=p_id and giver_id=any(p_others)))
  then raise exception 'ASSIGNED'; end if;
  delete from blocks where a=p_id or b=p_id;
  insert into blocks select distinct least(p_id,x), greatest(p_id,x) from unnest(p_others) x where x<>p_id;
end $$;

create or replace function set_party(p_local text) returns void language sql set search_path=public as
$$ update settings set party_at = nullif(p_local,'')::timestamp at time zone 'Africa/Cairo' where id=1 $$;

do $$ declare t text; begin
  foreach t in array array['participants','blocks','assignments','settings','history','access_log','rate_hits'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated, service_role', t);
  end loop; end $$;
grant select,insert,update,delete on participants,blocks,assignments,settings,rate_hits to service_role;
grant select,insert on history to service_role;
grant insert on access_log to service_role;  -- write only: the website cannot read IPs
revoke execute on function check_rate(text), set_blocks(uuid,uuid[]), set_party(text) from public, anon, authenticated;
grant execute on function check_rate(text), set_blocks(uuid,uuid[]), set_party(text) to service_role;
