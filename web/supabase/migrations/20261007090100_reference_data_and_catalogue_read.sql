-- Reference data (real administrative geography and currencies) and the public catalogue read model.

insert into public.currencies (code, minor_unit_exponent, name) values
  ('RWF', 0, 'Rwandan franc'),
  ('USD', 2, 'US dollar');

-- Rwanda's five provinces/city and 30 districts (administrative structure since 2006).
insert into public.areas (id, name, kind, parent_id) values
  ('kigali', 'Kigali City', 'province', null),
  ('northern', 'Northern Province', 'province', null),
  ('southern', 'Southern Province', 'province', null),
  ('eastern', 'Eastern Province', 'province', null),
  ('western', 'Western Province', 'province', null);

insert into public.areas (id, name, kind, parent_id)
select p || '/' || lower(d), d, 'district', p
from (values
  ('kigali', array['Gasabo', 'Kicukiro', 'Nyarugenge']),
  ('northern', array['Burera', 'Gakenke', 'Gicumbi', 'Musanze', 'Rulindo']),
  ('southern', array['Gisagara', 'Huye', 'Kamonyi', 'Muhanga', 'Nyamagabe', 'Nyanza', 'Nyaruguru', 'Ruhango']),
  ('eastern', array['Bugesera', 'Gatsibo', 'Kayonza', 'Kirehe', 'Ngoma', 'Nyagatare', 'Rwamagana']),
  ('western', array['Karongi', 'Ngororero', 'Nyabihu', 'Nyamasheke', 'Rubavu', 'Rusizi', 'Rutsiro'])
) as provinces (p, districts), unnest(districts) as d;

-- ---------------------------------------------------------------------------
-- Public catalogue read model.
-- One JSON document per published offering, carrying institution/campus/offering versions, the current
-- applicable period, fee items, entry/support facts, evidence and reviewed contacts. Search, detail and
-- comparison all read through this function so they share the same facts and version context.
-- SECURITY INVOKER: row-level security of the caller applies.
-- ---------------------------------------------------------------------------
create function public.catalogue_offerings(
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

revoke execute on function public.catalogue_offerings from public;
grant execute on function public.catalogue_offerings to anon, authenticated;

-- Coverage: what this catalogue actually contains, by level and area. Never a national count.
create function public.catalogue_coverage()
returns table (level public.education_level, province_id text, province_name text, offering_count bigint,
               institution_count bigint, environment public.catalogue_environment)
language sql stable security invoker set search_path = ''
as $$
  select o.level, coalesce(pa.id, a.id) as province_id, coalesce(pa.name, a.name) as province_name,
         count(*) as offering_count, count(distinct o.institution_id) as institution_count,
         scour_private.catalogue_environment()
  from public.offerings o
  join public.campuses c on c.id = o.campus_id
  left join public.areas a on a.id = c.area_id
  left join public.areas pa on pa.id = a.parent_id
  where o.status = 'published'
  group by o.level, coalesce(pa.id, a.id), coalesce(pa.name, a.name)
  order by o.level, province_name nulls last
$$;

revoke execute on function public.catalogue_coverage from public;
grant execute on function public.catalogue_coverage to anon, authenticated;
