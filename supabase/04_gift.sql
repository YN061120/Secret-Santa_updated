insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('gifts','gifts',false,2097152,'{image/jpeg}') on conflict (id) do nothing;
create or replace view public.gift_report with (security_invoker=true) as
select a.giver_id, g.name as sender, r.name as recipient, a.drawn_at, a.submitted_at, a.photo_path, a.photo_token
from assignments a join participants g on g.id=a.giver_id join participants r on r.id=a.recipient_id;
revoke all on public.gift_report from anon, authenticated;
grant select on public.gift_report to service_role;
