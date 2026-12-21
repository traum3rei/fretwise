create table public.events(
 owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
 id uuid not null,
 at bigint not null check(at>0),
 data jsonb not null check(coalesce(
 jsonb_typeof(data->'value')='object' and data->>'type' in ('settings','attempt','save')
 and (data->>'type'<>'attempt' or (jsonb_typeof(data#>'{value,ok}')='boolean' and
 jsonb_typeof(data#>'{value,ms}')='number' and data#>>'{value,source}' in ('touch','audio')
 and length(data#>>'{value,concept}') between 1 and 200)),false) and octet_length(data::text)<50000),
 primary key(owner,id)
);
create index events_timeline on public.events(owner,at,id);
create index events_concept on public.events(owner,(data#>>'{value,concept}'),at);
alter table public.events enable row level security;
revoke all on public.events from public, anon, authenticated;
grant select,insert on public.events to authenticated;
create policy read_mine on public.events for select to authenticated using ((select auth.uid())=owner);
create policy write_mine on public.events for insert to authenticated with check ((select auth.uid())=owner);
create function public.delete_account() returns void language sql security definer set search_path='' as $$
 delete from auth.users where id=auth.uid();
$$;
revoke all on function public.delete_account() from public,anon;
grant execute on function public.delete_account() to authenticated;

-- Read models use the caller's row-level policies (PostgreSQL 15+).
create view public.practice_sessions with (security_invoker=true) as
select owner, data#>>'{value,session}' as session_id, min(at) as started_ms,
       max(at) as last_ms, count(*) as attempts,
       count(*) filter(where data#>>'{value,ok}'='true') as correct
from public.events where data->>'type'='attempt'
group by owner,data#>>'{value,session}';

create view public.lesson_progress with (security_invoker=true) as
select owner, data#>>'{value,lesson}' as lesson, count(*) as correct, count(*)>=3 as completed
from public.events where data->>'type'='attempt' and data#>>'{value,ok}'='true'
and data#>>'{value,lesson}'<>''
group by owner,data#>>'{value,lesson}';

create view public.preferences with (security_invoker=true) as
select distinct on(owner) owner, data->'value' as settings from public.events
where data->>'type'='settings' order by owner,at desc,id desc;

create view public.practice_presets with (security_invoker=true) as
select owner,id,at,data->'value' as preset from public.events where data->>'type'='save';
revoke all on public.preferences,public.practice_presets,public.lesson_progress,public.practice_sessions from public,anon,authenticated;
grant select on public.preferences,public.practice_presets,public.lesson_progress,public.practice_sessions to authenticated;
