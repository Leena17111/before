create table before_internal.ai_usage(
  owner uuid primary key references auth.users on delete cascade,
  day date not null, requests integer not null
);
create function public.reserve_ai_request() returns boolean language plpgsql
security definer set search_path='' as $$
declare count_today integer;
begin
 if auth.uid() is null then return false; end if;
 insert into before_internal.ai_usage as a values(auth.uid(),current_date,1)
 on conflict(owner) do update set day=current_date,
 requests=case when a.day=current_date then a.requests+1 else 1 end
 where a.day<>current_date or a.requests<10 returning requests into count_today;
 return count_today is not null;
end $$;
revoke execute on function public.reserve_ai_request() from public,anon;
grant execute on function public.reserve_ai_request() to authenticated;
