-- Originals stay out of public URLs and the frequently fetched progress feed.
insert into storage.buckets(id,name,public,file_size_limit)
values ('fretwise-scores','fretwise-scores',false,5242880);

create policy score_read on storage.objects for select to authenticated
using (bucket_id='fretwise-scores' and (select auth.uid())::text=split_part(name,'/',1));
create policy score_create on storage.objects for insert to authenticated
with check (bucket_id='fretwise-scores' and (select auth.uid())::text=split_part(name,'/',1)
 and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}$');
create policy score_remove on storage.objects for delete to authenticated
using (bucket_id='fretwise-scores' and (select auth.uid())::text=split_part(name,'/',1));

create table public.repertoire (
 owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
 item text not null check(length(item) between 1 and 150),
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<2000000),
 primary key(owner,item)
);
alter table public.repertoire enable row level security;
revoke all on public.repertoire from public,anon,authenticated;
grant select,insert,update on public.repertoire to authenticated;
create policy repertoire_mine on public.repertoire for all to authenticated
using (owner=(select auth.uid())) with check (owner=(select auth.uid()));
