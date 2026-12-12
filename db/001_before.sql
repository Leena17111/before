-- Apply once in a new Supabase project.
create extension if not exists vector with schema extensions;
create table public.workspaces(owner uuid primary key references auth.users on delete cascade,
 body jsonb not null check(jsonb_typeof(body)='object' and octet_length(body::text)<4000000));
alter table public.workspaces enable row level security;
create policy workspace_owner on public.workspaces for all to authenticated using(owner=auth.uid()) with check(owner=auth.uid());
grant select,insert,update,delete on public.workspaces to authenticated;
create table public.profiles(owner uuid primary key references public.workspaces on delete cascade,display_name text,lifestyle text);
create table public.preferences(owner uuid primary key references public.workspaces on delete cascade,category text,weights jsonb);
create table public.assets(owner uuid references public.workspaces on delete cascade,id text,name text not null,category text,brand text,model text,purchased date,warranty date,price numeric,primary key(owner,id));
create table public.responsibilities(owner uuid,id text,asset text,name text not null,due date not null,minutes int,cost numeric,mandatory boolean,safety boolean,primary key(owner,id),foreign key(owner,asset) references public.assets on delete cascade);
create index due_index on public.responsibilities(owner,due);
create table public.schedules(owner uuid,id text,period text,frequency integer check(frequency>0),target numeric,km_interval numeric,snooze date,primary key(owner,id),foreign key(owner,id) references public.responsibilities on delete cascade);
create table public.usage_records(owner uuid,asset text,recorded date,km numeric check(km>=0),primary key(owner,asset,recorded),foreign key(owner,asset) references public.assets on delete cascade);
create table public.completion_logs(owner uuid,id text,asset text,task text,name text,completed date,due date,primary key(owner,id),foreign key(owner,asset) references public.assets on delete cascade);
create table public.expenses(owner uuid,id text,amount numeric check(amount>=0),primary key(owner,id),foreign key(owner,id) references public.completion_logs on delete cascade);
create table public.documents(owner uuid,id text,content text,digest text,primary key(owner,id),foreign key(owner,id) references public.completion_logs on delete cascade);
create table public.document_embeddings(owner uuid,id text,embedding extensions.vector(1536),primary key(owner,id),foreign key(owner,id) references public.documents on delete cascade);
create table public.action_plans(owner uuid references public.workspaces on delete cascade,id bigint,summary text,primary key(owner,id));
create table public.notifications(owner uuid references public.workspaces on delete cascade,task text,due date,message text,primary key(owner,task,due));
create table public.maintenance_sources(id int primary key,label text);
create table public.maintenance_templates(category text primary key,name text,source int references public.maintenance_sources);
alter table public.maintenance_sources enable row level security;
alter table public.maintenance_templates enable row level security;
create policy read_sources on public.maintenance_sources for select to authenticated using(true);
create policy read_templates on public.maintenance_templates for select to authenticated using(true);
do $$ declare t text; begin
foreach t in array array['profiles','preferences','assets','responsibilities','schedules','usage_records','completion_logs','expenses','documents','document_embeddings','action_plans','notifications'] loop
execute format('alter table public.%I enable row level security',t);
execute format('create policy read_own on public.%I for select to authenticated using(owner=auth.uid())',t);
execute format('grant select on public.%I to authenticated',t);
end loop; end $$;
grant insert,update on public.document_embeddings to authenticated;
create policy own_embeddings on public.document_embeddings for all to authenticated using(owner=auth.uid()) with check(owner=auth.uid());

-- Replace projections atomically for a personal-sized collection.
create function public.project_workspace() returns trigger language plpgsql security definer set search_path='' as $$
declare b jsonb:=new.body; u uuid:=new.owner;
begin
delete from public.assets where owner=u;
delete from public.action_plans where owner=u;
insert into public.profiles values(u,b->>'name',b->>'lifestyle') on conflict(owner) do update set display_name=excluded.display_name,lifestyle=excluded.lifestyle;
insert into public.preferences values(u,b->>'preferred',b->'weights') on conflict(owner) do update set category=excluded.category,weights=excluded.weights;
insert into public.assets select u,a->>'id',a->>'name',a->>'cat',a->>'brand',a->>'model',nullif(a->>'purchased','')::date,nullif(a->>'warranty','')::date,(a->>'price')::numeric from jsonb_array_elements(b->'assets') a;
insert into public.usage_records select u,a->>'id',(r->>0)::date,(r->>1)::numeric from jsonb_array_elements(b->'assets') a cross join lateral jsonb_array_elements(a->'usage') r;
insert into public.responsibilities select u,t->>'id',t->>'asset',t->>'name',(t->>'date')::date,(t->>'time')::int,(t->>'cost')::numeric,(t->>'must')::boolean,(t->>'safety')::boolean from jsonb_array_elements(b->'tasks') t;
insert into public.schedules select u,t->>'id',t->>'repeat',(t->>'every')::int,(t->>'limit')::numeric,(t->>'interval')::numeric,nullif(t->>'snooze','')::date from jsonb_array_elements(b->'tasks') t;
insert into public.completion_logs select u,l->>'id',l->>'asset',l->>'task',l->>'name',(l->>'date')::date,nullif(l->>'due','')::date from jsonb_array_elements(b->'logs') l;
insert into public.expenses select u,l->>'id',(l->>'cost')::numeric from jsonb_array_elements(b->'logs') l where l->>'cost' is not null;
insert into public.documents select u,l->>'id',l->>'doc',l->>'hash' from jsonb_array_elements(b->'logs') l where l->>'doc' is not null;
insert into public.action_plans select u,ordinality,value from jsonb_array_elements_text(b->'plans') with ordinality;
return new; end $$;
revoke execute on function public.project_workspace() from public;
create trigger sync_workspace after insert or update on public.workspaces for each row execute function public.project_workspace();
create view public.spending with(security_invoker=true) as
with monthly as (select owner,category,date_trunc('month',completed) as month,sum(amount) as actual from public.expenses join public.completion_logs using(owner,id) join (select owner,id as asset,category from public.assets) a using(owner,asset) group by 1,2,3)
select *,sum(actual) over(partition by owner,category order by month) as cumulative from monthly;
create function public.delete_self() returns void language sql security definer set search_path='' as $$delete from auth.users where id=auth.uid()$$;
revoke execute on function public.delete_self() from public;
grant execute on function public.delete_self() to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('before','before',false,5000000,array['image/jpeg','image/png','image/webp']);
create policy own_images on storage.objects for all to authenticated using(bucket_id='before' and (storage.foldername(name))[1]=auth.uid()::text) with check(bucket_id='before' and (storage.foldername(name))[1]=auth.uid()::text);
create function public.match_documents(q extensions.vector(1536)) returns table(id text,content text)
language sql stable security invoker set search_path=public,extensions as $$
select d.id,d.content from documents d join document_embeddings e using(owner,id) where owner=auth.uid() order by embedding <=> q limit 4
$$;
grant select on public.spending to authenticated;
