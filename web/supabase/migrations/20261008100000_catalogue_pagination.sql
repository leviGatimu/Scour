-- Seek pagination finds bounded IDs first, then reuses the single offering/evidence projection.
create index institutions_catalogue_order on public.institutions(name,id) where status='published';
create function public.catalogue_page(p_level public.education_level default null,p_area_id text default null,p_on date default current_date,p_after_name text default null,p_after_id uuid default null,p_limit integer default 61) returns setof jsonb
language plpgsql stable security definer set search_path='' as $$
declare ids uuid[];bounded integer:=least(greatest(coalesce(p_limit,61),1),100);
begin
 if (p_after_name is null)<>(p_after_id is null) or length(p_after_name)>300 or length(p_area_id)>80 then raise exception 'Invalid catalogue cursor' using errcode='23514';end if;
 select array_agg(q.id order by q.name,q.id) into ids from(
 select o.id,i.name from public.offerings o join public.institutions i on i.id=o.institution_id join public.campuses c on c.id=o.campus_id
 where o.status='published' and i.status='published' and i.environment=scour_private.catalogue_environment()
 and (p_level is null or o.level=p_level)
 and (p_area_id is null or c.area_id is null or c.area_id=p_area_id or c.area_id like p_area_id||'/%' or p_area_id like c.area_id||'/%')
 and (p_after_name is null or (i.name,o.id)>(p_after_name,p_after_id))
 order by i.name,o.id limit bounded) q;
 if ids is null then return;end if;
 return query select doc from public.catalogue_offerings(p_offering_ids=>ids,p_on=>p_on,p_limit=>bounded) doc order by doc#>>'{institution,name}',doc->>'offeringId';
end $$;
revoke execute on function public.catalogue_page(public.education_level,text,date,text,uuid,integer) from public;
grant execute on function public.catalogue_page(public.education_level,text,date,text,uuid,integer) to anon,authenticated;
notify pgrst,'reload schema';
