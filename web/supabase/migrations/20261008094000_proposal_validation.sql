create or replace function scour_private.validate_proposal(p_institution uuid,p_offering uuid,p_changes jsonb,p_evidence uuid) returns void
language plpgsql security definer set search_path='' as $$
declare f jsonb; bad boolean;
begin
  if not exists(select 1 from public.offerings where id=p_offering and institution_id=p_institution and status='published') then raise exception 'Offering is outside institution scope' using errcode='23514'; end if;
  if p_changes is null or jsonb_typeof(p_changes)<>'object' or p_changes='{}'::jsonb or octet_length(p_changes::text)>12000 or exists(select 1 from jsonb_object_keys(p_changes) k where k not in ('programmeName','mode','teachingLanguages','fees')) then raise exception 'Unsupported proposal fields' using errcode='23514'; end if;
  if not exists(select 1 from public.evidence e join public.sources s on s.id=e.source_id join scour_private.evidence_scopes es on es.evidence_id=e.id where e.id=p_evidence and es.institution_id=p_institution and e.reviewed_on is not null and e.reviewed_on<=current_date and e.observed_on<=current_date and (e.effective_from is null or e.effective_from<=current_date) and (e.effective_to is null or e.effective_to>=current_date) and (e.review_due_on is null or e.review_due_on>=current_date) and s.environment=scour_private.catalogue_environment() and s.rights_status in ('permitted','synthetic')) then raise exception 'Current permitted evidence for this institution required' using errcode='23514'; end if;
  if p_changes ? 'programmeName' and (jsonb_typeof(p_changes->'programmeName')<>'string' or length(trim(p_changes->>'programmeName')) not between 2 and 200) then raise exception 'Invalid programme name' using errcode='23514'; end if;
  if p_changes ? 'mode' and (p_changes->>'mode' is null or p_changes->>'mode' not in ('day','boarding','day_and_boarding')) then raise exception 'Invalid mode' using errcode='23514'; end if;
  if p_changes ? 'teachingLanguages' then
    if jsonb_typeof(p_changes->'teachingLanguages')<>'array' or jsonb_array_length(p_changes->'teachingLanguages') not between 1 and 4 then raise exception 'Invalid teaching languages' using errcode='23514'; end if;
    if (select count(*)<>count(distinct l) from jsonb_array_elements_text(p_changes->'teachingLanguages') l) then raise exception 'Duplicate languages' using errcode='23514'; end if;
    if exists(select 1 from jsonb_array_elements_text(p_changes->'teachingLanguages') l where l is null or l not in ('en','rw','fr','sw')) then raise exception 'Unsupported language' using errcode='23514'; end if;
  end if;
  if p_changes ? 'fees' then
    if jsonb_typeof(p_changes->'fees')<>'array' or jsonb_array_length(p_changes->'fees') not between 1 and 20 then raise exception 'Invalid fee changes' using errcode='23514'; end if;
    if (select count(*)<>count(distinct x->>'feeItemId') from jsonb_array_elements(p_changes->'fees') x) then raise exception 'Duplicate fee items' using errcode='23514'; end if;
    for f in select * from jsonb_array_elements(p_changes->'fees') loop
      if jsonb_typeof(f)<>'object' or exists(select 1 from jsonb_object_keys(f) k where k not in ('feeItemId','amountMinor','status')) or not(f ?& array['feeItemId','amountMinor','status']) then raise exception 'Invalid fee fields' using errcode='23514'; end if;
      if not exists(select 1 from public.fee_items fi join public.offering_periods op on op.id=fi.offering_period_id where fi.id=(f->>'feeItemId')::uuid and op.offering_id=p_offering) then raise exception 'Fee is outside offering scope' using errcode='23514'; end if;
      if f->>'status' is null or f->>'status' not in ('supported','unknown','disputed','conflicting','not_applicable') then raise exception 'Invalid fee status' using errcode='23514'; end if;
      if f->>'amountMinor' is not null and (jsonb_typeof(f->'amountMinor')<>'string' or f->>'amountMinor' !~ '^[0-9]{1,18}$') then raise exception 'Invalid exact amount' using errcode='23514'; end if;
      if (f->>'status'='supported' and f->>'amountMinor' is null) or (f->>'status' in ('unknown','not_applicable') and f->>'amountMinor' is not null) then raise exception 'Amount and status disagree' using errcode='23514'; end if;
    end loop;
  end if;
end $$;
