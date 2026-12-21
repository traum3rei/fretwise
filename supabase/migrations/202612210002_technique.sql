-- Keep events and its owner policies. No existing row or view changes.
alter table public.events drop constraint events_data_check;
alter table public.events add constraint events_data_check check(
 octet_length(data::text)<50000 and coalesce(jsonb_typeof(data->'value')='object' and
 case data->>'type'
 when 'attempt' then jsonb_typeof(data#>'{value,ok}')='boolean' and
 jsonb_typeof(data#>'{value,ms}')='number' and data#>>'{value,source}' in ('touch','audio')
 and length(data#>>'{value,concept}') between 1 and 200
 when 'settings' then true
 when 'save' then true
 when 'ear' then data#>>'{value,method}' in ('recognition','touch','instrument','tap') and
 jsonb_typeof(data#>'{value,score}')='number' and (data#>>'{value,score}')::numeric between 0 and 1 and
 jsonb_typeof(data#>'{value,unit}')='number' and jsonb_typeof(data#>'{value,level}')='number'
 when 'routine' then jsonb_typeof(data#>'{value,ids}')='array' and
 length(data#>>'{value,name}') between 1 and 70 and jsonb_typeof(data#>'{value,minutes}')='number'
 when 'technique' then length(data#>>'{value,id}') between 1 and 100 and
 data#>>'{value,grade}' in ('clean','uneven','tense','audio','uncertain') and
 jsonb_typeof(data#>'{value,full}')='boolean' and jsonb_typeof(data#>'{value,ms}')='number' and
 jsonb_typeof(data#>'{value,bpm}')='number' and jsonb_typeof(data#>'{value,division}')='number'
 else false end,false));
create index events_technique_history on public.events(owner,(data#>>'{value,id}'),at)
where data->>'type'='technique';
