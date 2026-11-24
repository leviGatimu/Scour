-- Teacher recruitment (FR25-FR32; UC11, UC12). Private teacher profiles and CVs, moderated school vacancies,
-- deadline-safe application snapshots, scoped hiring review and separate hiring outcome statements.
-- No table here refers to referral or commission tables: employment never creates student commission (FR31).

-- Rate limits for the new journeys share the existing distributed PostgreSQL counter.
create or replace function public.consume_request_budget(p_bucket text,p_action text) returns boolean language plpgsql security definer set search_path='' as $$
declare slot bigint:=floor(extract(epoch from now())/60);limit_value integer;hits integer;global_hits integer;
begin
 if p_bucket is null or (p_bucket<>'shared-guest' and p_bucket !~ '^[a-f0-9-]{36}$') or p_action is null or p_action not in ('public','auth','operator','correction','referral','application','upload','pass_lookup') then raise exception 'Invalid budget scope' using errcode='23514';end if;
 limit_value:=case p_action when 'public' then 300 when 'auth' then 50 when 'operator' then 100 when 'referral' then 10 when 'application' then 10 when 'upload' then 10 when 'pass_lookup' then 20 else 10 end;
 perform pg_advisory_xact_lock(839164212);
 delete from scour_private.request_budgets where expires_at<now();
 if (select count(*) from scour_private.request_budgets)>=5000 and not exists(select 1 from scour_private.request_budgets where bucket=p_bucket and action=p_action and window_slot=slot) then return false;end if;
 insert into scour_private.request_budgets(bucket,action,window_slot,requests,expires_at) values('global',p_action,slot,1,now()+interval '10 minutes') on conflict(bucket,action,window_slot) do update set requests=scour_private.request_budgets.requests+1 returning requests into global_hits;
 if global_hits>2000 then return false;end if;
 insert into scour_private.request_budgets(bucket,action,window_slot,requests,expires_at) values(p_bucket,p_action,slot,1,now()+interval '10 minutes') on conflict(bucket,action,window_slot) do update set requests=scour_private.request_budgets.requests+1 returning requests into hits;
 return hits<=limit_value;
end $$;

-- ---------------------------------------------------------------------------
-- Teacher profile, qualifications and private documents
-- ---------------------------------------------------------------------------
create table public.teacher_profiles (
  user_id uuid primary key references auth.users(id),
  display_name text not null check (length(trim(display_name)) between 2 and 120),
  headline text check (length(headline) <= 200),
  subjects text[] not null check (cardinality(subjects) between 1 and 10),
  levels public.education_level[] not null check (cardinality(levels) between 1 and 5),
  experience_years smallint check (experience_years between 0 and 60),
  preferred_areas text[] not null default '{}' check (cardinality(preferred_areas) <= 10),
  contact_email text not null check (length(contact_email) between 3 and 254),
  contact_phone text check (contact_phone ~ '^\+?[0-9 ]{7,20}$'),
  about text check (length(about) <= 2000),
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.teacher_qualifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.teacher_profiles(user_id),
  title text not null check (length(trim(title)) between 2 and 200),
  institution_name text not null check (length(trim(institution_name)) between 2 and 200),
  awarded_year smallint check (awarded_year between 1950 and 2100),
  -- Only self-reported exists: no documented credential-verification workflow has been approved (FR25).
  evidence_status text not null default 'self_reported' check (evidence_status = 'self_reported'),
  created_at timestamptz not null default now(),
  removed_at timestamptz
);

create table public.private_documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id),
  purpose text not null default 'cv' check (purpose = 'cv'),
  storage_bucket text not null default 'private-documents' check (storage_bucket = 'private-documents'),
  storage_path text not null unique,
  original_name text not null check (length(original_name) between 1 and 200),
  content_type text not null check (content_type in ('application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document')),
  byte_size integer not null check (byte_size between 1 and 2097152),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  scan_status text not null default 'pending' check (scan_status in ('pending','clean','rejected')),
  scanner text,
  scanned_at timestamptz,
  created_at timestamptz not null default now(),
  removed_at timestamptz,
  check (storage_path = owner_id::text || '/' || id::text),
  check ((scan_status = 'pending') = (scanned_at is null))
);
create index private_documents_owner on public.private_documents(owner_id) where removed_at is null;

-- ---------------------------------------------------------------------------
-- Vacancies and moderated versions
-- ---------------------------------------------------------------------------
create table public.vacancies (
  id uuid primary key default gen_random_uuid(),
  environment public.catalogue_environment not null default scour_private.catalogue_environment(),
  institution_id uuid not null references public.institutions(id),
  campus_id uuid,
  created_by uuid not null references auth.users(id),
  status text not null default 'draft' check (status in ('draft','published','closed','filled','cancelled')),
  published_version_id uuid,
  status_reason text,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (campus_id, institution_id) references public.campuses(id, institution_id),
  check ((status = 'draft') = (published_version_id is null) or status = 'cancelled')
);
create trigger vacancies_environment before insert or update of environment on public.vacancies
  for each row execute function scour_private.enforce_record_environment();
create index vacancies_public on public.vacancies(status, institution_id) where published_version_id is not null;

create table public.vacancy_versions (
  id uuid primary key default gen_random_uuid(),
  vacancy_id uuid not null references public.vacancies(id),
  version integer not null,
  review_status text not null default 'draft' check (review_status in ('draft','submitted','approved','returned','rejected','superseded')),
  title text not null check (length(trim(title)) between 3 and 160),
  subject text not null check (length(trim(subject)) between 2 and 80),
  level public.education_level not null,
  contract text not null check (contract in ('permanent','fixed_term','part_time','temporary')),
  requirements text not null check (length(trim(requirements)) between 10 and 4000),
  description text check (length(description) <= 4000),
  questions jsonb not null default '[]' check (jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) <= 5),
  deadline timestamptz not null,
  salary_min_minor bigint check (salary_min_minor > 0),
  salary_max_minor bigint check (salary_max_minor > 0),
  salary_currency char(3) references public.currencies(code),
  salary_period text check (salary_period in ('month','year')),
  -- Moderation rejects any vacancy that charges applicants (FR26).
  no_applicant_fee boolean not null check (no_applicant_fee),
  author_id uuid not null references auth.users(id),
  moderated_by uuid references auth.users(id),
  moderation_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (vacancy_id, version),
  unique (id, vacancy_id),
  -- Missing pay is "Not disclosed": all salary fields are present together or absent together.
  check ((salary_min_minor is null) = (salary_currency is null) and (salary_currency is null) = (salary_period is null)),
  check (salary_max_minor is null or (salary_min_minor is not null and salary_max_minor >= salary_min_minor)),
  check (review_status not in ('approved','returned','rejected') or (moderated_by is not null and moderated_by <> author_id))
);
create unique index vacancy_one_open_version on public.vacancy_versions(vacancy_id) where review_status in ('draft','submitted','returned');
alter table public.vacancies add constraint vacancies_published_version foreign key (published_version_id, id) references public.vacancy_versions(id, vacancy_id);

-- Moderated content is immutable; edits create a new version.
create function scour_private.freeze_vacancy_version() returns trigger
language plpgsql set search_path='' as $$
begin
  if old.review_status in ('approved','rejected','superseded') and row(new.title,new.subject,new.level,new.contract,new.requirements,new.description,new.questions,new.deadline,new.salary_min_minor,new.salary_max_minor,new.salary_currency,new.salary_period)
     is distinct from row(old.title,old.subject,old.level,old.contract,old.requirements,old.description,old.questions,old.deadline,old.salary_min_minor,old.salary_max_minor,old.salary_currency,old.salary_period) then
    raise exception 'Moderated vacancy versions are immutable' using errcode='42501';
  end if;
  return new;
end $$;
create trigger vacancy_versions_frozen before update on public.vacancy_versions for each row execute function scour_private.freeze_vacancy_version();
create trigger vacancy_versions_no_delete before delete on public.vacancy_versions for each row execute function scour_private.reject_mutation();

-- ---------------------------------------------------------------------------
-- Applications
-- ---------------------------------------------------------------------------
create table public.teacher_applications (
  id uuid primary key default gen_random_uuid(),
  vacancy_id uuid not null references public.vacancies(id),
  vacancy_version_id uuid not null,
  teacher_id uuid not null references auth.users(id),
  status text not null default 'received' check (status in ('received','under_review','shortlisted','interview','offer','hired','rejected','withdrawn','vacancy_cancelled')),
  profile_snapshot jsonb not null check (octet_length(profile_snapshot::text) <= 20000),
  cv_document_id uuid not null references public.private_documents(id),
  answers jsonb not null check (jsonb_typeof(answers) = 'array' and octet_length(answers::text) <= 12000),
  consent_text_version text not null,
  consented_at timestamptz not null,
  idempotency_key uuid not null,
  request_hash text not null,
  version integer not null default 1,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (vacancy_version_id, vacancy_id) references public.vacancy_versions(id, vacancy_id),
  unique (teacher_id, idempotency_key),
  -- One application per teacher and vacancy; reapplying after withdrawal is not allowed (D18 explicit policy).
  unique (vacancy_id, teacher_id)
);
create index applications_vacancy on public.teacher_applications(vacancy_id, submitted_at);

-- The submitted snapshot never changes; only the status moves.
create function scour_private.freeze_application() returns trigger
language plpgsql set search_path='' as $$
begin
  if row(new.vacancy_id,new.vacancy_version_id,new.teacher_id,new.profile_snapshot,new.cv_document_id,new.answers,new.consent_text_version,new.consented_at,new.submitted_at)
     is distinct from row(old.vacancy_id,old.vacancy_version_id,old.teacher_id,old.profile_snapshot,old.cv_document_id,old.answers,old.consent_text_version,old.consented_at,old.submitted_at) then
    raise exception 'Submitted application materials are immutable' using errcode='42501';
  end if;
  return new;
end $$;
create trigger applications_frozen before update on public.teacher_applications for each row execute function scour_private.freeze_application();
create trigger applications_no_delete before delete on public.teacher_applications for each row execute function scour_private.reject_mutation();

create table public.application_events (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.teacher_applications(id),
  actor_id uuid,
  actor_kind text not null check (actor_kind in ('teacher','school','staff','system')),
  from_status text,
  to_status text,
  visible_to_applicant boolean not null,
  message text check (length(message) <= 1000),
  created_at timestamptz not null default now()
);
create index application_events_app on public.application_events(application_id, id);

create table public.application_notes (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.teacher_applications(id),
  author_id uuid not null references auth.users(id),
  note text not null check (length(trim(note)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table public.hire_statements (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.teacher_applications(id),
  statement text not null check (statement in ('confirmed_employment','disputed')),
  note text check (length(note) <= 1000),
  created_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['application_events','application_notes','hire_statements'] loop
    execute format('create trigger %I before update or delete on public.%I for each row execute function scour_private.reject_mutation()', t || '_immutable', t);
  end loop;
  foreach t in array array['teacher_profiles','teacher_qualifications','private_documents','vacancies','vacancy_versions','teacher_applications','application_events','application_notes','hire_statements'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Private document storage (D17). Owners upload only into their own registered, pending path.
-- Nobody reads objects directly: access is a short-lived signed link issued after an audited authorisation check.
-- ---------------------------------------------------------------------------
do $$
begin
  if exists(select 1 from pg_tables where schemaname='storage' and tablename='buckets') then
    insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
    values('private-documents','private-documents',false,2097152,array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
    on conflict (id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
    execute $p$create policy private_documents_owner_upload on storage.objects for insert to authenticated with check (
      bucket_id='private-documents' and exists(select 1 from public.private_documents d where d.storage_path=name and d.owner_id=auth.uid() and d.scan_status='pending' and d.removed_at is null))$p$;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create function scour_private.vacancy_open(v public.vacancies,vv public.vacancy_versions) returns boolean
language sql stable set search_path='' as $$ select v.status='published' and vv.deadline>now() $$;

create function scour_private.can_hire(v public.vacancies) returns boolean
language sql stable security definer set search_path='' as $$
  select scour_private.has_school_permission(v.institution_id,v.campus_id,'hiring')
$$;

create function scour_private.application_event(p_app uuid,p_kind text,p_from text,p_to text,p_visible boolean,p_message text) returns void
language sql security definer set search_path='' as $$
  insert into public.application_events(application_id,actor_id,actor_kind,from_status,to_status,visible_to_applicant,message)
  values(p_app,auth.uid(),p_kind,p_from,p_to,p_visible,p_message)
$$;

create function scour_private.vacancy_public_json(v public.vacancies,vv public.vacancy_versions) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('id',v.id,'version',vv.version,'title',vv.title,'subject',vv.subject,'level',vv.level,'contract',vv.contract,
    'requirements',vv.requirements,'description',vv.description,'questions',vv.questions,'deadline',vv.deadline,
    'salary',case when vv.salary_min_minor is null then null else jsonb_build_object('minMinor',vv.salary_min_minor::text,'maxMinor',vv.salary_max_minor::text,'currency',vv.salary_currency,'period',vv.salary_period) end,
    'status',v.status,'open',scour_private.vacancy_open(v,vv),
    'institution',jsonb_build_object('id',i.id,'name',i.name,'slug',i.slug,'type',i.institution_type),
    'campus',(select jsonb_build_object('id',c.id,'name',c.name,'areaId',c.area_id,'areaName',a.name) from public.campuses c left join public.areas a on a.id=c.area_id where c.id=v.campus_id),
    'synthetic',v.environment='synthetic')
  from public.institutions i where i.id=v.institution_id
$$;

create function scour_private.validate_vacancy_fields(p jsonb) returns void
language plpgsql immutable set search_path='' as $$
declare q jsonb;
begin
  if jsonb_typeof(p)<>'object' or exists(select 1 from jsonb_object_keys(p) k where k not in
    ('title','subject','level','contract','requirements','description','questions','deadline','salaryMinMinor','salaryMaxMinor','salaryCurrency','salaryPeriod','noApplicantFee')) then
    raise exception 'Unsupported vacancy fields' using errcode='23514'; end if;
  if p->'questions' is not null then
    if jsonb_typeof(p->'questions')<>'array' or jsonb_array_length(p->'questions')>5 then raise exception 'Up to five questions' using errcode='23514'; end if;
    for q in select * from jsonb_array_elements(p->'questions') loop
      if jsonb_typeof(q)<>'string' or length(trim(q#>>'{}')) not between 5 and 300 then raise exception 'Questions must be 5 to 300 characters' using errcode='23514'; end if;
    end loop;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Teacher operations
-- ---------------------------------------------------------------------------
create function public.save_teacher_profile(p jsonb,p_expected integer) returns integer
language plpgsql security definer set search_path='' as $$
declare cur public.teacher_profiles; result integer; areas text[]; subj text[];
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode='42501'; end if;
  if jsonb_typeof(p)<>'object' or exists(select 1 from jsonb_object_keys(p) k where k not in ('displayName','headline','subjects','levels','experienceYears','preferredAreas','contactPhone','about')) then
    raise exception 'Unsupported profile fields' using errcode='23514'; end if;
  subj := array(select trim(x) from jsonb_array_elements_text(coalesce(p->'subjects','[]')) x);
  if exists(select 1 from unnest(subj) s where length(s) not between 2 and 60) then raise exception 'Subjects must be 2 to 60 characters' using errcode='23514'; end if;
  areas := array(select jsonb_array_elements_text(coalesce(p->'preferredAreas','[]')));
  if exists(select 1 from unnest(areas) a where not exists(select 1 from public.areas r where r.id=a)) then raise exception 'Unknown area' using errcode='23514'; end if;
  select * into cur from public.teacher_profiles where user_id=auth.uid() for update;
  if found and (p_expected is null or cur.version<>p_expected) then raise exception 'Profile changed; refresh' using errcode='40001'; end if;
  insert into public.teacher_profiles(user_id,display_name,headline,subjects,levels,experience_years,preferred_areas,contact_email,contact_phone,about)
  values(auth.uid(),trim(p->>'displayName'),p->>'headline',subj,array(select jsonb_array_elements_text(coalesce(p->'levels','[]'))::public.education_level),
    (p->>'experienceYears')::smallint,areas,(select email from auth.users where id=auth.uid()),p->>'contactPhone',p->>'about')
  on conflict(user_id) do update set display_name=excluded.display_name,headline=excluded.headline,subjects=excluded.subjects,levels=excluded.levels,
    experience_years=excluded.experience_years,preferred_areas=excluded.preferred_areas,contact_email=excluded.contact_email,contact_phone=excluded.contact_phone,
    about=excluded.about,version=public.teacher_profiles.version+1,updated_at=now()
  returning version into result;
  return result;
end $$;

create function public.add_teacher_qualification(p_title text,p_institution text,p_year smallint) returns uuid
language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
  if not exists(select 1 from public.teacher_profiles where user_id=auth.uid()) then raise exception 'Create your teacher profile first' using errcode='42501'; end if;
  if (select count(*) from public.teacher_qualifications where user_id=auth.uid() and removed_at is null)>=20 then raise exception 'Qualification limit reached' using errcode='23514'; end if;
  insert into public.teacher_qualifications(user_id,title,institution_name,awarded_year) values(auth.uid(),trim(p_title),trim(p_institution),p_year) returning id into result;
  return result;
end $$;

create function public.remove_teacher_qualification(p_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  update public.teacher_qualifications set removed_at=now() where id=p_id and user_id=auth.uid() and removed_at is null;
  if not found then raise exception 'Qualification unavailable' using errcode='42501'; end if;
end $$;

create function public.register_private_document(p_id uuid,p_original_name text,p_content_type text,p_byte_size integer,p_sha256 text) returns text
language plpgsql security definer set search_path='' as $$
declare path text;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode='42501'; end if;
  if (select count(*) from public.private_documents where owner_id=auth.uid() and removed_at is null)>=10 then raise exception 'Document limit reached; remove an old CV first' using errcode='23514'; end if;
  path := auth.uid()::text || '/' || p_id::text;
  insert into public.private_documents(id,owner_id,storage_path,original_name,content_type,byte_size,sha256)
  values(p_id,auth.uid(),path,p_original_name,p_content_type,p_byte_size,lower(p_sha256));
  return path;
end $$;

-- Only the trusted server scanner (service role) records results. The synthetic test adapter cannot mark
-- documents safe in a production catalogue.
create function public.record_document_scan(p_document uuid,p_clean boolean,p_scanner text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if p_scanner is null or p_scanner !~ '^[a-z0-9-]{3,40}$' then raise exception 'Scanner name required' using errcode='23514'; end if;
  if p_scanner='synthetic-test' and scour_private.catalogue_environment()<>'synthetic' then raise exception 'Synthetic scanner cannot clear production documents' using errcode='42501'; end if;
  update public.private_documents set scan_status=case when p_clean then 'clean' else 'rejected' end,scanner=p_scanner,scanned_at=now()
    where id=p_document and scan_status='pending';
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(null,'document_scanned','document',p_document,jsonb_build_object('clean',p_clean,'scanner',p_scanner));
end $$;

create function public.remove_private_document(p_document uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare d public.private_documents; referenced boolean;
begin
  select * into d from public.private_documents where id=p_document and owner_id=auth.uid() and removed_at is null for update;
  if not found then raise exception 'Document unavailable' using errcode='42501'; end if;
  referenced := exists(select 1 from public.teacher_applications where cv_document_id=d.id);
  update public.private_documents set removed_at=now() where id=d.id;
  -- A CV inside a submitted application stays available to that application's reviewers.
  return jsonb_build_object('storagePath',case when referenced then null else d.storage_path end,'retainedForApplications',referenced);
end $$;

create function public.teacher_workspace() returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'profile',(select jsonb_build_object('displayName',p.display_name,'headline',p.headline,'subjects',p.subjects,'levels',p.levels,'experienceYears',p.experience_years,
      'preferredAreas',p.preferred_areas,'contactEmail',p.contact_email,'contactPhone',p.contact_phone,'about',p.about,'version',p.version,'updatedAt',p.updated_at)
      from public.teacher_profiles p where p.user_id=auth.uid()),
    'qualifications',(select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'title',q.title,'institution',q.institution_name,'year',q.awarded_year,'evidenceStatus',q.evidence_status) order by q.created_at),'[]'::jsonb)
      from public.teacher_qualifications q where q.user_id=auth.uid() and q.removed_at is null),
    'documents',(select coalesce(jsonb_agg(jsonb_build_object('id',d.id,'name',d.original_name,'contentType',d.content_type,'byteSize',d.byte_size,'scanStatus',d.scan_status,'createdAt',d.created_at) order by d.created_at desc),'[]'::jsonb)
      from public.private_documents d where d.owner_id=auth.uid() and d.removed_at is null))
  where auth.uid() is not null
$$;

create function public.submit_application(p_vacancy uuid,p_cv uuid,p_answers jsonb,p_consent_version text,p_idempotency uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v public.vacancies; vv public.vacancy_versions; prof public.teacher_profiles; d public.private_documents; existing public.teacher_applications; hash text; result uuid; snapshot jsonb;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode='42501'; end if;
  if p_idempotency is null then raise exception 'Idempotency key required' using errcode='23514'; end if;
  hash := encode(extensions.digest(concat_ws('|',p_vacancy,p_cv,p_answers::text,p_consent_version),'sha256'),'hex');
  select * into existing from public.teacher_applications where teacher_id=auth.uid() and idempotency_key=p_idempotency;
  if found then
    if existing.request_hash<>hash then raise exception 'This request key was already used for a different application' using errcode='23505'; end if;
    return jsonb_build_object('id',existing.id,'replayed',true,'status',existing.status);
  end if;
  -- Share-lock the vacancy so closing or cancelling waits for, or blocks, this submission (deadline race).
  select * into v from public.vacancies where id=p_vacancy for share;
  if not found or v.published_version_id is null or v.environment<>scour_private.catalogue_environment() then raise exception 'Vacancy unavailable' using errcode='23514'; end if;
  select * into vv from public.vacancy_versions where id=v.published_version_id;
  if not scour_private.vacancy_open(v,vv) then raise exception 'This vacancy is closed to new applications' using errcode='40001'; end if;
  if p_consent_version is distinct from 'application-sharing-2026-10-13' then raise exception 'Current sharing notice must be accepted' using errcode='23514'; end if;
  select * into prof from public.teacher_profiles where user_id=auth.uid();
  if not found then raise exception 'Complete your teacher profile before applying' using errcode='23514'; end if;
  select * into d from public.private_documents where id=p_cv and owner_id=auth.uid() and removed_at is null;
  if not found then raise exception 'Choose one of your CVs' using errcode='23514'; end if;
  if d.scan_status='rejected' then raise exception 'This file failed the safety check; upload another CV' using errcode='23514'; end if;
  if jsonb_typeof(p_answers)<>'array' or jsonb_array_length(p_answers)<>jsonb_array_length(vv.questions)
     or exists(select 1 from jsonb_array_elements(p_answers) a where jsonb_typeof(a)<>'string' or length(trim(a#>>'{}')) not between 1 and 2000) then
    raise exception 'Answer every question (up to 2000 characters each)' using errcode='23514'; end if;
  if exists(select 1 from public.teacher_applications where vacancy_id=v.id and teacher_id=auth.uid()) then raise exception 'You have already applied to this vacancy' using errcode='23505'; end if;
  snapshot := jsonb_build_object('displayName',prof.display_name,'headline',prof.headline,'subjects',prof.subjects,'levels',prof.levels,'experienceYears',prof.experience_years,
    'preferredAreas',prof.preferred_areas,'contactEmail',prof.contact_email,'contactPhone',prof.contact_phone,'about',prof.about,'profileVersion',prof.version,
    'qualifications',(select coalesce(jsonb_agg(jsonb_build_object('title',q.title,'institution',q.institution_name,'year',q.awarded_year,'evidenceStatus',q.evidence_status) order by q.created_at),'[]'::jsonb)
      from public.teacher_qualifications q where q.user_id=auth.uid() and q.removed_at is null),
    'cv',jsonb_build_object('name',d.original_name,'contentType',d.content_type,'byteSize',d.byte_size,'sha256',d.sha256));
  insert into public.teacher_applications(vacancy_id,vacancy_version_id,teacher_id,profile_snapshot,cv_document_id,answers,consent_text_version,consented_at,idempotency_key,request_hash)
  values(v.id,vv.id,auth.uid(),snapshot,d.id,p_answers,p_consent_version,now(),p_idempotency,hash) returning id into result;
  perform scour_private.application_event(result,'teacher',null,'received',true,'Application received.');
  perform scour_private.enqueue_notification('application_received:'||result,'application_received','institution',v.institution_id,'application',result);
  return jsonb_build_object('id',result,'replayed',false,'status','received','vacancyVersion',vv.version);
end $$;

create function public.withdraw_application(p_app uuid,p_expected integer,p_reason text) returns integer
language plpgsql security definer set search_path='' as $$
declare a public.teacher_applications;
begin
  select * into a from public.teacher_applications where id=p_app for update;
  if not found or a.teacher_id<>auth.uid() then raise exception 'Application unavailable' using errcode='42501'; end if;
  if a.version<>p_expected then raise exception 'Application changed; refresh' using errcode='40001'; end if;
  if a.status in ('hired','rejected','withdrawn','vacancy_cancelled') then raise exception 'This application is already complete' using errcode='40001'; end if;
  if p_reason is not null and length(p_reason)>1000 then raise exception 'Reason too long' using errcode='23514'; end if;
  update public.teacher_applications set status='withdrawn',version=version+1,updated_at=now() where id=a.id;
  perform scour_private.application_event(a.id,'teacher',a.status,'withdrawn',true,coalesce(p_reason,'Withdrawn by the teacher.'));
  return a.version+1;
end $$;

create function public.confirm_hire(p_app uuid,p_statement text,p_note text) returns void
language plpgsql security definer set search_path='' as $$
declare a public.teacher_applications;
begin
  select * into a from public.teacher_applications where id=p_app for update;
  if not found or a.teacher_id<>auth.uid() then raise exception 'Application unavailable' using errcode='42501'; end if;
  if a.status<>'hired' then raise exception 'The school has not reported a hire' using errcode='40001'; end if;
  if p_statement not in ('confirmed_employment','disputed') then raise exception 'Unsupported statement' using errcode='23514'; end if;
  insert into public.hire_statements(application_id,statement,note) values(a.id,p_statement,p_note);
  perform scour_private.application_event(a.id,'teacher','hired','hired',true,case when p_statement='confirmed_employment' then 'Teacher confirmed employment.' else 'Teacher disputes the reported hire.' end);
end $$;

create function scour_private.teacher_application_json(a public.teacher_applications) returns jsonb
language sql stable security definer set search_path='' as $$
  select scour_private.vacancy_public_json(v,vv) - 'questions' || jsonb_build_object(
    'applicationId',a.id,'applicationVersion',a.version,'applicationStatus',a.status,'submittedAt',a.submitted_at,'appliedToVersion',sv.version,
    'vacancyChangedSinceApplying',v.published_version_id is distinct from a.vacancy_version_id,
    'hireConfirmation',(select h.statement from public.hire_statements h where h.application_id=a.id order by h.created_at desc limit 1))
  from public.vacancies v join public.vacancy_versions vv on vv.id=v.published_version_id join public.vacancy_versions sv on sv.id=a.vacancy_version_id
  where v.id=a.vacancy_id
$$;

create function public.teacher_applications_list() returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(scour_private.teacher_application_json(a) order by a.submitted_at desc),'[]'::jsonb)
  from (select * from public.teacher_applications where teacher_id=auth.uid() order by submitted_at desc limit 100) a
$$;

create function public.teacher_application_detail(p_app uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare a public.teacher_applications;
begin
  select * into a from public.teacher_applications where id=p_app;
  if not found or a.teacher_id<>auth.uid() then raise exception 'Application unavailable' using errcode='42501'; end if;
  -- Teachers see their own submitted materials and visible updates; internal notes never leave the school.
  return scour_private.teacher_application_json(a) || jsonb_build_object(
    'snapshot',a.profile_snapshot,'answers',a.answers,'cvDocumentId',a.cv_document_id,
    'questions',(select questions from public.vacancy_versions where id=a.vacancy_version_id),
    'updates',(select coalesce(jsonb_agg(jsonb_build_object('status',e.to_status,'message',e.message,'at',e.created_at) order by e.id),'[]'::jsonb)
      from public.application_events e where e.application_id=a.id and e.visible_to_applicant));
end $$;

-- ---------------------------------------------------------------------------
-- School hiring operations
-- ---------------------------------------------------------------------------
create function public.save_vacancy_draft(p_vacancy uuid,p_institution uuid,p_campus uuid,p jsonb,p_submit boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v public.vacancies; draft public.vacancy_versions; result uuid; deadline timestamptz;
begin
  perform scour_private.validate_vacancy_fields(p);
  deadline := (p->>'deadline')::timestamptz;
  if deadline is null or deadline<=now() or deadline>now()+interval '1 year' then raise exception 'Deadline must be in the future and within a year' using errcode='23514'; end if;
  if p_vacancy is null then
    if not scour_private.has_school_permission(p_institution,p_campus,'hiring') then raise exception 'Hiring permission required' using errcode='42501'; end if;
    if not scour_private.is_public_institution(p_institution) then raise exception 'Institution unavailable' using errcode='23514'; end if;
    insert into public.vacancies(institution_id,campus_id,created_by) values(p_institution,p_campus,auth.uid()) returning * into v;
  else
    select * into v from public.vacancies where id=p_vacancy for update;
    if not found or not scour_private.can_hire(v) then raise exception 'Vacancy unavailable' using errcode='42501'; end if;
    if v.status in ('closed','filled','cancelled') then raise exception 'Closed vacancies cannot change' using errcode='40001'; end if;
  end if;
  select * into draft from public.vacancy_versions where vacancy_id=v.id and review_status in ('draft','submitted','returned') for update;
  if found then
    update public.vacancy_versions set title=trim(p->>'title'),subject=trim(p->>'subject'),level=(p->>'level')::public.education_level,contract=p->>'contract',
      requirements=p->>'requirements',description=p->>'description',questions=coalesce(p->'questions','[]'),deadline=deadline,
      salary_min_minor=(p->>'salaryMinMinor')::bigint,salary_max_minor=(p->>'salaryMaxMinor')::bigint,salary_currency=p->>'salaryCurrency',salary_period=p->>'salaryPeriod',
      no_applicant_fee=coalesce((p->>'noApplicantFee')::boolean,false),author_id=auth.uid(),moderated_by=null,moderation_reason=null,
      review_status=case when p_submit then 'submitted' else 'draft' end,updated_at=now()
    where id=draft.id returning id into result;
  else
    insert into public.vacancy_versions(vacancy_id,version,review_status,title,subject,level,contract,requirements,description,questions,deadline,salary_min_minor,salary_max_minor,salary_currency,salary_period,no_applicant_fee,author_id)
    values(v.id,coalesce((select max(version) from public.vacancy_versions where vacancy_id=v.id),0)+1,case when p_submit then 'submitted' else 'draft' end,
      trim(p->>'title'),trim(p->>'subject'),(p->>'level')::public.education_level,p->>'contract',p->>'requirements',p->>'description',coalesce(p->'questions','[]'),deadline,
      (p->>'salaryMinMinor')::bigint,(p->>'salaryMaxMinor')::bigint,p->>'salaryCurrency',p->>'salaryPeriod',coalesce((p->>'noApplicantFee')::boolean,false),auth.uid())
    returning id into result;
  end if;
  update public.vacancies set version=version+1,updated_at=now() where id=v.id;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id) values(auth.uid(),case when p_submit then 'vacancy_submitted' else 'vacancy_draft_saved' end,'vacancy',v.id);
  return jsonb_build_object('vacancyId',v.id,'versionId',result,'reviewStatus',case when p_submit then 'submitted' else 'draft' end);
end $$;

create function public.moderate_vacancy_version(p_version uuid,p_decision text,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
declare vv public.vacancy_versions; v public.vacancies;
begin
  select * into vv from public.vacancy_versions where id=p_version for update;
  select * into v from public.vacancies where id=vv.vacancy_id for update;
  if vv.id is null or not scour_private.has_staff_role('vacancy_moderator') or vv.author_id=auth.uid()
     or exists(select 1 from public.school_memberships m where m.user_id=auth.uid() and m.institution_id=v.institution_id and m.revoked_at is null) then
    raise exception 'Independent vacancy moderator with MFA required' using errcode='42501'; end if;
  perform scour_private.require_reason(p_reason);
  if p_decision not in ('approve','return','reject') then raise exception 'Unsupported decision' using errcode='23514'; end if;
  if vv.review_status='approved' and p_decision='approve' then return; end if;
  if vv.review_status<>'submitted' then raise exception 'Version is not awaiting moderation' using errcode='40001'; end if;
  if p_decision='approve' then
    if vv.deadline<=now() then raise exception 'Deadline has passed; ask the school to update it' using errcode='23514'; end if;
    if v.status in ('closed','filled','cancelled') then raise exception 'Vacancy is closed' using errcode='40001'; end if;
    update public.vacancy_versions set review_status='superseded' where vacancy_id=v.id and review_status='approved';
    update public.vacancy_versions set review_status='approved',moderated_by=auth.uid(),moderation_reason=p_reason,updated_at=now() where id=vv.id;
    update public.vacancies set status='published',published_version_id=vv.id,version=version+1,updated_at=now() where id=v.id;
  else
    update public.vacancy_versions set review_status=case when p_decision='return' then 'returned' else 'rejected' end,moderated_by=auth.uid(),moderation_reason=p_reason,updated_at=now() where id=vv.id;
  end if;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),'vacancy_'||p_decision,'vacancy',v.id,jsonb_build_object('versionId',vv.id,'reason',p_reason));
end $$;

create function public.close_vacancy(p_vacancy uuid,p_expected integer,p_outcome text,p_reason text) returns integer
language plpgsql security definer set search_path='' as $$
declare v public.vacancies; a record;
begin
  select * into v from public.vacancies where id=p_vacancy for update;
  if not found or not scour_private.can_hire(v) then raise exception 'Vacancy unavailable' using errcode='42501'; end if;
  if v.version<>p_expected then raise exception 'Vacancy changed; refresh' using errcode='40001'; end if;
  perform scour_private.require_reason(p_reason);
  if p_outcome not in ('closed','filled','cancelled') then raise exception 'Unsupported outcome' using errcode='23514'; end if;
  if v.status in ('closed','filled','cancelled') then raise exception 'Vacancy already closed' using errcode='40001'; end if;
  update public.vacancies set status=p_outcome,status_reason=p_reason,version=version+1,updated_at=now() where id=v.id;
  update public.vacancy_versions set review_status='superseded' where vacancy_id=v.id and review_status in ('draft','submitted','returned');
  -- Existing applications are kept. Cancellation tells each active applicant; closing simply stops new submissions.
  if p_outcome='cancelled' then
    for a in select * from public.teacher_applications where vacancy_id=v.id and status not in ('hired','rejected','withdrawn') for update loop
      update public.teacher_applications set status='vacancy_cancelled',version=version+1,updated_at=now() where id=a.id;
      perform scour_private.application_event(a.id,'school',a.status,'vacancy_cancelled',true,'The school cancelled this vacancy: '||p_reason);
      perform scour_private.enqueue_notification('vacancy_cancelled:'||a.id,'vacancy_cancelled','user',a.teacher_id,'application',a.id);
    end loop;
  end if;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),'vacancy_'||p_outcome,'vacancy',v.id,jsonb_build_object('reason',p_reason));
  return v.version+1;
end $$;

create function public.transition_application(p_app uuid,p_expected integer,p_to text,p_message text) returns integer
language plpgsql security definer set search_path='' as $$
declare a public.teacher_applications; v public.vacancies; allowed text[];
begin
  select * into a from public.teacher_applications where id=p_app for update;
  if not found then raise exception 'Application unavailable' using errcode='42501'; end if;
  select * into v from public.vacancies where id=a.vacancy_id;
  if not scour_private.can_hire(v) then raise exception 'Application unavailable' using errcode='42501'; end if;
  if a.version<>p_expected then raise exception 'Application changed; refresh' using errcode='40001'; end if;
  allowed := case a.status
    when 'received' then array['under_review','rejected']
    when 'under_review' then array['shortlisted','rejected']
    when 'shortlisted' then array['interview','offer','rejected']
    when 'interview' then array['offer','rejected']
    when 'offer' then array['hired','rejected']
    else '{}'::text[] end;
  if not (p_to = any(allowed)) then raise exception 'That status change is not allowed from %', a.status using errcode='40001'; end if;
  if p_message is not null and length(p_message)>1000 then raise exception 'Message too long' using errcode='23514'; end if;
  update public.teacher_applications set status=p_to,version=version+1,updated_at=now() where id=a.id;
  perform scour_private.application_event(a.id,'school',a.status,p_to,true,p_message);
  perform scour_private.enqueue_notification('application_status:'||a.id||':'||a.version,'application_status','user',a.teacher_id,'application',a.id);
  return a.version+1;
end $$;

create function public.add_application_note(p_app uuid,p_note text) returns uuid
language plpgsql security definer set search_path='' as $$
declare a public.teacher_applications; v public.vacancies; result uuid;
begin
  select * into a from public.teacher_applications where id=p_app;
  select * into v from public.vacancies where id=a.vacancy_id;
  if a.id is null or not scour_private.can_hire(v) then raise exception 'Application unavailable' using errcode='42501'; end if;
  insert into public.application_notes(application_id,author_id,note) values(a.id,auth.uid(),p_note) returning id into result;
  return result;
end $$;

create function public.school_vacancies(p_institution uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not exists(select 1 from public.school_memberships m where m.user_id=auth.uid() and m.institution_id=p_institution and m.revoked_at is null and 'hiring'=any(m.permissions)) then
    raise exception 'Hiring permission required' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',v.id,'status',v.status,'version',v.version,'campusId',v.campus_id,'statusReason',v.status_reason,
      'published',(select scour_private.vacancy_public_json(v,vv) from public.vacancy_versions vv where vv.id=v.published_version_id),
      'openVersion',(select jsonb_build_object('id',x.id,'version',x.version,'reviewStatus',x.review_status,'moderationReason',x.moderation_reason,'title',x.title,'subject',x.subject,
          'level',x.level,'contract',x.contract,'requirements',x.requirements,'description',x.description,'questions',x.questions,'deadline',x.deadline,
          'salaryMinMinor',x.salary_min_minor::text,'salaryMaxMinor',x.salary_max_minor::text,'salaryCurrency',x.salary_currency,'salaryPeriod',x.salary_period)
        from public.vacancy_versions x where x.vacancy_id=v.id and x.review_status in ('draft','submitted','returned')),
      'applicationCount',(select count(*) from public.teacher_applications a where a.vacancy_id=v.id)) order by v.updated_at desc)
    from public.vacancies v where v.institution_id=p_institution and scour_private.can_hire(v)),'[]'::jsonb);
end $$;

create function public.vacancy_applications(p_vacancy uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare v public.vacancies;
begin
  select * into v from public.vacancies where id=p_vacancy;
  if not found or not scour_private.can_hire(v) then raise exception 'Vacancy unavailable' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'version',a.version,'status',a.status,'submittedAt',a.submitted_at,
      'displayName',a.profile_snapshot->>'displayName','headline',a.profile_snapshot->>'headline','experienceYears',a.profile_snapshot->'experienceYears',
      'subjects',a.profile_snapshot->'subjects') order by a.submitted_at)
    from public.teacher_applications a where a.vacancy_id=v.id),'[]'::jsonb);
end $$;

create function public.school_application_detail(p_app uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare a public.teacher_applications; v public.vacancies; d public.private_documents;
begin
  select * into a from public.teacher_applications where id=p_app;
  select * into v from public.vacancies where id=a.vacancy_id;
  if a.id is null or not scour_private.can_hire(v) then raise exception 'Application unavailable' using errcode='42501'; end if;
  select * into d from public.private_documents where id=a.cv_document_id;
  return jsonb_build_object('id',a.id,'version',a.version,'status',a.status,'submittedAt',a.submitted_at,'vacancyId',v.id,'vacancyStatus',v.status,
    'snapshot',a.profile_snapshot,'answers',a.answers,'questions',(select questions from public.vacancy_versions where id=a.vacancy_version_id),
    'appliedToVersion',(select version from public.vacancy_versions where id=a.vacancy_version_id),
    'cv',jsonb_build_object('id',d.id,'name',d.original_name,'scanStatus',d.scan_status),
    'events',(select coalesce(jsonb_agg(jsonb_build_object('from',e.from_status,'to',e.to_status,'actorKind',e.actor_kind,'visible',e.visible_to_applicant,'message',e.message,'at',e.created_at) order by e.id),'[]'::jsonb)
      from public.application_events e where e.application_id=a.id),
    'notes',(select coalesce(jsonb_agg(jsonb_build_object('note',n.note,'at',n.created_at) order by n.created_at),'[]'::jsonb) from public.application_notes n where n.application_id=a.id),
    'hireConfirmation',(select h.statement from public.hire_statements h where h.application_id=a.id order by h.created_at desc limit 1));
end $$;

-- Audited authorisation for a private file. The server then issues a 60-second signed link (D17).
create function public.authorize_document_access(p_document uuid,p_app uuid) returns text
language plpgsql security definer set search_path='' as $$
declare d public.private_documents; a public.teacher_applications; v public.vacancies; allowed boolean := false;
begin
  select * into d from public.private_documents where id=p_document;
  if not found or auth.uid() is null then raise exception 'Document unavailable' using errcode='42501'; end if;
  if d.owner_id=auth.uid() and p_app is null then
    allowed := d.scan_status<>'rejected' and d.removed_at is null;
  elsif p_app is not null then
    select * into a from public.teacher_applications where id=p_app and cv_document_id=d.id;
    select * into v from public.vacancies where id=a.vacancy_id;
    -- Reviewers get access only after a clean scan, and only while their hiring permission lasts.
    allowed := a.id is not null and scour_private.can_hire(v) and d.scan_status='clean';
  end if;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),case when allowed then 'document_access_granted' else 'document_access_denied' end,'document',p_document,jsonb_build_object('applicationId',p_app));
  -- Denial returns null rather than raising, so the denial audit record is kept.
  return case when allowed then d.storage_path end;
end $$;

-- ---------------------------------------------------------------------------
-- Public job discovery (no private data; drafts and cancelled vacancies never appear)
-- ---------------------------------------------------------------------------
create function public.public_vacancies(p_subject text default null,p_level public.education_level default null,p_area text default null,p_contract text default null,p_institution_slug text default null,p_include_closed boolean default false,p_limit integer default 50) returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(doc order by (doc->>'open')::boolean desc, doc->>'deadline'),'[]'::jsonb) from (
    select scour_private.vacancy_public_json(v,vv) doc
    from public.vacancies v join public.vacancy_versions vv on vv.id=v.published_version_id join public.institutions i on i.id=v.institution_id
    left join public.campuses c on c.id=v.campus_id
    where v.status in ('published','closed','filled') and v.environment=scour_private.catalogue_environment() and scour_private.is_public_institution(v.institution_id)
      and (p_include_closed or scour_private.vacancy_open(v,vv))
      and (p_subject is null or vv.subject ilike '%'||replace(replace(p_subject,'%','\%'),'_','\_')||'%' or vv.title ilike '%'||replace(replace(p_subject,'%','\%'),'_','\_')||'%')
      and (p_level is null or vv.level=p_level) and (p_contract is null or vv.contract=p_contract)
      and (p_area is null or c.area_id=p_area or c.area_id like p_area||'/%')
      and (p_institution_slug is null or i.slug=p_institution_slug)
    order by vv.deadline limit least(greatest(coalesce(p_limit,50),1),100)) x
$$;

create function public.public_vacancy(p_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select scour_private.vacancy_public_json(v,vv) from public.vacancies v join public.vacancy_versions vv on vv.id=v.published_version_id
  where v.id=p_id and v.status in ('published','closed','filled') and v.environment=scour_private.catalogue_environment() and scour_private.is_public_institution(v.institution_id)
$$;

create function public.vacancy_moderation_queue() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not scour_private.has_staff_role('vacancy_moderator') then raise exception 'Vacancy moderator with MFA required' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('versionId',x.id,'vacancyId',v.id,'version',x.version,'institutionName',i.name,'institutionSlug',i.slug,
      'title',x.title,'subject',x.subject,'level',x.level,'contract',x.contract,'requirements',x.requirements,'description',x.description,'questions',x.questions,
      'deadline',x.deadline,'salaryMinMinor',x.salary_min_minor::text,'salaryMaxMinor',x.salary_max_minor::text,'salaryCurrency',x.salary_currency,'salaryPeriod',x.salary_period,
      'noApplicantFee',x.no_applicant_fee,'authorIsYou',x.author_id=auth.uid(),'submittedAt',x.updated_at) order by x.updated_at)
    from public.vacancy_versions x join public.vacancies v on v.id=x.vacancy_id join public.institutions i on i.id=v.institution_id
    where x.review_status='submitted' and v.environment=scour_private.catalogue_environment()),'[]'::jsonb);
end $$;

revoke execute on all functions in schema scour_private from public, anon, authenticated;
grant execute on function scour_private.catalogue_environment(), scour_private.is_public_institution(uuid), scour_private.is_public_offering(uuid), scour_private.is_public_evidence(uuid) to anon, authenticated;
grant execute on function scour_private.is_reviewer(uuid), scour_private.is_member(uuid,uuid), scour_private.has_staff_role(text), scour_private.has_school_permission(uuid,uuid,text) to authenticated;
do $$
declare f text;
begin
  foreach f in array array['save_teacher_profile(jsonb,integer)','add_teacher_qualification(text,text,smallint)','remove_teacher_qualification(uuid)',
    'register_private_document(uuid,text,text,integer,text)','remove_private_document(uuid)','teacher_workspace()',
    'submit_application(uuid,uuid,jsonb,text,uuid)','withdraw_application(uuid,integer,text)','confirm_hire(uuid,text,text)',
    'teacher_applications_list()','teacher_application_detail(uuid)','save_vacancy_draft(uuid,uuid,uuid,jsonb,boolean)','moderate_vacancy_version(uuid,text,text)',
    'close_vacancy(uuid,integer,text,text)','transition_application(uuid,integer,text,text)','add_application_note(uuid,text)','school_vacancies(uuid)',
    'vacancy_applications(uuid)','school_application_detail(uuid)','authorize_document_access(uuid,uuid)','vacancy_moderation_queue()'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
revoke execute on function public.record_document_scan(uuid,boolean,text) from public, anon, authenticated;
do $$ begin
  if exists(select 1 from pg_roles where rolname='service_role') then grant execute on function public.record_document_scan(uuid,boolean,text) to service_role; end if;
end $$;
revoke execute on function public.public_vacancies(text,public.education_level,text,text,text,boolean,integer), public.public_vacancy(uuid) from public;
grant execute on function public.public_vacancies(text,public.education_level,text,text,text,boolean,integer), public.public_vacancy(uuid) to anon, authenticated;
notify pgrst,'reload schema';
