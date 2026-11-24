-- Separate school permissions and platform staff roles (FR24, FR26, FR29, FR32, D10).
-- A membership row is the verified link between a person and a school; permissions say what it may do.
-- Existing memberships keep profile editing only, so their behaviour is unchanged. No client metadata grants any of this.
alter table public.school_memberships add column permissions text[] not null default array['profile']
  check (cardinality(permissions) between 1 and 4 and permissions <@ array['profile','admissions','hiring','billing']);

-- Platform roles are provisioned out of band (like reviewer assignments) and always need an aal2 session to use.
create table scour_private.staff_roles (
  user_id uuid not null references auth.users(id),
  role text not null check (role in ('referral_reviewer','finance','vacancy_moderator')),
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  primary key (user_id, role)
);
revoke all on scour_private.staff_roles from public, anon, authenticated;

create function scour_private.has_staff_role(p_role text) returns boolean
language sql stable security definer set search_path='' as $$
  select auth.uid() is not null and coalesce(auth.jwt()->>'aal','aal1')='aal2'
    and exists(select 1 from scour_private.staff_roles r where r.user_id=auth.uid() and r.role=p_role and r.revoked_at is null)
$$;

-- p_campus null means an institution-wide membership is required.
create function scour_private.has_school_permission(p_institution uuid, p_campus uuid, p_permission text) returns boolean
language sql stable security definer set search_path='' as $$
  select auth.uid() is not null and exists(
    select 1 from public.school_memberships m
    where m.user_id=auth.uid() and m.institution_id=p_institution and m.revoked_at is null
      and p_permission=any(m.permissions) and (m.campus_id is null or m.campus_id=p_campus))
$$;

-- Profile editing (claims, proposals, imports) now needs the explicit profile permission.
create or replace function scour_private.is_member(p_institution uuid,p_campus uuid default null) returns boolean
language sql stable security definer set search_path=''
as $$ select scour_private.has_school_permission(p_institution,p_campus,'profile') $$;

create or replace function public.save_school_proposal(p_id uuid,p_institution uuid,p_offering uuid,p_base_version integer,p_changes jsonb,p_evidence uuid,p_reason text,p_submit boolean default false) returns uuid
language plpgsql security definer set search_path='' as $$
declare campus uuid; result uuid; old public.school_proposals;
begin
  select campus_id into campus from public.offerings where id=p_offering and institution_id=p_institution;
  -- Lock membership so a concurrent revocation cannot pass between authority check and write.
  perform 1 from public.school_memberships where user_id=auth.uid() and institution_id=p_institution and revoked_at is null and 'profile'=any(permissions) and (campus_id is null or campus_id=campus) for share;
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

create or replace function public.decide_school_proposal(p_id uuid,p_decision text,p_reason text) returns uuid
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
  if not exists(select 1 from public.school_memberships m join public.offerings o on o.id=p.offering_id where m.user_id=p.author_id and m.institution_id=p.institution_id and m.revoked_at is null and 'profile'=any(m.permissions) and (m.campus_id is null or m.campus_id=o.campus_id)) and not exists(select 1 from scour_private.reviewer_assignments a where a.user_id=p.author_id and a.institution_id=p.institution_id and a.revoked_at is null) then raise exception 'Author membership revoked' using errcode='42501'; end if;
  perform scour_private.validate_proposal(p.institution_id,p.offering_id,p.changes,p.evidence_id);
  update public.offerings set programme_name=coalesce(p.changes->>'programmeName',programme_name),mode=coalesce((p.changes->>'mode')::public.study_mode,mode),teaching_languages=case when p.changes ? 'teachingLanguages' then array(select jsonb_array_elements_text(p.changes->'teachingLanguages')) else teaching_languages end,version=version+1,updated_at=now() where id=p.offering_id;
  insert into public.offering_facts(offering_id,criterion,fact_status,evidence_id) select p.offering_id,criterion,'supported',p.evidence_id from (values('programme','programmeName'),('mode','mode'),('language','teachingLanguages')) x(criterion,key) where p.changes ? x.key on conflict(offering_id,criterion) do update set fact_status='supported',evidence_id=excluded.evidence_id;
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

-- Reviewer-only permission changes: independent of the member, scoped, MFA-protected and audited.
create function public.set_membership_permissions(p_user uuid,p_institution uuid,p_permissions text[],p_reason text) returns text[]
language plpgsql security definer set search_path='' as $$
declare result text[];
begin
  if not scour_private.is_reviewer(p_institution) or p_user=auth.uid() then raise exception 'Independent scoped reviewer with MFA required' using errcode='42501'; end if;
  if p_reason is null or length(trim(p_reason)) not between 10 and 2000 then raise exception 'Reason required' using errcode='23514'; end if;
  if p_permissions is null or cardinality(p_permissions) not between 1 and 4 or not (p_permissions <@ array['profile','admissions','hiring','billing']) then raise exception 'Unsupported permissions' using errcode='23514'; end if;
  update public.school_memberships set permissions=(select array_agg(distinct x order by x) from unnest(p_permissions) x)
    where user_id=p_user and institution_id=p_institution and revoked_at is null returning permissions into result;
  if result is null then raise exception 'Active membership required' using errcode='23514'; end if;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),'membership_permissions_set','institution',p_institution,jsonb_build_object('userId',p_user,'permissions',result,'reason',p_reason));
  return result;
end $$;

-- The signed-in person's own roles, for navigation only. Every action re-checks authority on the server.
create function public.my_account() returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'userId', auth.uid(),
    'aal', coalesce(auth.jwt()->>'aal','aal1'),
    'emailConfirmed', exists(select 1 from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null),
    'memberships', coalesce((select jsonb_agg(jsonb_build_object('institutionId',m.institution_id,'institutionName',i.name,'institutionSlug',i.slug,'campusId',m.campus_id,'permissions',m.permissions) order by i.name)
      from public.school_memberships m join public.institutions i on i.id=m.institution_id where m.user_id=auth.uid() and m.revoked_at is null),'[]'::jsonb),
    'staffRoles', coalesce((select jsonb_agg(r.role order by r.role) from scour_private.staff_roles r where r.user_id=auth.uid() and r.revoked_at is null),'[]'::jsonb),
    'reviewerInstitutions', coalesce((select jsonb_agg(a.institution_id) from scour_private.reviewer_assignments a where a.user_id=auth.uid() and a.revoked_at is null),'[]'::jsonb))
  where auth.uid() is not null
$$;

-- Re-approving a previously revoked membership restores profile editing only, never earlier extra permissions.
create or replace function public.decide_school_claim(p_claim uuid,p_approve boolean,p_reason text,p_independent_check text) returns uuid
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
    on conflict(user_id,institution_id) do update set campus_id=excluded.campus_id,approved_by=excluded.approved_by,approved_at=now(),revoked_at=null,permissions=array['profile'];
  end if;
  update public.school_claims set status=case when p_approve then 'approved' else 'rejected' end,decision_reason=p_reason,decided_by=auth.uid(),decided_at=now() where id=c.id;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),'claim_decided','claim',c.id,jsonb_build_object('approved',p_approve,'independentCheck',p_independent_check,'reason',p_reason));
  return c.id;
end $$;

revoke execute on function scour_private.has_staff_role(text),scour_private.has_school_permission(uuid,uuid,text) from public,anon;
grant execute on function scour_private.has_staff_role(text),scour_private.has_school_permission(uuid,uuid,text) to authenticated;
revoke execute on function public.set_membership_permissions(uuid,uuid,text[],text),public.my_account() from public,anon;
grant execute on function public.set_membership_permissions(uuid,uuid,text[],text),public.my_account() to authenticated;
notify pgrst,'reload schema';
