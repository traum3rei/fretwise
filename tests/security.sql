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
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $$ begin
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
 if exists(select from auth.users where id='00000000-0000-4000-8000-000000000002') or not exists(select from auth.users where id='00000000-0000-4000-8000-000000000001') then raise exception 'wrong deletion';end if;
end $$;
rollback;
