create table public.delivery_preferences(
 owner uuid primary key references auth.users on delete cascade,
 email_enabled boolean not null default false,
 subscription jsonb check(octet_length(subscription::text)<4096)
);
alter table public.delivery_preferences enable row level security;
grant select,insert,update,delete on public.delivery_preferences to authenticated;
create policy own_delivery on public.delivery_preferences for all to authenticated using(owner=auth.uid()) with check(owner=auth.uid());
alter table public.notifications add column emailed boolean default false,add column pushed boolean default false;
create function public.pending_delivery() returns table(owner uuid,task text,due date,email text,subscription jsonb)
language sql security definer set search_path='' as $$
 select n.owner,n.task,n.due,
 case when p.email_enabled and not n.emailed and u.email_confirmed_at is not null then u.email::text end,
 case when not n.pushed then p.subscription end
 from public.notifications n join public.delivery_preferences p using(owner)
 join auth.users u on u.id=n.owner
 join public.responsibilities r on r.owner=n.owner and r.id=n.task and r.due=n.due
 join public.schedules s on s.owner=n.owner and s.id=n.task
 where coalesce(s.snooze,n.due)<=(now() at time zone 'Asia/Kuala_Lumpur')::date
 and ((p.email_enabled and not n.emailed) or (p.subscription is not null and not n.pushed))
$$;
revoke execute on function public.pending_delivery() from public,authenticated,anon;
grant execute on function public.pending_delivery() to service_role;
grant select,update on public.notifications to service_role;
