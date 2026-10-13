create table public.correction_reports(
 id uuid primary key default gen_random_uuid(),institution_id uuid not null references public.institutions(id),offering_id uuid not null references public.offerings(id),
 fact_reference text not null check(length(fact_reference) between 2 and 100),description text not null check(length(description) between 10 and 2000),source_note text check(length(source_note)<=1000),
 status text not null default 'new' check(status in ('new','reviewing','closed')),decision_reason text,decided_by uuid references auth.users(id),created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create index correction_queue on public.correction_reports(institution_id,status,created_at);
alter table public.correction_reports enable row level security;
revoke all on public.correction_reports from public,anon,authenticated;
grant select on public.correction_reports to authenticated;
create policy correction_reviewer_read on public.correction_reports for select to authenticated using(scour_private.is_reviewer(institution_id));
create function public.submit_correction(p_offering uuid,p_fact text,p_description text,p_source text) returns uuid
language plpgsql security definer set search_path='' as $$
declare institution uuid;result uuid;
begin
 select institution_id into institution from public.offerings where id=p_offering;
 if not scour_private.is_public_offering(p_offering) then raise exception 'Offering unavailable' using errcode='23514';end if;
 insert into public.correction_reports(institution_id,offering_id,fact_reference,description,source_note) values(institution,p_offering,p_fact,p_description,p_source) returning id into result;
 insert into scour_private.audit_events(actor_id,action,entity_type,entity_id) values(auth.uid(),'correction_received','correction',result);return result;
end $$;
create function public.decide_correction(p_id uuid,p_status text,p_reason text) returns uuid
language plpgsql security definer set search_path='' as $$
declare r public.correction_reports;
begin
 select * into r from public.correction_reports where id=p_id for update;
 if not found or not scour_private.is_reviewer(r.institution_id) then raise exception 'Scoped reviewer with MFA required' using errcode='42501';end if;
 if p_status is null or p_status not in ('reviewing','closed') or p_reason is null or length(trim(p_reason)) not between 10 and 2000 then raise exception 'Status and reason required' using errcode='23514';end if;
 if r.status='closed' then raise exception 'Correction already closed' using errcode='40001';end if;
 update public.correction_reports set status=p_status,decision_reason=p_reason,decided_by=auth.uid(),updated_at=now() where id=r.id;
 insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),'correction_'||p_status,'correction',r.id,jsonb_build_object('reason',p_reason));return r.id;
end $$;
create table public.import_batches(
 id uuid primary key default gen_random_uuid(),author_id uuid not null references auth.users(id),institution_id uuid not null references public.institutions(id),source_note text not null check(length(source_note) between 10 and 2000),
 status text not null default 'staged' check(status in ('staged','submitted')),created_at timestamptz not null default now(),submitted_at timestamptz
);
create table public.import_rows(
 id uuid primary key default gen_random_uuid(),batch_id uuid not null references public.import_batches(id),row_number integer not null check(row_number between 1 and 50),payload jsonb not null,
 validation_error text,proposal_id uuid references public.school_proposals(id),unique(batch_id,row_number)
);
alter table public.import_batches enable row level security;
alter table public.import_rows enable row level security;
revoke all on public.import_batches,public.import_rows from public,anon,authenticated;
grant select on public.import_batches,public.import_rows to authenticated;
create policy import_batch_read on public.import_batches for select to authenticated using((author_id=auth.uid() and scour_private.is_member(institution_id)) or scour_private.is_reviewer(institution_id));
create policy import_row_read on public.import_rows for select to authenticated using(exists(select 1 from public.import_batches b where b.id=batch_id));
create function public.stage_import(p_institution uuid,p_source text,p_rows jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare result uuid;r jsonb;n integer:=0;failure text;seen uuid[]:='{}';offering uuid;campus uuid;
begin
 if auth.uid() is null or (not scour_private.is_member(p_institution) and not scour_private.is_reviewer(p_institution)) then raise exception 'Scoped authority required' using errcode='42501';end if;
 if p_rows is null or jsonb_typeof(p_rows)<>'array' or jsonb_array_length(p_rows) not between 1 and 50 or octet_length(p_rows::text)>12000 then raise exception 'Import must contain 1-50 bounded rows' using errcode='23514';end if;
 insert into public.import_batches(author_id,institution_id,source_note) values(auth.uid(),p_institution,p_source) returning id into result;
 for r in select * from jsonb_array_elements(p_rows) loop
  n:=n+1;failure:=null;
  begin
   if jsonb_typeof(r)<>'object' or exists(select 1 from jsonb_object_keys(r) k where k not in ('offeringId','baseVersion','changes','evidenceId','reason')) then raise exception 'Unsupported row fields' using errcode='23514';end if;
   offering:=(r->>'offeringId')::uuid;
   if offering is null or offering=any(seen) then raise exception 'Missing or duplicate offering' using errcode='23514';end if;seen:=array_append(seen,offering);
   perform scour_private.validate_proposal(p_institution,offering,r->'changes',(r->>'evidenceId')::uuid);
   if r->>'baseVersion' is null or not exists(select 1 from public.institutions where id=p_institution and version=(r->>'baseVersion')::integer) then raise exception 'Missing or stale base version' using errcode='23514';end if;
   if r->>'reason' is null or length(trim(r->>'reason')) not between 10 and 2000 then raise exception 'Reason required' using errcode='23514';end if;
  exception when check_violation or invalid_text_representation or numeric_value_out_of_range or not_null_violation then
   failure:='Invalid row: check fields, scope, duplicates, current evidence, amounts and base version.';
  end;
  insert into public.import_rows(batch_id,row_number,payload,validation_error) values(result,n,r,failure);
 end loop;
 insert into scour_private.audit_events(actor_id,action,entity_type,entity_id) values(auth.uid(),'import_staged','import',result);return result;
end $$;
create function public.submit_import(p_batch uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare b public.import_batches;r public.import_rows;pid uuid;
begin
 select * into b from public.import_batches where id=p_batch for update;
 if not found or b.author_id<>auth.uid() or (not scour_private.is_member(b.institution_id) and not scour_private.is_reviewer(b.institution_id)) then raise exception 'Batch author with active scoped authority required' using errcode='42501';end if;
 if b.status='submitted' then return b.id;end if;
 if exists(select 1 from public.import_rows where batch_id=b.id and validation_error is not null) then raise exception 'Resolve all quarantined rows by staging a corrected batch' using errcode='23514';end if;
 for r in select * from public.import_rows where batch_id=b.id order by row_number loop
  perform scour_private.validate_proposal(b.institution_id,(r.payload->>'offeringId')::uuid,r.payload->'changes',(r.payload->>'evidenceId')::uuid);
  if not exists(select 1 from public.institutions where id=b.institution_id and version=(r.payload->>'baseVersion')::integer) then raise exception 'Version changed since staging' using errcode='40001';end if;
  insert into public.school_proposals(author_id,institution_id,offering_id,base_version,changes,evidence_id,reason,status) values(auth.uid(),b.institution_id,(r.payload->>'offeringId')::uuid,(r.payload->>'baseVersion')::integer,r.payload->'changes',(r.payload->>'evidenceId')::uuid,r.payload->>'reason','submitted') returning id into pid;
  update public.import_rows set proposal_id=pid where id=r.id;
 end loop;
 update public.import_batches set status='submitted',submitted_at=now() where id=b.id;
 insert into scour_private.audit_events(actor_id,action,entity_type,entity_id) values(auth.uid(),'import_submitted_for_review','import',b.id);return b.id;
end $$;
-- New evidence can be recorded only by an assigned reviewer. Source rights and dates are explicit.
create function public.record_reviewed_evidence(p_institution uuid,p_title text,p_summary text,p_rights text,p_observed date,p_effective_from date,p_effective_to date,p_review_due date) returns uuid
language plpgsql security definer set search_path='' as $$
declare src uuid;result uuid;env public.catalogue_environment;
begin
 if not scour_private.is_reviewer(p_institution) then raise exception 'Scoped reviewer with MFA required' using errcode='42501';end if;
 env:=scour_private.catalogue_environment();
 if p_rights is null or (env='production' and p_rights<>'permitted') or (env='synthetic' and p_rights<>'synthetic') or p_observed is null or p_observed>current_date or p_review_due is null or p_review_due<current_date then raise exception 'Permitted rights and valid current review dates required' using errcode='23514';end if;
 insert into public.sources(environment,kind,title,rights_status,obtained_on) values(env,case when env='synthetic' then 'synthetic_fixture'::public.source_kind else 'school_submission'::public.source_kind end,p_title,p_rights::public.rights_status,p_observed) returning id into src;
 insert into public.evidence(source_id,public_summary,observed_on,reviewed_on,effective_from,effective_to,review_due_on) values(src,p_summary,p_observed,current_date,p_effective_from,p_effective_to,p_review_due) returning id into result;
 insert into scour_private.evidence_scopes(evidence_id,institution_id) values(result,p_institution);
 insert into scour_private.audit_events(actor_id,action,entity_type,entity_id) values(auth.uid(),'evidence_reviewed','evidence',result);return result;
end $$;
revoke execute on function public.submit_correction(uuid,text,text,text) from public;
grant execute on function public.submit_correction(uuid,text,text,text) to anon,authenticated;
revoke execute on function public.decide_correction(uuid,text,text),public.stage_import(uuid,text,jsonb),public.submit_import(uuid),public.record_reviewed_evidence(uuid,text,text,text,date,date,date,date) from public,anon;
grant execute on function public.decide_correction(uuid,text,text),public.stage_import(uuid,text,jsonb),public.submit_import(uuid),public.record_reviewed_evidence(uuid,text,text,text,date,date,date,date) to authenticated;
notify pgrst,'reload schema';
