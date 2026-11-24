-- Registered school introductions and enrolment verification (FR17-FR21, FR24; UC10).
-- Three separate histories (D12): attribution (acknowledgment), enrolment review, and billing (next migration).
-- Private tables have no direct grants: every read and write goes through scoped functions below, which check the
-- caller's live authority. Codes and identifiers never authorise access on their own.

alter table public.offerings add constraint offerings_scope_key unique (id, institution_id, campus_id);
alter table public.offering_periods add constraint offering_periods_scope_key unique (id, offering_id);

create function scour_private.kigali_today() returns date
language sql stable set search_path='' as $$ select (now() at time zone 'Africa/Kigali')::date $$;

-- ---------------------------------------------------------------------------
-- Partner agreements: versioned commercial terms. Incomplete terms are "Not configured" and stay draft.
-- ---------------------------------------------------------------------------
create table public.partner_agreements (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id),
  environment public.catalogue_environment not null default scour_private.catalogue_environment(),
  reference text not null unique check (reference ~ '^[A-Z0-9][A-Z0-9-]{2,59}$'),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create trigger partner_agreements_environment before insert or update of environment on public.partner_agreements
  for each row execute function scour_private.enforce_record_environment();

create table public.partner_agreement_versions (
  id uuid primary key default gen_random_uuid(),
  agreement_id uuid not null references public.partner_agreements(id),
  version integer not null check (version >= 1),
  status text not null default 'draft' check (status in ('draft','active','superseded','ended')),
  valid_from date not null,
  valid_to date,
  attribution_window_days integer check (attribution_window_days between 1 and 730),
  acknowledgment_days integer check (acknowledgment_days between 1 and 60),
  fee_basis text check (fee_basis in ('fixed','percentage')),
  fixed_fee_minor bigint check (fixed_fee_minor > 0),
  percentage_bp integer check (percentage_bp between 1 and 10000),
  currency char(3) references public.currencies(code),
  cap_minor bigint check (cap_minor > 0),
  rounding text check (rounding in ('half_up','down')),
  exclusions text check (length(exclusions) <= 1000),
  qualifying_rule text check (length(qualifying_rule) between 10 and 2000),
  cancellation_rule text check (length(cancellation_rule) between 10 and 2000),
  signed_reference text check (length(signed_reference) between 3 and 200),
  drafted_by uuid not null references auth.users(id),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  review_reason text,
  created_at timestamptz not null default now(),
  unique (agreement_id, version),
  check (valid_to is null or valid_to >= valid_from),
  check (fee_basis is distinct from 'fixed' or (fixed_fee_minor is not null and percentage_bp is null)),
  check (fee_basis is distinct from 'percentage' or (percentage_bp is not null and fixed_fee_minor is null)),
  check (status = 'draft' or (reviewed_by is not null and reviewed_by <> drafted_by))
);
create unique index agreement_one_draft on public.partner_agreement_versions(agreement_id) where status = 'draft';
create unique index agreement_one_active on public.partner_agreement_versions(agreement_id) where status = 'active';

create table public.partner_agreement_scopes (
  version_id uuid not null references public.partner_agreement_versions(id) on delete cascade,
  offering_id uuid not null,
  period_id uuid not null,
  primary key (version_id, offering_id, period_id),
  foreign key (period_id, offering_id) references public.offering_periods(id, offering_id)
);
create index agreement_scopes_offering on public.partner_agreement_scopes(offering_id, period_id);

create function scour_private.agreement_terms_complete(v public.partner_agreement_versions) returns boolean
language sql immutable set search_path='' as $$
  select v.fee_basis is not null and v.currency is not null and v.rounding is not null
    and v.attribution_window_days is not null and v.acknowledgment_days is not null
    and v.qualifying_rule is not null and v.cancellation_rule is not null and v.signed_reference is not null
$$;

-- Reviewed terms are immutable: only the lifecycle status may change after review.
create function scour_private.freeze_reviewed_terms() returns trigger
language plpgsql set search_path='' as $$
begin
  if old.status <> 'draft' and (row(new.agreement_id,new.version,new.valid_from,new.valid_to,new.attribution_window_days,new.acknowledgment_days,new.fee_basis,new.fixed_fee_minor,new.percentage_bp,new.currency,new.cap_minor,new.rounding,new.exclusions,new.qualifying_rule,new.cancellation_rule,new.signed_reference,new.drafted_by,new.reviewed_by)
      is distinct from row(old.agreement_id,old.version,old.valid_from,old.valid_to,old.attribution_window_days,old.acknowledgment_days,old.fee_basis,old.fixed_fee_minor,old.percentage_bp,old.currency,old.cap_minor,old.rounding,old.exclusions,old.qualifying_rule,old.cancellation_rule,old.signed_reference,old.drafted_by,old.reviewed_by)) then
    raise exception 'Reviewed agreement terms are immutable; draft a new version' using errcode='42501';
  end if;
  if tg_op = 'UPDATE' and old.status in ('superseded','ended') and new.status <> old.status then
    raise exception 'Agreement version already closed' using errcode='40001';
  end if;
  return new;
end $$;
create trigger agreement_versions_frozen before update on public.partner_agreement_versions
  for each row execute function scour_private.freeze_reviewed_terms();
create trigger agreement_versions_no_delete before delete on public.partner_agreement_versions
  for each row execute function scour_private.reject_mutation();

create function scour_private.is_commission_staff() returns boolean
language sql stable security definer set search_path='' as $$
  select scour_private.has_staff_role('referral_reviewer') or scour_private.has_staff_role('finance')
$$;

-- ---------------------------------------------------------------------------
-- Family learners and referrals
-- ---------------------------------------------------------------------------
create table public.family_learners (
  id uuid primary key default gen_random_uuid(),
  family_user_id uuid not null references auth.users(id),
  given_name text check (length(trim(given_name)) between 1 and 60),
  intended_level public.education_level not null,
  created_at timestamptz not null default now(),
  erased_at timestamptz,
  unique (id, family_user_id),
  check ((given_name is null) = (erased_at is not null))
);

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  environment public.catalogue_environment not null default scour_private.catalogue_environment(),
  family_user_id uuid not null references auth.users(id),
  learner_id uuid not null,
  institution_id uuid not null references public.institutions(id),
  campus_id uuid not null,
  offering_id uuid not null,
  period_id uuid not null,
  -- Server-assigned. No function accepts an origin from the caller.
  origin text not null default 'scour_registered' check (origin = 'scour_registered'),
  agreement_version_id uuid references public.partner_agreement_versions(id),
  commissionable boolean not null,
  contact_name text check (length(trim(contact_name)) between 2 and 120),
  contact_email text check (length(contact_email) between 3 and 254),
  contact_phone text check (contact_phone ~ '^\+?[0-9 ]{7,20}$'),
  preferred_contact text not null check (preferred_contact in ('email','phone')),
  message text check (length(message) <= 1000),
  shared_fields text[] not null,
  consent_text_version text not null,
  consented_at timestamptz not null,
  adult_confirmed boolean not null check (adult_confirmed),
  guardian_confirmed boolean not null check (guardian_confirmed),
  pass_code_hash text not null unique,
  pass_code_rotated_at timestamptz,
  idempotency_key uuid not null,
  request_hash text not null,
  attribution_status text not null default 'awaiting_acknowledgment' check (attribution_status in
    ('awaiting_acknowledgment','accepted','disputed_preexisting','acknowledgment_overdue','not_attributed','attribution_expired','cancelled')),
  delivery_status text not null check (delivery_status in ('pending_no_recipient','delivered_to_dashboard')),
  progress text not null default 'introduced' check (progress in ('introduced','visit_arranged','visited','applied','offered','declined')),
  enrolment_status text not null default 'not_reported' check (enrolment_status in
    ('not_reported','school_reported_enrolled','school_reported_not_enrolled','awaiting_review','confirmed_eligible','not_eligible','disputed')),
  acknowledgment_due_at timestamptz,
  attribution_expires_on date,
  version integer not null default 1 check (version >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  cancelled_at timestamptz,
  erased_at timestamptz,
  unique (family_user_id, idempotency_key),
  foreign key (learner_id, family_user_id) references public.family_learners(id, family_user_id),
  foreign key (offering_id, institution_id, campus_id) references public.offerings(id, institution_id, campus_id),
  foreign key (period_id, offering_id) references public.offering_periods(id, offering_id),
  check (commissionable = (agreement_version_id is not null)),
  check (not commissionable or (acknowledgment_due_at is not null and attribution_expires_on is not null)),
  check (erased_at is not null or (contact_name is not null and contact_email is not null)),
  check (contact_phone is null or 'contact_phone' = any(shared_fields)),
  check (message is null or 'message' = any(shared_fields))
);
create trigger referrals_environment before insert or update of environment on public.referrals
  for each row execute function scour_private.enforce_record_environment();
-- Retry or a second submission for the same learner/offering/intake never creates a duplicate; siblings stay distinct.
create unique index referrals_one_active on public.referrals(learner_id, offering_id, period_id) where attribution_status <> 'cancelled';
create index referrals_family on public.referrals(family_user_id, created_at desc);
create index referrals_school_queue on public.referrals(institution_id, attribution_status, created_at desc);

create table public.referral_events (
  id bigint generated always as identity primary key,
  referral_id uuid not null references public.referrals(id),
  actor_id uuid,
  actor_kind text not null check (actor_kind in ('family','school','staff','system')),
  event text not null check (length(event) between 3 and 60),
  detail jsonb not null default '{}' check (octet_length(detail::text) <= 4000),
  created_at timestamptz not null default now()
);
create index referral_events_referral on public.referral_events(referral_id, id);
create trigger referral_events_immutable before update or delete on public.referral_events
  for each row execute function scour_private.reject_mutation();

create table public.enrolment_reports (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null references public.referrals(id),
  reported_by uuid not null references auth.users(id),
  outcome text not null check (outcome in ('enrolled','not_enrolled')),
  enrolled_on date,
  evidence_summary text not null check (length(trim(evidence_summary)) between 10 and 1000),
  evidence_reference text check (length(evidence_reference) between 2 and 200),
  created_at timestamptz not null default now(),
  check ((outcome = 'enrolled') = (enrolled_on is not null))
);
create index enrolment_reports_referral on public.enrolment_reports(referral_id, created_at desc);
create trigger enrolment_reports_immutable before update or delete on public.enrolment_reports
  for each row execute function scour_private.reject_mutation();

create table public.family_statements (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null references public.referrals(id),
  statement text not null check (statement in ('confirmed','did_not_enrol','incorrect_details','need_help')),
  method text not null check (method in ('family_account','staff_assisted')),
  recorded_by uuid not null references auth.users(id),
  note text check (length(note) <= 1000),
  created_at timestamptz not null default now(),
  check (method <> 'staff_assisted' or length(trim(note)) >= 10)
);
create index family_statements_referral on public.family_statements(referral_id, created_at desc);
create trigger family_statements_immutable before update or delete on public.family_statements
  for each row execute function scour_private.reject_mutation();

create table public.referral_reviews (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null references public.referrals(id),
  reviewer_id uuid not null references auth.users(id),
  kind text not null check (kind in ('attribution','enrolment')),
  decision text not null check (decision in ('accepted','not_attributed','confirmed_eligible','not_eligible','disputed')),
  reason text not null check (length(trim(reason)) between 10 and 2000),
  created_at timestamptz not null default now()
);
create trigger referral_reviews_immutable before update or delete on public.referral_reviews
  for each row execute function scour_private.reject_mutation();

-- Outbound notifications are recorded, deduplicated and held until a delivery provider is approved (D16).
-- Payloads carry only references, never personal details.
create table scour_private.notification_outbox (
  id bigint generated always as identity primary key,
  dedupe_key text not null unique check (length(dedupe_key) between 5 and 200),
  kind text not null,
  recipient_kind text not null check (recipient_kind in ('institution','user')),
  recipient_id uuid not null,
  entity_type text not null,
  entity_id uuid not null,
  status text not null default 'held_delivery_disabled' check (status in ('held_delivery_disabled','pending','sent','failed')),
  attempts integer not null default 0 check (attempts >= 0),
  last_error text,
  created_at timestamptz not null default now()
);

create function scour_private.enqueue_notification(p_key text,p_kind text,p_recipient_kind text,p_recipient uuid,p_entity_type text,p_entity uuid) returns void
language sql security definer set search_path='' as $$
  insert into scour_private.notification_outbox(dedupe_key,kind,recipient_kind,recipient_id,entity_type,entity_id)
  values(p_key,p_kind,p_recipient_kind,p_recipient,p_entity_type,p_entity) on conflict(dedupe_key) do nothing
$$;

do $$
declare t text;
begin
  foreach t in array array['partner_agreements','partner_agreement_versions','partner_agreement_scopes','family_learners','referrals','referral_events','enrolment_reports','family_statements','referral_reviews'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
revoke all on scour_private.notification_outbox from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create function scour_private.referral_event(p_referral uuid,p_kind text,p_event text,p_detail jsonb default '{}') returns void
language sql security definer set search_path='' as $$
  insert into public.referral_events(referral_id,actor_id,actor_kind,event,detail) values(p_referral,auth.uid(),p_kind,p_event,coalesce(p_detail,'{}'))
$$;

create function scour_private.pass_code_hash(p_code text) returns text
language sql immutable set search_path='' as $$
  select encode(extensions.digest(upper(regexp_replace(coalesce(p_code,''),'[^A-Za-z0-9]','','g')),'sha256'),'hex')
$$;

create function scour_private.new_pass_code() returns text
language plpgsql volatile set search_path='' as $$
declare alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea := extensions.gen_random_bytes(8); code text := '';
begin
  for i in 0..7 loop code := code || substr(alphabet, (get_byte(b,i) % 31) + 1, 1); end loop;
  return 'SCR-' || substr(code,1,4) || '-' || substr(code,5,4);
end $$;

-- Locks a referral for a scoped mutation. Missing and unauthorised look the same to the caller.
create function scour_private.lock_referral(p_id uuid,p_expected integer) returns public.referrals
language plpgsql security definer set search_path='' as $$
declare r public.referrals;
begin
  select * into r from public.referrals where id=p_id for update;
  if not found then raise exception 'Referral unavailable' using errcode='42501'; end if;
  if p_expected is null or r.version<>p_expected then raise exception 'Referral changed; refresh' using errcode='40001'; end if;
  return r;
end $$;

create function scour_private.can_admit(r public.referrals) returns boolean
language sql stable security definer set search_path='' as $$
  select scour_private.has_school_permission(r.institution_id,r.campus_id,'admissions')
$$;

create function scour_private.referral_reviewer_for(r public.referrals) returns boolean
language sql stable security definer set search_path='' as $$
  -- Staff who also work for the school cannot review that school's referrals.
  select scour_private.has_staff_role('referral_reviewer')
    and not exists(select 1 from public.school_memberships m where m.user_id=auth.uid() and m.institution_id=r.institution_id and m.revoked_at is null)
$$;

create function scour_private.require_reason(p_reason text) returns void
language plpgsql immutable set search_path='' as $$
begin
  if p_reason is null or length(trim(p_reason)) not between 10 and 2000 then raise exception 'Reason required' using errcode='23514'; end if;
end $$;

-- ---------------------------------------------------------------------------
-- Agreement administration (staff with MFA; activation needs a second person)
-- ---------------------------------------------------------------------------
create function public.save_agreement_draft(p_agreement uuid,p_institution uuid,p_reference text,p_terms jsonb,p_scopes jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare a public.partner_agreements; v public.partner_agreement_versions; s jsonb; vid uuid;
begin
  if not scour_private.is_commission_staff() then raise exception 'Commission staff with MFA required' using errcode='42501'; end if;
  if jsonb_typeof(p_terms)<>'object' or exists(select 1 from jsonb_object_keys(p_terms) k where k not in
    ('validFrom','validTo','attributionWindowDays','acknowledgmentDays','feeBasis','fixedFeeMinor','percentageBp','currency','capMinor','rounding','exclusions','qualifyingRule','cancellationRule','signedReference')) then
    raise exception 'Unsupported agreement fields' using errcode='23514'; end if;
  if jsonb_typeof(p_scopes)<>'array' or jsonb_array_length(p_scopes) not between 1 and 50 then raise exception 'One to fifty offering/intake scopes required' using errcode='23514'; end if;
  if p_agreement is null then
    if not scour_private.is_public_institution(p_institution) then raise exception 'Institution unavailable' using errcode='23514'; end if;
    insert into public.partner_agreements(institution_id,reference,created_by) values(p_institution,p_reference,auth.uid()) returning * into a;
  else
    select * into a from public.partner_agreements where id=p_agreement for update;
    if not found or a.institution_id<>p_institution then raise exception 'Agreement unavailable' using errcode='42501'; end if;
  end if;
  select * into v from public.partner_agreement_versions where agreement_id=a.id and status='draft' for update;
  if found then
    delete from public.partner_agreement_scopes where version_id=v.id;
    update public.partner_agreement_versions set
      valid_from=(p_terms->>'validFrom')::date, valid_to=(p_terms->>'validTo')::date,
      attribution_window_days=(p_terms->>'attributionWindowDays')::integer, acknowledgment_days=(p_terms->>'acknowledgmentDays')::integer,
      fee_basis=p_terms->>'feeBasis', fixed_fee_minor=(p_terms->>'fixedFeeMinor')::bigint, percentage_bp=(p_terms->>'percentageBp')::integer,
      currency=p_terms->>'currency', cap_minor=(p_terms->>'capMinor')::bigint, rounding=p_terms->>'rounding', exclusions=p_terms->>'exclusions',
      qualifying_rule=p_terms->>'qualifyingRule', cancellation_rule=p_terms->>'cancellationRule', signed_reference=p_terms->>'signedReference',
      drafted_by=auth.uid()
    where id=v.id;
    vid:=v.id;
  else
    insert into public.partner_agreement_versions(agreement_id,version,valid_from,valid_to,attribution_window_days,acknowledgment_days,fee_basis,fixed_fee_minor,percentage_bp,currency,cap_minor,rounding,exclusions,qualifying_rule,cancellation_rule,signed_reference,drafted_by)
    values(a.id,coalesce((select max(version) from public.partner_agreement_versions where agreement_id=a.id),0)+1,
      (p_terms->>'validFrom')::date,(p_terms->>'validTo')::date,(p_terms->>'attributionWindowDays')::integer,(p_terms->>'acknowledgmentDays')::integer,
      p_terms->>'feeBasis',(p_terms->>'fixedFeeMinor')::bigint,(p_terms->>'percentageBp')::integer,p_terms->>'currency',(p_terms->>'capMinor')::bigint,
      p_terms->>'rounding',p_terms->>'exclusions',p_terms->>'qualifyingRule',p_terms->>'cancellationRule',p_terms->>'signedReference',auth.uid())
    returning id into vid;
  end if;
  for s in select * from jsonb_array_elements(p_scopes) loop
    if not exists(select 1 from public.offering_periods p join public.offerings o on o.id=p.offering_id
      where p.id=(s->>'periodId')::uuid and o.id=(s->>'offeringId')::uuid and o.institution_id=a.institution_id) then
      raise exception 'Scope outside agreement institution' using errcode='23514'; end if;
    insert into public.partner_agreement_scopes(version_id,offering_id,period_id) values(vid,(s->>'offeringId')::uuid,(s->>'periodId')::uuid) on conflict do nothing;
  end loop;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id) values(auth.uid(),'agreement_draft_saved','agreement_version',vid);
  return vid;
end $$;

create function public.activate_agreement_version(p_version uuid,p_reason text) returns uuid
language plpgsql security definer set search_path='' as $$
declare v public.partner_agreement_versions; a public.partner_agreements;
begin
  select * into v from public.partner_agreement_versions where id=p_version for update;
  if not found or not scour_private.is_commission_staff() then raise exception 'Commission staff with MFA required' using errcode='42501'; end if;
  if v.drafted_by=auth.uid() then raise exception 'A second person must review agreement terms' using errcode='42501'; end if;
  perform scour_private.require_reason(p_reason);
  if v.status='active' then return v.id; end if;
  if v.status<>'draft' then raise exception 'Only a draft can be activated' using errcode='40001'; end if;
  if not scour_private.agreement_terms_complete(v) then raise exception 'Agreement terms are not configured' using errcode='23514'; end if;
  if v.valid_to is not null and v.valid_to < scour_private.kigali_today() then raise exception 'Agreement period already ended' using errcode='23514'; end if;
  select * into a from public.partner_agreements where id=v.agreement_id;
  if a.environment<>scour_private.catalogue_environment() then raise exception 'Environment mismatch' using errcode='23514'; end if;
  perform 1 from public.partner_agreement_scopes s join public.partner_agreement_scopes o on o.offering_id=s.offering_id and o.period_id=s.period_id
    join public.partner_agreement_versions ov on ov.id=o.version_id
    where s.version_id=v.id and ov.status='active' and ov.agreement_id<>v.agreement_id;
  if found then raise exception 'Another active agreement already covers one of these intakes' using errcode='23505'; end if;
  update public.partner_agreement_versions set status='superseded' where agreement_id=v.agreement_id and status='active';
  update public.partner_agreement_versions set status='active',reviewed_by=auth.uid(),reviewed_at=now(),review_reason=p_reason where id=v.id;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),'agreement_activated','agreement_version',v.id,jsonb_build_object('reason',p_reason));
  return v.id;
end $$;

create function public.end_agreement_version(p_version uuid,p_reason text) returns uuid
language plpgsql security definer set search_path='' as $$
declare v public.partner_agreement_versions;
begin
  select * into v from public.partner_agreement_versions where id=p_version for update;
  if not found or not scour_private.is_commission_staff() then raise exception 'Commission staff with MFA required' using errcode='42501'; end if;
  perform scour_private.require_reason(p_reason);
  if v.status='ended' then return v.id; end if;
  if v.status<>'active' then raise exception 'Only an active version can end' using errcode='40001'; end if;
  update public.partner_agreement_versions set status='ended' where id=v.id;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),'agreement_ended','agreement_version',v.id,jsonb_build_object('reason',p_reason));
  return v.id;
end $$;

create function public.agreement_admin_list() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not scour_private.is_commission_staff() then raise exception 'Commission staff with MFA required' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
    'id',a.id,'reference',a.reference,'institutionId',a.institution_id,'institutionName',i.name,
    'versions',(select jsonb_agg(jsonb_build_object('id',v.id,'version',v.version,'status',v.status,'configured',scour_private.agreement_terms_complete(v),
      'validFrom',v.valid_from,'validTo',v.valid_to,'attributionWindowDays',v.attribution_window_days,'acknowledgmentDays',v.acknowledgment_days,
      'feeBasis',v.fee_basis,'fixedFeeMinor',v.fixed_fee_minor::text,'percentageBp',v.percentage_bp,'currency',v.currency,'capMinor',v.cap_minor::text,
      'rounding',v.rounding,'exclusions',v.exclusions,'qualifyingRule',v.qualifying_rule,'cancellationRule',v.cancellation_rule,'signedReference',v.signed_reference,
      'draftedBy',v.drafted_by,'reviewedBy',v.reviewed_by,'reviewedAt',v.reviewed_at,
      'scopes',(select coalesce(jsonb_agg(jsonb_build_object('offeringId',s.offering_id,'periodId',s.period_id,'programme',o.programme_name,'intake',p.label)),'[]'::jsonb)
        from public.partner_agreement_scopes s join public.offerings o on o.id=s.offering_id join public.offering_periods p on p.id=s.period_id where s.version_id=v.id))
      order by v.version desc) from public.partner_agreement_versions v where v.agreement_id=a.id)) order by i.name, a.reference)
    from public.partner_agreements a join public.institutions i on i.id=a.institution_id
    where a.environment=scour_private.catalogue_environment()), '[]'::jsonb);
end $$;

-- Public, non-personal: which intakes of an offering accept introductions, and whether a commission disclosure applies.
create function public.referral_options(p_offering uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'periodId',p.id,'intake',p.label,'startsOn',p.starts_on,
    'partner', exists(select 1 from public.partner_agreement_scopes s join public.partner_agreement_versions v on v.id=s.version_id
      where s.offering_id=p.offering_id and s.period_id=p.id and v.status='active' and v.valid_from<=scour_private.kigali_today() and (v.valid_to is null or v.valid_to>=scour_private.kigali_today())))
    order by p.starts_on), '[]'::jsonb)
  from public.offering_periods p
  where p.offering_id=p_offering and scour_private.is_public_offering(p_offering) and p.ends_on>=scour_private.kigali_today()
$$;

-- ---------------------------------------------------------------------------
-- Family operations
-- ---------------------------------------------------------------------------
create function public.save_family_learner(p_id uuid,p_given_name text,p_level public.education_level) returns uuid
language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode='42501'; end if;
  if p_given_name is null or length(trim(p_given_name)) not between 1 and 60 then raise exception 'Learner given name required' using errcode='23514'; end if;
  if (select count(*) from public.family_learners where family_user_id=auth.uid() and erased_at is null) >= 20 and p_id is null then raise exception 'Learner limit reached' using errcode='23514'; end if;
  if p_id is null then
    insert into public.family_learners(family_user_id,given_name,intended_level) values(auth.uid(),trim(p_given_name),p_level) returning id into result;
  else
    update public.family_learners set given_name=trim(p_given_name),intended_level=p_level where id=p_id and family_user_id=auth.uid() and erased_at is null returning id into result;
    if result is null then raise exception 'Learner unavailable' using errcode='42501'; end if;
  end if;
  return result;
end $$;

create function public.family_learners_list() returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'givenName',given_name,'level',intended_level) order by created_at),'[]'::jsonb)
  from public.family_learners where family_user_id=auth.uid() and erased_at is null
$$;

create function public.create_referral(p_idempotency uuid,p_learner uuid,p_offering uuid,p_period uuid,p_contact_name text,p_contact_phone text,p_preferred text,p_message text,p_shared_fields text[],p_adult boolean,p_guardian boolean,p_consent_version text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  required constant text[] := array['contact_name','contact_email','learner_given_name','learner_level','offering','intake'];
  u auth.users; o public.offerings; existing public.referrals; v public.partner_agreement_versions; r public.referrals;
  code text; hash text; delivered boolean; fields text[];
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode='42501'; end if;
  select * into u from auth.users where id=auth.uid();
  -- The permitted adult contact is the verified account email; the phone is shared only if the family adds it.
  if u.email is null or u.email_confirmed_at is null then raise exception 'Verified email required before an introduction' using errcode='42501'; end if;
  if p_idempotency is null then raise exception 'Idempotency key required' using errcode='23514'; end if;
  fields := (select array_agg(distinct f order by f) from unnest(coalesce(p_shared_fields,'{}')) f);
  hash := encode(extensions.digest(concat_ws('|',p_learner,p_offering,p_period,trim(p_contact_name),p_contact_phone,p_preferred,p_message,array_to_string(fields,','),p_adult,p_guardian,p_consent_version),'sha256'),'hex');
  select * into existing from public.referrals where family_user_id=auth.uid() and idempotency_key=p_idempotency;
  if found then
    if existing.request_hash<>hash then raise exception 'This request key was already used for different details' using errcode='23505'; end if;
    return jsonb_build_object('id',existing.id,'replayed',true,'version',existing.version);
  end if;
  if p_consent_version is distinct from 'referral-sharing-2026-10-13' then raise exception 'Current sharing notice must be accepted' using errcode='23514'; end if;
  if p_adult is not true or p_guardian is not true then raise exception 'Adult and guardian confirmation required' using errcode='23514'; end if;
  if not (required <@ fields) or not (fields <@ (required || array['contact_phone','message'])) then raise exception 'Shared fields must include the required set only' using errcode='23514'; end if;
  if (p_contact_phone is not null) <> ('contact_phone' = any(fields)) or (p_message is not null) <> ('message' = any(fields)) then raise exception 'Optional details and sharing choices disagree' using errcode='23514'; end if;
  if p_preferred not in ('email','phone') or (p_preferred='phone' and p_contact_phone is null) then raise exception 'Preferred contact unavailable' using errcode='23514'; end if;
  if not exists(select 1 from public.family_learners where id=p_learner and family_user_id=auth.uid() and erased_at is null) then raise exception 'Learner unavailable' using errcode='42501'; end if;
  select * into o from public.offerings where id=p_offering;
  if not found or not scour_private.is_public_offering(p_offering) then raise exception 'Offering unavailable' using errcode='23514'; end if;
  if not exists(select 1 from public.offering_periods where id=p_period and offering_id=p_offering and ends_on>=scour_private.kigali_today()) then raise exception 'Intake unavailable' using errcode='23514'; end if;
  select av.* into v from public.partner_agreement_scopes s join public.partner_agreement_versions av on av.id=s.version_id
    where s.offering_id=p_offering and s.period_id=p_period and av.status='active'
      and av.valid_from<=scour_private.kigali_today() and (av.valid_to is null or av.valid_to>=scour_private.kigali_today());
  perform 1 from public.referrals where learner_id=p_learner and offering_id=p_offering and period_id=p_period and attribution_status<>'cancelled';
  if found then raise exception 'This learner already has an introduction for this offering and intake' using errcode='23505'; end if;
  delivered := exists(select 1 from public.school_memberships m where m.institution_id=o.institution_id and m.revoked_at is null and 'admissions'=any(m.permissions) and (m.campus_id is null or m.campus_id=o.campus_id));
  code := scour_private.new_pass_code();
  insert into public.referrals(family_user_id,learner_id,institution_id,campus_id,offering_id,period_id,agreement_version_id,commissionable,
    contact_name,contact_email,contact_phone,preferred_contact,message,shared_fields,consent_text_version,consented_at,adult_confirmed,guardian_confirmed,
    pass_code_hash,idempotency_key,request_hash,delivery_status,acknowledgment_due_at,attribution_expires_on)
  values(auth.uid(),p_learner,o.institution_id,o.campus_id,p_offering,p_period,v.id,v.id is not null,
    trim(p_contact_name),u.email,p_contact_phone,p_preferred,p_message,fields,p_consent_version,now(),true,true,
    scour_private.pass_code_hash(code),p_idempotency,hash,case when delivered then 'delivered_to_dashboard' else 'pending_no_recipient' end,
    case when v.id is not null then now()+make_interval(days=>v.acknowledgment_days) end,
    case when v.id is not null then scour_private.kigali_today()+v.attribution_window_days end)
  returning * into r;
  perform scour_private.referral_event(r.id,'family','registered',jsonb_build_object('commissionable',r.commissionable,'agreementVersionId',r.agreement_version_id,'sharedFields',fields,'recipientInstitutionId',r.institution_id));
  perform scour_private.referral_event(r.id,'system',case when delivered then 'delivered_to_dashboard' else 'delivery_pending_no_recipient' end);
  perform scour_private.enqueue_notification('referral_created:'||r.id,'referral_created','institution',r.institution_id,'referral',r.id);
  return jsonb_build_object('id',r.id,'replayed',false,'passCode',code,'version',r.version,'commissionable',r.commissionable,'deliveryStatus',r.delivery_status);
end $$;

create function public.rotate_referral_pass(p_referral uuid) returns text
language plpgsql security definer set search_path='' as $$
declare r public.referrals; code text := scour_private.new_pass_code();
begin
  select * into r from public.referrals where id=p_referral for update;
  if not found or r.family_user_id<>auth.uid() or r.erased_at is not null then raise exception 'Referral unavailable' using errcode='42501'; end if;
  update public.referrals set pass_code_hash=scour_private.pass_code_hash(code),pass_code_rotated_at=now(),updated_at=now() where id=r.id;
  perform scour_private.referral_event(r.id,'family','pass_code_rotated');
  return code;
end $$;

create function public.cancel_referral(p_referral uuid,p_expected integer,p_reason text) returns integer
language plpgsql security definer set search_path='' as $$
declare r public.referrals := scour_private.lock_referral(p_referral,p_expected);
begin
  if r.family_user_id<>auth.uid() then raise exception 'Referral unavailable' using errcode='42501'; end if;
  perform scour_private.require_reason(p_reason);
  if r.attribution_status='cancelled' then raise exception 'Already cancelled' using errcode='40001'; end if;
  if r.enrolment_status in ('awaiting_review','confirmed_eligible') then raise exception 'An enrolment is under review; ask Scour for help instead' using errcode='40001'; end if;
  update public.referrals set attribution_status='cancelled',cancelled_at=now(),version=version+1,updated_at=now() where id=r.id;
  perform scour_private.referral_event(r.id,'family','cancelled',jsonb_build_object('reason',p_reason));
  perform scour_private.enqueue_notification('referral_cancelled:'||r.id,'referral_cancelled','institution',r.institution_id,'referral',r.id);
  return r.version+1;
end $$;

create function public.correct_referral(p_referral uuid,p_expected integer,p_contact_phone text,p_preferred text,p_message text,p_reason text) returns integer
language plpgsql security definer set search_path='' as $$
declare r public.referrals := scour_private.lock_referral(p_referral,p_expected); fields text[];
begin
  if r.family_user_id<>auth.uid() or r.erased_at is not null then raise exception 'Referral unavailable' using errcode='42501'; end if;
  perform scour_private.require_reason(p_reason);
  if r.attribution_status='cancelled' then raise exception 'Cancelled referrals cannot change' using errcode='40001'; end if;
  if p_preferred not in ('email','phone') or (p_preferred='phone' and p_contact_phone is null) then raise exception 'Preferred contact unavailable' using errcode='23514'; end if;
  fields := array(select f from unnest(r.shared_fields) f where f not in ('contact_phone','message'))
    || case when p_contact_phone is not null then array['contact_phone'] else '{}'::text[] end
    || case when p_message is not null then array['message'] else '{}'::text[] end;
  update public.referrals set contact_phone=p_contact_phone,preferred_contact=p_preferred,message=p_message,
    shared_fields=(select array_agg(distinct f order by f) from unnest(fields) f),version=version+1,updated_at=now() where id=r.id;
  perform scour_private.referral_event(r.id,'family','details_corrected',jsonb_build_object('reason',p_reason,'sharedFields',fields));
  return r.version+1;
end $$;

create function public.submit_family_statement(p_referral uuid,p_expected integer,p_statement text,p_note text) returns integer
language plpgsql security definer set search_path='' as $$
declare r public.referrals := scour_private.lock_referral(p_referral,p_expected);
begin
  -- Only the family's own account can make a family-account statement; schools never can (FR21).
  if r.family_user_id<>auth.uid() then raise exception 'Referral unavailable' using errcode='42501'; end if;
  return scour_private.apply_family_statement(r,p_statement,'family_account',p_note);
end $$;

create function public.record_assisted_statement(p_referral uuid,p_expected integer,p_statement text,p_method_note text) returns integer
language plpgsql security definer set search_path='' as $$
declare r public.referrals := scour_private.lock_referral(p_referral,p_expected);
begin
  if not scour_private.referral_reviewer_for(r) then raise exception 'Independent referral reviewer with MFA required' using errcode='42501'; end if;
  return scour_private.apply_family_statement(r,p_statement,'staff_assisted',p_method_note);
end $$;

-- ---------------------------------------------------------------------------
-- School admissions operations
-- ---------------------------------------------------------------------------
create function public.acknowledge_referral(p_referral uuid,p_expected integer,p_decision text,p_reason text) returns integer
language plpgsql security definer set search_path='' as $$
declare r public.referrals := scour_private.lock_referral(p_referral,p_expected); late boolean;
begin
  if not scour_private.can_admit(r) then raise exception 'Referral unavailable' using errcode='42501'; end if;
  if p_decision not in ('accept','dispute_preexisting') then raise exception 'Unsupported decision' using errcode='23514'; end if;
  if p_decision='dispute_preexisting' then perform scour_private.require_reason(p_reason); end if;
  if r.attribution_status not in ('awaiting_acknowledgment','acknowledgment_overdue') then raise exception 'Acknowledgment already recorded' using errcode='40001'; end if;
  late := r.attribution_status='acknowledgment_overdue';
  update public.referrals set attribution_status=case when p_decision='accept' then 'accepted' else 'disputed_preexisting' end,version=version+1,updated_at=now() where id=r.id;
  perform scour_private.referral_event(r.id,'school',case when p_decision='accept' then 'acknowledged' else 'disputed_preexisting' end,jsonb_build_object('reason',p_reason,'afterDeadline',late));
  perform scour_private.enqueue_notification('referral_ack:'||r.id||':'||r.version,'referral_acknowledged','user',r.family_user_id,'referral',r.id);
  return r.version+1;
end $$;

create function public.record_referral_progress(p_referral uuid,p_expected integer,p_progress text,p_note text) returns integer
language plpgsql security definer set search_path='' as $$
declare r public.referrals := scour_private.lock_referral(p_referral,p_expected);
begin
  if not scour_private.can_admit(r) then raise exception 'Referral unavailable' using errcode='42501'; end if;
  -- Visits, applications and offers are progress only; none of them can record enrolment (FR20).
  if p_progress not in ('visit_arranged','visited','applied','offered','declined') then raise exception 'Unsupported progress' using errcode='23514'; end if;
  if r.attribution_status in ('cancelled','not_attributed') then raise exception 'Referral is closed' using errcode='40001'; end if;
  if p_note is not null and length(p_note)>1000 then raise exception 'Note too long' using errcode='23514'; end if;
  update public.referrals set progress=p_progress,version=version+1,updated_at=now() where id=r.id;
  perform scour_private.referral_event(r.id,'school','progress_'||p_progress,jsonb_build_object('note',p_note));
  perform scour_private.enqueue_notification('referral_progress:'||r.id||':'||r.version,'referral_progress','user',r.family_user_id,'referral',r.id);
  return r.version+1;
end $$;

create function public.report_enrolment(p_referral uuid,p_expected integer,p_outcome text,p_enrolled_on date,p_evidence_summary text,p_evidence_reference text) returns integer
language plpgsql security definer set search_path='' as $$
declare r public.referrals := scour_private.lock_referral(p_referral,p_expected);
begin
  if not scour_private.can_admit(r) then raise exception 'Referral unavailable' using errcode='42501'; end if;
  if r.attribution_status in ('cancelled','not_attributed') then raise exception 'Referral is closed' using errcode='40001'; end if;
  if r.enrolment_status in ('confirmed_eligible','not_eligible') then raise exception 'Enrolment already reviewed' using errcode='40001'; end if;
  if p_outcome='enrolled' and (p_enrolled_on is null or p_enrolled_on>scour_private.kigali_today()) then raise exception 'Enrolment date must be known and not in the future' using errcode='23514'; end if;
  insert into public.enrolment_reports(referral_id,reported_by,outcome,enrolled_on,evidence_summary,evidence_reference)
    values(r.id,auth.uid(),p_outcome,case when p_outcome='enrolled' then p_enrolled_on end,p_evidence_summary,p_evidence_reference);
  update public.referrals set enrolment_status=case when p_outcome='enrolled' then 'school_reported_enrolled' else 'school_reported_not_enrolled' end,version=version+1,updated_at=now() where id=r.id;
  perform scour_private.referral_event(r.id,'school','enrolment_reported',jsonb_build_object('outcome',p_outcome));
  perform scour_private.enqueue_notification('referral_enrolment_report:'||r.id||':'||r.version,'family_confirmation_requested','user',r.family_user_id,'referral',r.id);
  return r.version+1;
end $$;

-- Applies a statement and moves the enrolment history. Disagreement always goes to review.
create function scour_private.apply_family_statement(r public.referrals,p_statement text,p_method text,p_note text) returns integer
language plpgsql security definer set search_path='' as $$
declare outcome text; next_status text;
begin
  if p_statement not in ('confirmed','did_not_enrol','incorrect_details','need_help') then raise exception 'Unsupported statement' using errcode='23514'; end if;
  if r.enrolment_status not in ('school_reported_enrolled','school_reported_not_enrolled','awaiting_review','disputed') then raise exception 'The school has not reported an outcome yet' using errcode='40001'; end if;
  select e.outcome into outcome from public.enrolment_reports e where e.referral_id=r.id order by e.created_at desc limit 1;
  next_status := case
    when p_statement='confirmed' and outcome='enrolled' then 'awaiting_review'
    when p_statement='did_not_enrol' and outcome='not_enrolled' then 'awaiting_review'
    else 'disputed' end;
  insert into public.family_statements(referral_id,statement,method,recorded_by,note) values(r.id,p_statement,p_method,auth.uid(),p_note);
  update public.referrals set enrolment_status=next_status,version=version+1,updated_at=now() where id=r.id;
  perform scour_private.referral_event(r.id,case when p_method='family_account' then 'family' else 'staff' end,'family_statement',jsonb_build_object('statement',p_statement,'method',p_method));
  return r.version+1;
end $$;

-- ---------------------------------------------------------------------------
-- Scour review (independent staff with MFA)
-- ---------------------------------------------------------------------------
create function public.review_attribution(p_referral uuid,p_expected integer,p_decision text,p_reason text) returns integer
language plpgsql security definer set search_path='' as $$
declare r public.referrals := scour_private.lock_referral(p_referral,p_expected);
begin
  if not scour_private.referral_reviewer_for(r) then raise exception 'Independent referral reviewer with MFA required' using errcode='42501'; end if;
  perform scour_private.require_reason(p_reason);
  if p_decision not in ('accepted','not_attributed') then raise exception 'Unsupported decision' using errcode='23514'; end if;
  if r.attribution_status not in ('disputed_preexisting','acknowledgment_overdue') then raise exception 'Attribution is not awaiting review' using errcode='40001'; end if;
  insert into public.referral_reviews(referral_id,reviewer_id,kind,decision,reason) values(r.id,auth.uid(),'attribution',p_decision,p_reason);
  update public.referrals set attribution_status=p_decision,version=version+1,updated_at=now() where id=r.id;
  perform scour_private.referral_event(r.id,'staff','attribution_'||p_decision,jsonb_build_object('reason',p_reason));
  return r.version+1;
end $$;

create function public.review_enrolment(p_referral uuid,p_expected integer,p_decision text,p_reason text) returns integer
language plpgsql security definer set search_path='' as $$
declare r public.referrals := scour_private.lock_referral(p_referral,p_expected); rep public.enrolment_reports; st public.family_statements;
begin
  if not scour_private.referral_reviewer_for(r) then raise exception 'Independent referral reviewer with MFA required' using errcode='42501'; end if;
  perform scour_private.require_reason(p_reason);
  if p_decision not in ('confirmed_eligible','not_eligible','disputed') then raise exception 'Unsupported decision' using errcode='23514'; end if;
  if r.enrolment_status not in ('school_reported_enrolled','school_reported_not_enrolled','awaiting_review','disputed') then raise exception 'No reported outcome to review' using errcode='40001'; end if;
  if p_decision='confirmed_eligible' then
    select * into rep from public.enrolment_reports where referral_id=r.id order by created_at desc limit 1;
    select * into st from public.family_statements where referral_id=r.id order by created_at desc limit 1;
    -- Evidence, attribution and the family's own confirmation are all required; two statements alone are not enough.
    if r.attribution_status<>'accepted' then raise exception 'Attribution has not been accepted' using errcode='23514'; end if;
    if rep.outcome is distinct from 'enrolled' then raise exception 'No school enrolment report' using errcode='23514'; end if;
    if st.statement is distinct from 'confirmed' or st.created_at<rep.created_at then raise exception 'The family has not confirmed this enrolment' using errcode='23514'; end if;
    if r.enrolment_status='disputed' then raise exception 'Resolve the dispute with new statements first' using errcode='23514'; end if;
    if r.commissionable and rep.enrolled_on>r.attribution_expires_on then raise exception 'Enrolment is outside the attribution window' using errcode='23514'; end if;
  end if;
  insert into public.referral_reviews(referral_id,reviewer_id,kind,decision,reason) values(r.id,auth.uid(),'enrolment',p_decision,p_reason);
  update public.referrals set enrolment_status=p_decision,version=version+1,updated_at=now() where id=r.id;
  perform scour_private.referral_event(r.id,'staff','enrolment_'||p_decision,jsonb_build_object('reason',p_reason));
  return r.version+1;
end $$;

-- Deadlines are recorded explicitly. Silence never becomes acceptance.
create function public.sweep_referral_deadlines() returns jsonb
language plpgsql security definer set search_path='' as $$
declare overdue integer; expired integer; x record;
begin
  if not scour_private.has_staff_role('referral_reviewer') then raise exception 'Referral reviewer with MFA required' using errcode='42501'; end if;
  overdue := 0; expired := 0;
  for x in select id from public.referrals where attribution_status='awaiting_acknowledgment' and acknowledgment_due_at<now() for update skip locked loop
    update public.referrals set attribution_status='acknowledgment_overdue',version=version+1,updated_at=now() where id=x.id;
    perform scour_private.referral_event(x.id,'system','acknowledgment_overdue'); overdue := overdue+1;
  end loop;
  for x in select id from public.referrals where attribution_status in ('awaiting_acknowledgment','accepted','acknowledgment_overdue','disputed_preexisting')
      and enrolment_status='not_reported' and attribution_expires_on<scour_private.kigali_today() for update skip locked loop
    update public.referrals set attribution_status='attribution_expired',version=version+1,updated_at=now() where id=x.id;
    perform scour_private.referral_event(x.id,'system','attribution_expired'); expired := expired+1;
  end loop;
  return jsonb_build_object('acknowledgmentOverdue',overdue,'attributionExpired',expired);
end $$;

-- Erases personal contact details while keeping the minimal record financial obligations may need (FR24).
create function public.erase_referral_personal_data(p_referral uuid,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
declare r public.referrals;
begin
  select * into r from public.referrals where id=p_referral for update;
  if not found or not scour_private.referral_reviewer_for(r) then raise exception 'Independent referral reviewer with MFA required' using errcode='42501'; end if;
  perform scour_private.require_reason(p_reason);
  if r.erased_at is not null then return; end if;
  update public.referrals set contact_name=null,contact_email=null,contact_phone=null,message=null,erased_at=now(),
    shared_fields=array(select f from unnest(shared_fields) f where f not in ('contact_phone','message')),version=version+1,updated_at=now() where id=r.id;
  update public.family_learners set given_name=null,erased_at=now() where id=r.learner_id and erased_at is null
    and not exists(select 1 from public.referrals o where o.learner_id=r.learner_id and o.id<>r.id and o.erased_at is null);
  perform scour_private.referral_event(r.id,'staff','personal_data_erased',jsonb_build_object('reason',p_reason));
end $$;

-- ---------------------------------------------------------------------------
-- Reads (role-aware projections)
-- ---------------------------------------------------------------------------
create function scour_private.referral_summary(r public.referrals) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('id',r.id,'version',r.version,'createdAt',r.created_at,
    'institution',jsonb_build_object('id',i.id,'name',i.name,'slug',i.slug),'campus',c.name,
    'offering',jsonb_build_object('id',o.id,'programme',o.programme_name,'level',o.level),
    'intake',jsonb_build_object('id',p.id,'label',p.label,'startsOn',p.starts_on),
    'learner',jsonb_build_object('id',l.id,'givenName',l.given_name,'level',l.intended_level),
    'commissionable',r.commissionable,'attributionStatus',r.attribution_status,'deliveryStatus',r.delivery_status,
    'progress',r.progress,'enrolmentStatus',r.enrolment_status,'acknowledgmentDueAt',r.acknowledgment_due_at,
    'attributionExpiresOn',r.attribution_expires_on,'erased',r.erased_at is not null)
  from public.institutions i, public.campuses c, public.offerings o, public.offering_periods p, public.family_learners l
  where i.id=r.institution_id and c.id=r.campus_id and o.id=r.offering_id and p.id=r.period_id and l.id=r.learner_id
$$;

create function public.family_referrals() returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(scour_private.referral_summary(r) order by r.created_at desc),'[]'::jsonb)
  from (select * from public.referrals where family_user_id=auth.uid() order by created_at desc limit 100) r
$$;

create function public.school_referral_queue(p_institution uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not exists(select 1 from public.school_memberships m where m.user_id=auth.uid() and m.institution_id=p_institution and m.revoked_at is null and 'admissions'=any(m.permissions)) then
    raise exception 'Admissions permission required' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(scour_private.referral_summary(r) order by r.created_at desc)
    from (select * from public.referrals x where x.institution_id=p_institution and scour_private.can_admit(x) order by x.created_at desc limit 200) r),'[]'::jsonb);
end $$;

create function public.referral_review_queue() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not scour_private.has_staff_role('referral_reviewer') then raise exception 'Referral reviewer with MFA required' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(scour_private.referral_summary(r) order by r.updated_at desc)
    from (select * from public.referrals x where scour_private.referral_reviewer_for(x)
      and (x.attribution_status in ('disputed_preexisting','acknowledgment_overdue') or x.enrolment_status in ('school_reported_enrolled','school_reported_not_enrolled','awaiting_review','disputed'))
      order by x.updated_at desc limit 200) r),'[]'::jsonb);
end $$;

create function public.referral_detail(p_referral uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare r public.referrals; viewer text;
begin
  select * into r from public.referrals where id=p_referral;
  if not found then raise exception 'Referral unavailable' using errcode='42501'; end if;
  viewer := case when r.family_user_id=auth.uid() then 'family' when scour_private.can_admit(r) then 'school'
    when scour_private.referral_reviewer_for(r) then 'staff' end;
  if viewer is null then raise exception 'Referral unavailable' using errcode='42501'; end if;
  return scour_private.referral_summary(r) || jsonb_build_object(
    'viewer',viewer,
    -- The school sees only the fields the family chose to share; staff see the same shared set.
    'contact',case when r.erased_at is not null then null else jsonb_build_object('name',r.contact_name,'email',r.contact_email,
      'phone',case when 'contact_phone'=any(r.shared_fields) then r.contact_phone end,'preferred',r.preferred_contact,
      'message',case when 'message'=any(r.shared_fields) then r.message end) end,
    'sharedFields',r.shared_fields,'consentedAt',r.consented_at,'consentTextVersion',r.consent_text_version,
    'agreement',case when viewer='staff' and r.agreement_version_id is not null then (select jsonb_build_object('id',v.id,'version',v.version,'reference',a.reference,'feeBasis',v.fee_basis,'attributionWindowDays',v.attribution_window_days)
      from public.partner_agreement_versions v join public.partner_agreements a on a.id=v.agreement_id where v.id=r.agreement_version_id) end,
    'events',(select coalesce(jsonb_agg(jsonb_build_object('event',e.event,'actorKind',e.actor_kind,'at',e.created_at,
        'reason',case when viewer<>'family' or e.actor_kind<>'staff' then e.detail->>'reason' end,
        'statement',e.detail->>'statement','outcome',e.detail->>'outcome','afterDeadline',(e.detail->>'afterDeadline')::boolean) order by e.id),'[]'::jsonb)
      from public.referral_events e where e.referral_id=r.id),
    'enrolmentReports',(select coalesce(jsonb_agg(jsonb_build_object('outcome',x.outcome,'enrolledOn',x.enrolled_on,
        'evidenceSummary',case when viewer<>'family' then x.evidence_summary end,'evidenceReference',case when viewer<>'family' then x.evidence_reference end,'at',x.created_at) order by x.created_at),'[]'::jsonb)
      from public.enrolment_reports x where x.referral_id=r.id),
    'familyStatements',(select coalesce(jsonb_agg(jsonb_build_object('statement',s.statement,'method',s.method,'at',s.created_at,
        'note',case when viewer<>'school' then s.note end) order by s.created_at),'[]'::jsonb)
      from public.family_statements s where s.referral_id=r.id),
    'reviews',(select coalesce(jsonb_agg(jsonb_build_object('kind',v.kind,'decision',v.decision,'reason',v.reason,'at',v.created_at) order by v.created_at),'[]'::jsonb)
      from public.referral_reviews v where v.referral_id=r.id));
end $$;

-- A school scanning a pass sees a referral only within its own admissions scope; anyone else learns nothing.
create function public.lookup_referral_pass(p_institution uuid,p_code text) returns uuid
language plpgsql security definer set search_path='' as $$
declare r public.referrals;
begin
  if not exists(select 1 from public.school_memberships m where m.user_id=auth.uid() and m.institution_id=p_institution and m.revoked_at is null and 'admissions'=any(m.permissions)) then
    raise exception 'Admissions permission required' using errcode='42501'; end if;
  select * into r from public.referrals where pass_code_hash=scour_private.pass_code_hash(p_code) and institution_id=p_institution;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),'referral_pass_lookup','institution',p_institution,jsonb_build_object('matched',found and scour_private.can_admit(r)));
  if not found or not scour_private.can_admit(r) then return null; end if;
  perform scour_private.referral_event(r.id,'school','pass_scanned');
  return r.id;
end $$;

-- A newly granted admissions member makes pending introductions deliverable to the dashboard.
create function scour_private.deliver_pending_referrals() returns trigger
language plpgsql security definer set search_path='' as $$
declare x record;
begin
  if new.revoked_at is null and 'admissions'=any(new.permissions) then
    for x in select id from public.referrals where institution_id=new.institution_id and delivery_status='pending_no_recipient'
        and attribution_status<>'cancelled' and (new.campus_id is null or campus_id=new.campus_id) for update loop
      update public.referrals set delivery_status='delivered_to_dashboard',updated_at=now() where id=x.id;
      insert into public.referral_events(referral_id,actor_id,actor_kind,event) values(x.id,null,'system','delivered_to_dashboard');
    end loop;
  end if;
  return new;
end $$;
create trigger memberships_deliver_referrals after insert or update of permissions,revoked_at on public.school_memberships
  for each row execute function scour_private.deliver_pending_referrals();

-- ---------------------------------------------------------------------------
-- Grants: authenticated callers may only use the scoped functions.
-- ---------------------------------------------------------------------------
revoke execute on all functions in schema scour_private from public, anon, authenticated;
grant execute on function scour_private.catalogue_environment(), scour_private.is_public_institution(uuid), scour_private.is_public_offering(uuid), scour_private.is_public_evidence(uuid) to anon, authenticated;
grant execute on function scour_private.is_reviewer(uuid), scour_private.is_member(uuid,uuid), scour_private.has_staff_role(text), scour_private.has_school_permission(uuid,uuid,text) to authenticated;

do $$
declare f text;
begin
  foreach f in array array[
    'save_agreement_draft(uuid,uuid,text,jsonb,jsonb)','activate_agreement_version(uuid,text)','end_agreement_version(uuid,text)','agreement_admin_list()',
    'save_family_learner(uuid,text,public.education_level)','family_learners_list()',
    'create_referral(uuid,uuid,uuid,uuid,text,text,text,text,text[],boolean,boolean,text)','rotate_referral_pass(uuid)','cancel_referral(uuid,integer,text)',
    'correct_referral(uuid,integer,text,text,text,text)','submit_family_statement(uuid,integer,text,text)','record_assisted_statement(uuid,integer,text,text)',
    'acknowledge_referral(uuid,integer,text,text)','record_referral_progress(uuid,integer,text,text)','report_enrolment(uuid,integer,text,date,text,text)',
    'review_attribution(uuid,integer,text,text)','review_enrolment(uuid,integer,text,text)','sweep_referral_deadlines()','erase_referral_personal_data(uuid,text)',
    'family_referrals()','school_referral_queue(uuid)','referral_review_queue()','referral_detail(uuid)','lookup_referral_pass(uuid,text)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
revoke execute on function public.referral_options(uuid) from public;
grant execute on function public.referral_options(uuid) to anon, authenticated;
notify pgrst,'reload schema';
