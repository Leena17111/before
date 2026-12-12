-- Optional after enabling Supabase Cron
select cron.schedule('before-due','0 0 * * *',$$
insert into public.notifications
select r.owner,r.id,r.due,r.name from public.responsibilities r join public.schedules s using(owner,id)
where r.due<=(now() at time zone 'Asia/Kuala_Lumpur')::date and coalesce(s.snooze,r.due)<=(now() at time zone 'Asia/Kuala_Lumpur')::date
on conflict do nothing;
$$);
