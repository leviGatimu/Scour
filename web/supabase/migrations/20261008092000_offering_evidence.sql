-- Essential facts require current reviewed evidence independently from fees and identity.
create table public.offering_facts(offering_id uuid not null references public.offerings(id),criterion text not null check(criterion in ('level','mode','language','programme')),fact_status public.fact_status not null,evidence_id uuid references public.evidence(id),primary key(offering_id,criterion),check(fact_status<>'supported' or evidence_id is not null));
alter table public.offering_facts enable row level security;
revoke all on public.offering_facts from public,anon,authenticated;
grant select on public.offering_facts to anon,authenticated;
create policy offering_facts_read on public.offering_facts for select to anon,authenticated using(scour_private.is_public_offering(offering_id));
-- Synthetic-only backfill; no real-world claims are inferred from institution identity.
insert into public.offering_facts select o.id,k.criterion,'supported',e.id from public.offerings o join public.institutions i on i.id=o.institution_id cross join (values('level'),('mode'),('language'),('programme')) k(criterion) cross join lateral(select ev.id from public.evidence ev join public.sources s on s.id=ev.source_id where s.environment='synthetic' and ev.public_summary='Fictional fixture fact (current).' limit 1)e where i.environment='synthetic';
create or replace function scour_private.is_public_evidence(p_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.evidence e join public.sources s on s.id=e.source_id where e.id=p_id and s.environment=scour_private.catalogue_environment() and s.rights_status in ('permitted','synthetic') and e.reviewed_on is not null and (
    exists(select 1 from public.offering_facts f where f.evidence_id=e.id and scour_private.is_public_offering(f.offering_id)) or
    exists(select 1 from public.institutions i where i.identity_evidence_id=e.id and i.status='published') or
    exists(select 1 from public.campuses c where c.location_evidence_id=e.id and scour_private.is_public_institution(c.institution_id)) or
    exists(select 1 from public.fee_items f join public.offering_periods p on p.id=f.offering_period_id where f.evidence_id=e.id and scour_private.is_public_offering(p.offering_id)) or
    exists(select 1 from public.offering_periods p where p.fee_schedule_evidence_id=e.id and scour_private.is_public_offering(p.offering_id)) or
    exists(select 1 from public.entry_requirements r where r.evidence_id=e.id and scour_private.is_public_offering(r.offering_id)) or
    exists(select 1 from public.support_facts f where f.evidence_id=e.id and scour_private.is_public_offering(f.offering_id))
  ))
$$;
create or replace function public.catalogue_offerings(
  p_offering_ids uuid[] default null,
  p_level public.education_level default null,
  p_area_id text default null,
  p_institution_slug text default null,
  p_on date default current_date,
  p_limit integer default 200
)
returns setof jsonb
language sql stable security invoker set search_path = ''
as $$
  with evidence_json as (
    select e.id, jsonb_build_object(
      'id', e.id, 'summary', e.public_summary, 'observedOn', e.observed_on, 'reviewedOn', e.reviewed_on,
      'effectiveFrom', e.effective_from, 'effectiveTo', e.effective_to, 'reviewDueOn', e.review_due_on,
      'source', jsonb_build_object('id', s.id, 'kind', s.kind, 'title', s.title, 'publisher', s.publisher,
                                   'rightsStatus', s.rights_status)) as doc
    from public.evidence e join public.sources s on s.id = e.source_id
  ),
  candidates as (
    select o.*, c.name as campus_name, c.area_id, c.address_text, c.latitude, c.longitude, c.location_status,
           c.location_evidence_id, i.slug, i.name as institution_name, i.institution_type, i.description,
           i.version as institution_version, i.environment, i.identity_evidence_id
    from public.offerings o
    join public.campuses c on c.id = o.campus_id
    join public.institutions i on i.id = o.institution_id
    where o.status = 'published' and i.status = 'published'
      and (p_offering_ids is null or o.id = any (p_offering_ids))
      and (p_level is null or o.level = p_level)
      and (p_institution_slug is null or i.slug = p_institution_slug)
      -- Coarse area narrowing only: inside the requested area, a broader area that contains it
      -- (imprecise location), or an unknown location. Exact evaluation happens in the matching service.
      and (p_area_id is null or c.area_id is null or c.area_id = p_area_id
           or c.area_id like p_area_id || '/%' or p_area_id like c.area_id || '/%')
    order by i.name, o.id
    limit least(greatest(coalesce(p_limit, 200), 1), 500)
  )
  select jsonb_build_object(
    'offeringId', o.id,
    'offeringVersion', o.version,
    'environment', o.environment,
    'institution', jsonb_build_object(
      'id', o.institution_id, 'slug', o.slug, 'name', o.institution_name, 'type', o.institution_type,
      'description', o.description, 'version', o.institution_version,
      'identityEvidence', (select doc from evidence_json where id = o.identity_evidence_id)),
    'campus', jsonb_build_object(
      'id', o.campus_id, 'name', o.campus_name, 'addressText', o.address_text,
      'locationStatus', o.location_status,
      'area', (select jsonb_build_object('id', a.id, 'name', a.name, 'kind', a.kind,
                 'parent', (select jsonb_build_object('id', pa.id, 'name', pa.name) from public.areas pa where pa.id = a.parent_id))
               from public.areas a where a.id = o.area_id),
      'locationEvidence', (select doc from evidence_json where id = o.location_evidence_id),
      'contacts', coalesce((select jsonb_agg(jsonb_build_object('id', cr.id, 'kind', cr.kind, 'label', cr.label,
                                      'value', cr.value, 'reviewedOn', cr.reviewed_on) order by cr.kind, cr.label)
                            from public.contact_routes cr where cr.campus_id = o.campus_id and cr.is_reviewed), '[]'::jsonb)),
    'essentialFacts', coalesce((select jsonb_agg(jsonb_build_object('criterion', f.criterion, 'status', f.fact_status, 'evidence', (select doc from evidence_json where id=f.evidence_id)) order by f.criterion) from public.offering_facts f where f.offering_id=o.id),'[]'::jsonb),
    'level', o.level,
    'programmeName', o.programme_name,
    'gradeRange', o.grade_range,
    'curriculum', o.curriculum,
    'mode', o.mode,
    'teachingLanguages', to_jsonb(o.teaching_languages),
    'period', (
      select jsonb_build_object(
        'id', p.id, 'label', p.label, 'startsOn', p.starts_on, 'endsOn', p.ends_on,
        'isCurrent', (p.starts_on <= p_on and p.ends_on >= p_on),
        'feeScheduleStatus', p.fee_schedule_status,
        'feeScheduleEvidence', (select doc from evidence_json where id = p.fee_schedule_evidence_id),
        'feeItems', coalesce((select jsonb_agg(jsonb_build_object(
            'id', f.id, 'category', f.category, 'label', f.label, 'compulsory', f.compulsory,
            -- Amounts travel as strings so exact integer minor units survive JSON.
            'amountMinor', case when f.amount_minor is null then null else f.amount_minor::text end,
            'currency', f.currency, 'currencyExponent', cu.minor_unit_exponent,
            'recurrence', f.recurrence, 'status', f.fact_status, 'note', f.note,
            'evidence', (select doc from evidence_json where id = f.evidence_id))
            order by f.compulsory desc, f.category, f.label)
          from public.fee_items f join public.currencies cu on cu.code = f.currency
          where f.offering_period_id = p.id), '[]'::jsonb))
      from public.offering_periods p
      -- The period applicable on p_on; otherwise the most recent earlier one, flagged isCurrent = false so
      -- it is shown as stale rather than silently disappearing. Future-only periods are not substituted.
      where p.offering_id = o.id and p.starts_on <= p_on
      order by (p.ends_on >= p_on) desc, p.starts_on desc limit 1),
    'entryRequirements', coalesce((select jsonb_agg(jsonb_build_object(
        'id', er.id, 'qualificationSystem', er.qualification_system, 'appliesTo', er.applies_to,
        'ruleText', er.rule_text, 'status', er.fact_status,
        'evidence', (select doc from evidence_json where id = er.evidence_id)) order by er.applies_to)
      from public.entry_requirements er where er.offering_id = o.id), '[]'::jsonb),
    'supportFacts', coalesce((select jsonb_agg(jsonb_build_object(
        'id', sf.id, 'topic', sf.topic, 'detail', sf.detail, 'status', sf.fact_status,
        'evidence', (select doc from evidence_json where id = sf.evidence_id)) order by sf.topic)
      from public.support_facts sf where sf.offering_id = o.id), '[]'::jsonb)
  )
  from candidates o
$$;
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
  if not exists(select 1 from public.school_memberships m join public.offerings o on o.id=p.offering_id where m.user_id=p.author_id and m.institution_id=p.institution_id and m.revoked_at is null and (m.campus_id is null or m.campus_id=o.campus_id)) and not exists(select 1 from scour_private.reviewer_assignments a where a.user_id=p.author_id and a.institution_id=p.institution_id and a.revoked_at is null) then raise exception 'Author membership revoked' using errcode='42501'; end if;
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
notify pgrst,'reload schema';
