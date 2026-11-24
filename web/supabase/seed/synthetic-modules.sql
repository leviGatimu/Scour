-- Synthetic referral and recruitment demonstration fixtures (fixture version synthetic-modules-2026-10-13.1).
-- Fictional agreements and vacancies only. Loaded after synthetic.sql by `supabase db reset`; a production
-- catalogue rejects them through the environment guards. Fixture operators have no password and cannot sign in.
-- Schools used here are deliberately different from those used by the automated database tests.
begin;
do $$
declare
  drafter constant uuid := 'f1c7d000-0000-4000-8000-000000000001';
  reviewer constant uuid := 'f1c7d000-0000-4000-8000-000000000002';
  agreement uuid; version_id uuid; vac uuid; vv uuid; s record;
begin
  if scour_private.catalogue_environment() <> 'synthetic' then
    raise exception 'Synthetic module fixtures may only load into a synthetic catalogue';
  end if;
  insert into auth.users(id,email,email_confirmed_at,aud,role) values
    (drafter,'fixture-drafter@example.invalid',now(),'authenticated','authenticated'),
    (reviewer,'fixture-reviewer@example.invalid',now(),'authenticated','authenticated')
  on conflict (id) do nothing;

  -- Fixed-fee partner (fictional terms; not a real rate).
  for s in select i.id institution, o.id offering, p.id period from public.institutions i join public.offerings o on o.institution_id=i.id
      join public.offering_periods p on p.offering_id=o.id where i.slug='horizon-international-demo' and p.ends_on>=current_date order by p.starts_on limit 1 loop
    insert into public.partner_agreements(id,institution_id,reference,created_by)
      values('a9e00000-0000-4000-8000-000000000001',s.institution,'SYN-PARTNER-HORIZON',drafter) on conflict do nothing returning id into agreement;
    if agreement is not null then
      insert into public.partner_agreement_versions(id,agreement_id,version,status,valid_from,attribution_window_days,acknowledgment_days,fee_basis,fixed_fee_minor,currency,rounding,
        qualifying_rule,cancellation_rule,signed_reference,drafted_by,reviewed_by,reviewed_at,review_reason)
      values('a9e00000-0000-4000-8000-000000000011',agreement,1,'active','2026-01-01',180,14,'fixed',50000,'RWF','half_up',
        'Learner enrols and starts in the agreed intake (fictional demonstration term).',
        'No commission if the learner withdraws within 30 days of starting (fictional demonstration term).',
        'SYNTHETIC-DEMO-AGREEMENT-1',drafter,reviewer,now(),'Synthetic demonstration terms; not a signed agreement.')
      returning id into version_id;
      insert into public.partner_agreement_scopes(version_id,offering_id,period_id) values(version_id,s.offering,s.period);
    end if;
  end loop;

  -- Percentage partner with a cap, so both calculation paths can be demonstrated.
  agreement := null;
  for s in select i.id institution, o.id offering, p.id period from public.institutions i join public.offerings o on o.institution_id=i.id
      join public.offering_periods p on p.offering_id=o.id where i.slug='ikirezi-secondary-demo' and p.ends_on>=current_date order by p.starts_on limit 1 loop
    insert into public.partner_agreements(id,institution_id,reference,created_by)
      values('a9e00000-0000-4000-8000-000000000002',s.institution,'SYN-PARTNER-IKIREZI',drafter) on conflict do nothing returning id into agreement;
    if agreement is not null then
      insert into public.partner_agreement_versions(id,agreement_id,version,status,valid_from,attribution_window_days,acknowledgment_days,fee_basis,percentage_bp,cap_minor,currency,rounding,
        qualifying_rule,cancellation_rule,signed_reference,drafted_by,reviewed_by,reviewed_at,review_reason)
      values('a9e00000-0000-4000-8000-000000000012',agreement,1,'active','2026-01-01',120,10,'percentage',1000,40000,'RWF','down',
        'Percentage of first-term tuition actually collected, excluding boarding and uniform (fictional).',
        'Refunded if the learner leaves in the first term (fictional demonstration term).',
        'SYNTHETIC-DEMO-AGREEMENT-2',drafter,reviewer,now(),'Synthetic demonstration terms; not a signed agreement.')
      returning id into version_id;
      insert into public.partner_agreement_scopes(version_id,offering_id,period_id) values(version_id,s.offering,s.period);
    end if;
  end loop;

  -- Vacancies: published (with and without disclosed pay) and one closed.
  for s in select * from (values
      ('b7a00000-0000-4000-8000-000000000001'::uuid,'horizon-international-demo','Secondary mathematics teacher','Mathematics','secondary','permanent',30,350000::bigint,'month','published'),
      ('b7a00000-0000-4000-8000-000000000002'::uuid,'ikirezi-secondary-demo','English language teacher','English','secondary','fixed_term',21,null,null,'published'),
      ('b7a00000-0000-4000-8000-000000000003'::uuid,'ikiraro-university','Computer science lecturer (part-time)','Computer science','university','part_time',45,null,null,'published'),
      ('b7a00000-0000-4000-8000-000000000004'::uuid,'horizon-international-demo','Primary science teacher','Science','primary','fixed_term',10,null,null,'closed')
    ) x(id,slug,title,subject,level,contract,days,salary,period,status) loop
    select i.id into agreement from public.institutions i where i.slug=s.slug;
    continue when agreement is null or exists(select 1 from public.vacancies where id=s.id);
    insert into public.vacancies(id,institution_id,campus_id,created_by,status)
      values(s.id,agreement,(select c.id from public.campuses c where c.institution_id=agreement order by c.name limit 1),drafter,'draft') returning id into vac;
    insert into public.vacancy_versions(vacancy_id,version,review_status,title,subject,level,contract,requirements,description,questions,deadline,
        salary_min_minor,salary_currency,salary_period,no_applicant_fee,author_id,moderated_by,moderation_reason)
      values(vac,1,'approved',s.title||' (fictional)',s.subject,s.level::public.education_level,s.contract,
        'A relevant teaching qualification and classroom experience. This is a fictional vacancy for demonstration.',
        'Fictional school, fictional role. No applicant will be contacted.',
        '["Tell us about a lesson you are proud of."]'::jsonb,now()+make_interval(days=>s.days),
        s.salary,case when s.salary is not null then 'RWF' end,s.period,true,drafter,reviewer,'Synthetic fixture moderation.')
      returning id into vv;
    update public.vacancies set status=s.status,published_version_id=vv,status_reason=case when s.status='closed' then 'Fictional: enough applications received.' end where id=vac;
  end loop;
end $$;
commit;
