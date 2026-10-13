-- Actor-scoped workflows. No client role metadata can grant membership or review rights.
create table scour_private.reviewer_assignments (
  user_id uuid not null references auth.users(id),
  institution_id uuid not null references public.institutions(id),
  revoked_at timestamptz,
  primary key(user_id, institution_id)
);
create table public.school_memberships (
  user_id uuid not null references auth.users(id),
  institution_id uuid not null references public.institutions(id),
  campus_id uuid,
  approved_by uuid not null references auth.users(id),
  approved_at timestamptz not null default now(),
  revoked_at timestamptz,
  primary key(user_id,institution_id),
  foreign key(campus_id,institution_id) references public.campuses(id,institution_id)
);
create table public.school_claims (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null references auth.users(id),
  institution_id uuid not null references public.institutions(id),
  campus_id uuid,
  role_description text not null check(length(role_description) between 5 and 500),
  authority_note text not null check(length(authority_note) between 10 and 2000),
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  decision_reason text,
  decided_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  foreign key(campus_id,institution_id) references public.campuses(id,institution_id)
);
create unique index claims_pending_scope on public.school_claims(applicant_id,institution_id) where status='pending';
create table public.school_proposals (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id),
  institution_id uuid not null references public.institutions(id),
  offering_id uuid not null references public.offerings(id),
  base_version integer not null check(base_version>=1),
  changes jsonb not null check(jsonb_typeof(changes)='object' and octet_length(changes::text)<=12000),
  evidence_id uuid not null references public.evidence(id),
  reason text not null check(length(reason) between 10 and 2000),
  status text not null default 'draft' check(status in ('draft','submitted','returned','approved','rejected')),
  decision_reason text,
  decided_by uuid references auth.users(id),
  publication_id uuid references public.publications(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index proposals_queue on public.school_proposals(institution_id,status,created_at);
create table scour_private.evidence_scopes (
  evidence_id uuid not null references public.evidence(id),
  institution_id uuid not null references public.institutions(id),
  primary key(evidence_id,institution_id)
);
-- Existing synthetic evidence is shared by the fixture pack and is scoped to its referenced schools.
insert into scour_private.evidence_scopes
select identity_evidence_id,id from public.institutions where identity_evidence_id is not null
union select location_evidence_id,institution_id from public.campuses where location_evidence_id is not null
union select f.evidence_id,o.institution_id from public.fee_items f join public.offering_periods p on p.id=f.offering_period_id join public.offerings o on o.id=p.offering_id where f.evidence_id is not null
union select p.fee_schedule_evidence_id,o.institution_id from public.offering_periods p join public.offerings o on o.id=p.offering_id where p.fee_schedule_evidence_id is not null
union select e.evidence_id,o.institution_id from public.entry_requirements e join public.offerings o on o.id=e.offering_id where e.evidence_id is not null
union select f.evidence_id,o.institution_id from public.support_facts f join public.offerings o on o.id=f.offering_id where f.evidence_id is not null;

create function scour_private.is_reviewer(p_institution uuid) returns boolean
language sql stable security definer set search_path=''
as $$ select auth.uid() is not null and coalesce(auth.jwt()->>'aal','aal1')='aal2' and exists(select 1 from scour_private.reviewer_assignments r where r.user_id=auth.uid() and r.institution_id=p_institution and r.revoked_at is null) $$;
create function scour_private.is_member(p_institution uuid,p_campus uuid default null) returns boolean
language sql stable security definer set search_path=''
as $$ select auth.uid() is not null and exists(select 1 from public.school_memberships m where m.user_id=auth.uid() and m.institution_id=p_institution and m.revoked_at is null and (m.campus_id is null or m.campus_id=p_campus)) $$;

alter table public.school_memberships enable row level security;
alter table public.school_claims enable row level security;
alter table public.school_proposals enable row level security;
revoke all on public.school_memberships,public.school_claims,public.school_proposals from anon,authenticated;
grant select on public.school_memberships,public.school_claims,public.school_proposals to authenticated;
create policy membership_read on public.school_memberships for select to authenticated using(user_id=auth.uid() or scour_private.is_reviewer(institution_id));
create policy claim_read on public.school_claims for select to authenticated using(applicant_id=auth.uid() or scour_private.is_reviewer(institution_id));
create policy proposal_read on public.school_proposals for select to authenticated using(scour_private.is_member(institution_id,(select campus_id from public.offerings where id=offering_id)) or scour_private.is_reviewer(institution_id));

create function public.submit_school_claim(p_institution uuid,p_campus uuid,p_role text,p_note text) returns uuid
language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode='42501'; end if;
  if not scour_private.is_public_institution(p_institution) then raise exception 'Institution unavailable' using errcode='23514'; end if;
  insert into public.school_claims(applicant_id,institution_id,campus_id,role_description,authority_note) values(auth.uid(),p_institution,p_campus,p_role,p_note) returning id into result;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id) values(auth.uid(),'claim_submitted','claim',result);
  return result;
end $$;
create function public.decide_school_claim(p_claim uuid,p_approve boolean,p_reason text,p_independent_check text) returns uuid
language plpgsql security definer set search_path='' as $$
declare c public.school_claims;
begin
  select * into c from public.school_claims where id=p_claim for update;
  if not found or not scour_private.is_reviewer(c.institution_id) or c.applicant_id=auth.uid() then raise exception 'Independent scoped reviewer with MFA required' using errcode='42501'; end if;
  if p_reason is null or length(trim(p_reason)) not between 10 and 2000 or p_independent_check is null or length(trim(p_independent_check)) not between 10 and 2000 then raise exception 'Reason and independent authority check required' using errcode='23514'; end if;
  if c.status<>'pending' then
    if c.status=(case when p_approve then 'approved' else 'rejected' end) then return c.id; end if;
    raise exception 'Claim already decided' using errcode='40001';
  end if;
  if p_approve then
    insert into public.school_memberships(user_id,institution_id,campus_id,approved_by) values(c.applicant_id,c.institution_id,c.campus_id,auth.uid())
    on conflict(user_id,institution_id) do update set campus_id=excluded.campus_id,approved_by=excluded.approved_by,approved_at=now(),revoked_at=null;
  end if;
  update public.school_claims set status=case when p_approve then 'approved' else 'rejected' end,decision_reason=p_reason,decided_by=auth.uid(),decided_at=now() where id=c.id;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),'claim_decided','claim',c.id,jsonb_build_object('approved',p_approve,'independentCheck',p_independent_check,'reason',p_reason));
  return c.id;
end $$;
create function public.revoke_school_membership(p_user uuid,p_institution uuid,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not scour_private.is_reviewer(p_institution) then raise exception 'Scoped reviewer with MFA required' using errcode='42501'; end if;
  if p_reason is null or length(trim(p_reason)) not between 10 and 2000 then raise exception 'Reason required' using errcode='23514'; end if;
  update public.school_memberships set revoked_at=now() where user_id=p_user and institution_id=p_institution;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),'membership_revoked','institution',p_institution,jsonb_build_object('userId',p_user,'reason',p_reason));
end $$;

create function scour_private.validate_proposal(p_institution uuid,p_offering uuid,p_changes jsonb,p_evidence uuid) returns void
language plpgsql security definer set search_path='' as $$
declare f jsonb; bad boolean;
begin
  if not exists(select 1 from public.offerings where id=p_offering and institution_id=p_institution and status='published') then raise exception 'Offering is outside institution scope' using errcode='23514'; end if;
  if jsonb_typeof(p_changes)<>'object' or p_changes='{}'::jsonb or octet_length(p_changes::text)>12000 or exists(select 1 from jsonb_object_keys(p_changes) k where k not in ('programmeName','mode','teachingLanguages','fees')) then raise exception 'Unsupported proposal fields' using errcode='23514'; end if;
  if not exists(select 1 from public.evidence e join public.sources s on s.id=e.source_id join scour_private.evidence_scopes es on es.evidence_id=e.id where e.id=p_evidence and es.institution_id=p_institution and e.reviewed_on is not null and e.observed_on<=current_date and (e.effective_from is null or e.effective_from<=current_date) and (e.effective_to is null or e.effective_to>=current_date) and (e.review_due_on is null or e.review_due_on>=current_date) and s.environment=scour_private.catalogue_environment() and s.rights_status in ('permitted','synthetic')) then raise exception 'Current permitted evidence for this institution required' using errcode='23514'; end if;
  if p_changes ? 'programmeName' and (jsonb_typeof(p_changes->'programmeName')<>'string' or length(trim(p_changes->>'programmeName')) not between 2 and 200) then raise exception 'Invalid programme name' using errcode='23514'; end if;
  if p_changes ? 'mode' and (p_changes->>'mode' is null or p_changes->>'mode' not in ('day','boarding','day_and_boarding')) then raise exception 'Invalid mode' using errcode='23514'; end if;
  if p_changes ? 'teachingLanguages' then
    if jsonb_typeof(p_changes->'teachingLanguages')<>'array' or jsonb_array_length(p_changes->'teachingLanguages') not between 1 and 4 then raise exception 'Invalid teaching languages' using errcode='23514'; end if;
    if exists(select 1 from jsonb_array_elements_text(p_changes->'teachingLanguages') l where l not in ('en','rw','fr','sw')) then raise exception 'Unsupported language' using errcode='23514'; end if;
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

create function public.save_school_proposal(p_id uuid,p_institution uuid,p_offering uuid,p_base_version integer,p_changes jsonb,p_evidence uuid,p_reason text,p_submit boolean default false) returns uuid
language plpgsql security definer set search_path='' as $$
declare campus uuid; result uuid; old public.school_proposals;
begin
  select campus_id into campus from public.offerings where id=p_offering and institution_id=p_institution;
  -- Lock membership so a concurrent revocation cannot pass between authority check and write.
  perform 1 from public.school_memberships where user_id=auth.uid() and institution_id=p_institution and revoked_at is null and (campus_id is null or campus_id=campus) for share;
  if not found then raise exception 'Approved scoped membership required' using errcode='42501'; end if;
  if p_reason is null or length(trim(p_reason)) not between 10 and 2000 then raise exception 'Reason required' using errcode='23514'; end if;
  perform scour_private.validate_proposal(p_institution,p_offering,p_changes,p_evidence);
  if not exists(select 1 from public.institutions where id=p_institution and version=p_base_version and status='published') then raise exception 'Published version changed; refresh and reconcile' using errcode='40001'; end if;
  if p_id is null then
    insert into public.school_proposals(author_id,institution_id,offering_id,base_version,changes,evidence_id,reason,status) values(auth.uid(),p_institution,p_offering,p_base_version,p_changes,p_evidence,p_reason,case when p_submit then 'submitted' else 'draft' end) returning id into result;
  else
    select * into old from public.school_proposals where id=p_id for update;
    if not found or old.author_id<>auth.uid() or old.institution_id<>p_institution or old.offering_id<>p_offering then raise exception 'Proposal outside author scope' using errcode='42501'; end if;
    if old.status not in ('draft','returned') then raise exception 'Proposal cannot be edited in this state' using errcode='40001'; end if;
    update public.school_proposals set base_version=p_base_version,changes=p_changes,evidence_id=p_evidence,reason=p_reason,status=case when p_submit then 'submitted' else 'draft' end,decision_reason=null,decided_by=null,updated_at=now() where id=old.id;
    result:=old.id;
  end if;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id) values(auth.uid(),case when p_submit then 'proposal_submitted' else 'draft_saved' end,'proposal',result);
  return result;
end $$;

create function public.decide_school_proposal(p_id uuid,p_decision text,p_reason text) returns uuid
language plpgsql security definer set search_path='' as $$
declare p public.school_proposals; i public.institutions; f jsonb; result uuid; snapshot jsonb;
begin
  select * into p from public.school_proposals where id=p_id for update;
  if not found or not scour_private.is_reviewer(p.institution_id) or p.author_id=auth.uid() then raise exception 'Independent scoped reviewer with MFA required' using errcode='42501'; end if;
  if p_decision is null or p_decision not in ('approve','return','reject') or p_reason is null or length(trim(p_reason)) not between 10 and 2000 then raise exception 'Decision and reason required' using errcode='23514'; end if;
  if p.status='approved' and p_decision='approve' then return p.publication_id; end if;
  if p.status<>'submitted' then raise exception 'Proposal is not submitted' using errcode='40001'; end if;
  if p_decision<>'approve' then
    update public.school_proposals set status=case when p_decision='return' then 'returned' else 'rejected' end,decision_reason=p_reason,decided_by=auth.uid(),updated_at=now() where id=p.id;
    insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),'proposal_'||p_decision,'proposal',p.id,jsonb_build_object('reason',p_reason));
    return p.id;
  end if;
  select * into i from public.institutions where id=p.institution_id for update;
  if i.version<>p.base_version or i.status<>'published' or i.environment<>scour_private.catalogue_environment() then raise exception 'Published version changed; reconcile before approval' using errcode='40001'; end if;
  if not exists(select 1 from public.school_memberships m join public.offerings o on o.id=p.offering_id where m.user_id=p.author_id and m.institution_id=p.institution_id and m.revoked_at is null and (m.campus_id is null or m.campus_id=o.campus_id)) then raise exception 'Author membership revoked' using errcode='42501'; end if;
  perform scour_private.validate_proposal(p.institution_id,p.offering_id,p.changes,p.evidence_id);
  update public.offerings set programme_name=coalesce(p.changes->>'programmeName',programme_name),mode=coalesce((p.changes->>'mode')::public.study_mode,mode),teaching_languages=case when p.changes ? 'teachingLanguages' then array(select jsonb_array_elements_text(p.changes->'teachingLanguages')) else teaching_languages end,version=version+1,updated_at=now() where id=p.offering_id;
  if p.changes ? 'fees' then
    for f in select * from jsonb_array_elements(p.changes->'fees') loop
      update public.fee_items set amount_minor=(f->>'amountMinor')::bigint,fact_status=(f->>'status')::public.fact_status,evidence_id=p.evidence_id where id=(f->>'feeItemId')::uuid;
    end loop;
  end if;
  update public.institutions set version=version+1,updated_at=now() where id=i.id;
  select coalesce(jsonb_agg(doc),'[]'::jsonb) into snapshot from public.catalogue_offerings(p_institution_slug=>i.slug,p_limit=>500) doc;
  insert into public.publications(institution_id,institution_version,snapshot,reason,published_by) values(i.id,i.version+1,snapshot,p_reason,auth.uid()) returning id into result;
  update public.school_proposals set status='approved',publication_id=result,decision_reason=p_reason,decided_by=auth.uid(),updated_at=now() where id=p.id;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,old_version,new_version,detail) values(auth.uid(),'proposal_published','institution',i.id,i.version,i.version+1,jsonb_build_object('proposalId',p.id,'publicationId',result,'reason',p_reason));
  return result;
end $$;

-- Keep source/evidence reads limited to facts in the public catalogue. Private drafts never expose evidence.
create function scour_private.is_public_evidence(p_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.evidence e join public.sources s on s.id=e.source_id where e.id=p_id and s.environment=scour_private.catalogue_environment() and s.rights_status in ('permitted','synthetic') and e.reviewed_on is not null and (
    exists(select 1 from public.institutions i where i.identity_evidence_id=e.id and i.status='published') or
    exists(select 1 from public.campuses c where c.location_evidence_id=e.id and scour_private.is_public_institution(c.institution_id)) or
    exists(select 1 from public.fee_items f join public.offering_periods p on p.id=f.offering_period_id where f.evidence_id=e.id and scour_private.is_public_offering(p.offering_id)) or
    exists(select 1 from public.offering_periods p where p.fee_schedule_evidence_id=e.id and scour_private.is_public_offering(p.offering_id)) or
    exists(select 1 from public.entry_requirements r where r.evidence_id=e.id and scour_private.is_public_offering(r.offering_id)) or
    exists(select 1 from public.support_facts f where f.evidence_id=e.id and scour_private.is_public_offering(f.offering_id))
  ))
$$;
drop policy evidence_read on public.evidence;
create policy evidence_read on public.evidence for select to anon,authenticated using(scour_private.is_public_evidence(id));
drop policy sources_read on public.sources;
create policy sources_read on public.sources for select to anon,authenticated using(environment=scour_private.catalogue_environment() and exists(select 1 from public.evidence e where e.source_id=sources.id and scour_private.is_public_evidence(e.id)));

revoke all on scour_private.reviewer_assignments,scour_private.evidence_scopes from public,anon,authenticated;
revoke execute on function scour_private.is_reviewer(uuid),scour_private.is_member(uuid,uuid),scour_private.validate_proposal(uuid,uuid,jsonb,uuid),scour_private.is_public_evidence(uuid) from public,anon,authenticated;
grant execute on function scour_private.is_public_evidence(uuid) to anon,authenticated;
grant execute on function scour_private.is_reviewer(uuid),scour_private.is_member(uuid,uuid) to authenticated;
revoke execute on function public.submit_school_claim(uuid,uuid,text,text),public.decide_school_claim(uuid,boolean,text,text),public.revoke_school_membership(uuid,uuid,text),public.save_school_proposal(uuid,uuid,uuid,integer,jsonb,uuid,text,boolean),public.decide_school_proposal(uuid,text,text) from public,anon;
grant execute on function public.submit_school_claim(uuid,uuid,text,text),public.decide_school_claim(uuid,boolean,text,text),public.revoke_school_membership(uuid,uuid,text),public.save_school_proposal(uuid,uuid,uuid,integer,jsonb,uuid,text,boolean),public.decide_school_proposal(uuid,text,text) to authenticated;
notify pgrst,'reload schema';
