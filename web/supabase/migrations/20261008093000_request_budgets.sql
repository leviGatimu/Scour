create table scour_private.request_budgets(bucket text not null,action text not null,window_slot bigint not null,requests integer not null check(requests>=0),expires_at timestamptz not null,primary key(bucket,action,window_slot));
create index request_budget_expiry on scour_private.request_budgets(expires_at);
revoke all on scour_private.request_budgets from public,anon,authenticated;
create function public.consume_request_budget(p_bucket text,p_action text) returns boolean language plpgsql security definer set search_path='' as $$
declare slot bigint:=floor(extract(epoch from now())/60);limit_value integer;hits integer;global_hits integer;
begin
 if p_bucket is null or (p_bucket<>'shared-guest' and p_bucket !~ '^[a-f0-9-]{36}$') or p_action is null or p_action not in ('public','auth','operator','correction') then raise exception 'Invalid budget scope' using errcode='23514';end if;
 limit_value:=case p_action when 'public' then 300 when 'auth' then 50 when 'operator' then 100 else 10 end;
 -- Serialise the short admission check so concurrent instances cannot overrun the bounded bucket store.
 perform pg_advisory_xact_lock(839164212);
 delete from scour_private.request_budgets where expires_at<now();
 if (select count(*) from scour_private.request_budgets)>=5000 and not exists(select 1 from scour_private.request_budgets where bucket=p_bucket and action=p_action and window_slot=slot) then return false;end if;
 insert into scour_private.request_budgets(bucket,action,window_slot,requests,expires_at) values('global',p_action,slot,1,now()+interval '10 minutes') on conflict(bucket,action,window_slot) do update set requests=scour_private.request_budgets.requests+1 returning requests into global_hits;
 if global_hits>2000 then return false;end if;
 insert into scour_private.request_budgets(bucket,action,window_slot,requests,expires_at) values(p_bucket,p_action,slot,1,now()+interval '10 minutes') on conflict(bucket,action,window_slot) do update set requests=scour_private.request_budgets.requests+1 returning requests into hits;
 return hits<=limit_value;
end $$;
revoke execute on function public.consume_request_budget(text,text) from public;
grant execute on function public.consume_request_budget(text,text) to anon,authenticated;
notify pgrst,'reload schema';
