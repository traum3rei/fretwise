-- Run against an isolated Supabase test database as the migration owner.
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
insert into public.events(id,at,data) values ('00000000-0000-4000-8000-000000000003',1,'{"type":"settings","value":{}}');
insert into public.events(id,at,data) values ('00000000-0000-4000-8000-000000000003',1,'{"type":"settings","value":{}}') on conflict(owner,id) do nothing;
do $$ begin
 if (select count(*) from public.events)<>1 then raise exception 'idempotency/read failed';end if;
end $$;
insert into public.events(id,at,data) values
 (gen_random_uuid(),2,'{"type":"ear","value":{"unit":3,"level":1,"method":"touch","score":0.5}}'),
 (gen_random_uuid(),3,'{"type":"routine","value":{"name":"Control","minutes":30,"ids":["hover"]}}'),
 (gen_random_uuid(),4,'{"type":"technique","value":{"id":"hover","grade":"clean","full":true,"ms":8000,"bpm":60,"division":2}}');
do $$ begin
 begin
 insert into public.events(id,at,data) values (gen_random_uuid(),5,'{"type":"ear","value":{"unit":3,"level":1,"method":"touch","score":2}}');
 raise exception 'invalid ear score';
 exception when check_violation then null;
 end;
end $$;
insert into public.repertoire(item,payload) values ('artist','{"value":"sample"}');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002'  ,true);
do $$ begin
 if exists(select from public.repertoire) then raise exception 'leaked library'; end if;
 begin
 insert into public.repertoire(owner,item,payload) values ('00000000-0000-4000-8000-000000000001','genre','{}');
 raise exception 'forged library owner';
 exception when insufficient_privilege then null;
 end;
 if exists(select from public.events) then raise exception 'leaked row';end if;
 begin
 insert into public.events(owner,id,at,data) values ('00000000-0000-4000-8000-000000000001',gen_random_uuid(),1,'{"type":"settings","value":{}}');
 raise exception 'forged owner';
 exception when insufficient_privilege then null;
 end;
end $$;
select public.delete_account();
reset role;
do $$ begin
 if not exists(select from storage.buckets where id='fretwise-scores' and not public and file_size_limit=5242880) then raise exception 'expected private bucket';end if;
end $$;
do $$ begin
 if exists(select from auth.users where id='00000000-0000-4000-8000-000000000002') or not exists(select from auth.users where id='00000000-0000-4000-8000-000000000001') then raise exception 'wrong deletion';end if;
end $$;
rollback;
