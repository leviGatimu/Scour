-- Scour catalogue foundation.
-- Published school facts with explicit applicability (institution -> campus -> offering -> period -> fee items),
-- evidence/provenance, immutable publication snapshots and an append-only audit trail.
-- Unknown is never stored as zero: a NULL amount means unknown, and fact_status says why.

create schema if not exists scour_private;
revoke all on schema scour_private from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Environment guard (N08): one database serves exactly one catalogue environment.
-- ---------------------------------------------------------------------------
create type public.catalogue_environment as enum ('synthetic', 'production');

create table scour_private.settings (
  singleton boolean primary key default true check (singleton),
  environment public.catalogue_environment not null
);
-- Migrations default to the safe choice for a fresh local database. A production database must be
-- initialised with environment = 'production' before any record is loaded (see Docs/06-Deployment).
insert into scour_private.settings (environment) values ('synthetic');

create function scour_private.catalogue_environment()
returns public.catalogue_environment
language sql stable security definer set search_path = ''
as $$ select environment from scour_private.settings $$;

create function scour_private.enforce_record_environment()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.environment is distinct from scour_private.catalogue_environment() then
    raise exception 'Record environment % does not match this database (%). Synthetic and production facts must never mix.',
      new.environment, scour_private.catalogue_environment()
      using errcode = 'check_violation';
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Reference data
-- ---------------------------------------------------------------------------
create type public.institution_type as enum ('public', 'government_aided', 'private', 'international');
create type public.education_level as enum ('nursery', 'primary', 'secondary', 'tvet', 'university');
create type public.study_mode as enum ('day', 'boarding', 'day_and_boarding');
create type public.fact_status as enum ('supported', 'unknown', 'disputed', 'conflicting', 'not_applicable');
create type public.fee_recurrence as enum ('per_term', 'per_year', 'once');
create type public.fee_category as enum
  ('tuition', 'required_charges', 'registration', 'boarding', 'meals', 'uniform', 'exam', 'transport', 'other');
create type public.record_status as enum ('published', 'withdrawn');
create type public.source_kind as enum ('school_submission', 'official_publication', 'government_dataset', 'synthetic_fixture');
create type public.rights_status as enum ('permitted', 'restricted', 'unknown', 'synthetic');
create type public.contact_kind as enum ('phone', 'email', 'website');

create table public.areas (
  id text primary key check (id ~ '^[a-z0-9-]+(/[a-z0-9-]+)?$'),
  name text not null,
  kind text not null check (kind in ('province', 'district')),
  parent_id text references public.areas (id),
  check ((kind = 'province') = (parent_id is null))
);

create table public.currencies (
  code char(3) primary key check (code ~ '^[A-Z]{3}$'),
  minor_unit_exponent smallint not null check (minor_unit_exponent between 0 and 3),
  name text not null
);

-- ---------------------------------------------------------------------------
-- Sources and evidence
-- ---------------------------------------------------------------------------
create table public.sources (
  id uuid primary key default gen_random_uuid(),
  environment public.catalogue_environment not null,
  kind public.source_kind not null,
  title text not null check (length(title) between 1 and 300),
  publisher text check (length(publisher) <= 300),
  rights_status public.rights_status not null,
  rights_note text check (length(rights_note) <= 2000),
  obtained_on date not null,
  created_at timestamptz not null default now(),
  check ((kind = 'synthetic_fixture') = (environment = 'synthetic' and rights_status = 'synthetic'))
);

create table public.evidence (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.sources (id),
  public_summary text not null check (length(public_summary) between 1 and 1000),
  observed_on date not null,
  reviewed_on date,
  effective_from date,
  effective_to date,
  review_due_on date,
  created_at timestamptz not null default now(),
  check (effective_to is null or effective_from is null or effective_to >= effective_from),
  check (reviewed_on is null or reviewed_on >= observed_on)
);
create index evidence_source_idx on public.evidence (source_id);

-- Restricted evidence locations never leave the private schema.
create table scour_private.evidence_files (
  evidence_id uuid primary key references public.evidence (id) on delete cascade,
  storage_bucket text not null,
  storage_path text not null
);

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------
create table public.institutions (
  id uuid primary key default gen_random_uuid(),
  environment public.catalogue_environment not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 120),
  name text not null check (length(name) between 2 and 200),
  institution_type public.institution_type not null,
  description text check (length(description) <= 4000),
  status public.record_status not null default 'published',
  version integer not null default 1 check (version >= 1),
  identity_evidence_id uuid references public.evidence (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, environment)
);

create table public.campuses (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null,
  environment public.catalogue_environment not null,
  name text not null check (length(name) between 2 and 200),
  area_id text references public.areas (id),
  address_text text check (length(address_text) <= 500),
  latitude numeric(9, 6) check (latitude between -90 and 90),
  longitude numeric(9, 6) check (longitude between -180 and 180),
  location_status public.fact_status not null,
  location_evidence_id uuid references public.evidence (id),
  created_at timestamptz not null default now(),
  foreign key (institution_id, environment) references public.institutions (id, environment),
  unique (id, institution_id),
  check ((latitude is null) = (longitude is null)),
  -- A supported location needs an area and evidence; an unknown one has no area.
  check (location_status <> 'supported' or (area_id is not null and location_evidence_id is not null)),
  check (location_status <> 'unknown' or area_id is null)
);
create index campuses_institution_idx on public.campuses (institution_id);
create index campuses_area_idx on public.campuses (area_id);

create table public.offerings (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null,
  campus_id uuid not null,
  level public.education_level not null,
  programme_name text not null check (length(programme_name) between 2 and 200),
  grade_range text check (length(grade_range) <= 100),
  curriculum text check (length(curriculum) <= 200),
  mode public.study_mode not null,
  teaching_languages text[] not null default '{}' check (teaching_languages <@ array['en', 'rw', 'fr', 'sw']::text[]),
  status public.record_status not null default 'published',
  version integer not null default 1 check (version >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (campus_id, institution_id) references public.campuses (id, institution_id)
);
create index offerings_campus_idx on public.offerings (campus_id);
create index offerings_institution_idx on public.offerings (institution_id);
create index offerings_level_published_idx on public.offerings (level) where status = 'published';

create table public.offering_periods (
  id uuid primary key default gen_random_uuid(),
  offering_id uuid not null references public.offerings (id),
  label text not null check (length(label) between 2 and 100),
  starts_on date not null,
  ends_on date not null check (ends_on > starts_on),
  -- Whether the published fee list is known to contain every compulsory charge.
  fee_schedule_status public.fact_status not null,
  fee_schedule_evidence_id uuid references public.evidence (id),
  check (fee_schedule_status <> 'supported' or fee_schedule_evidence_id is not null),
  unique (offering_id, starts_on)
);

create table public.fee_items (
  id uuid primary key default gen_random_uuid(),
  offering_period_id uuid not null references public.offering_periods (id),
  category public.fee_category not null,
  label text not null check (length(label) between 2 and 120),
  compulsory boolean not null,
  amount_minor bigint check (amount_minor >= 0),
  currency char(3) not null references public.currencies (code),
  recurrence public.fee_recurrence not null,
  fact_status public.fact_status not null,
  evidence_id uuid references public.evidence (id),
  note text check (length(note) <= 500),
  unique (offering_period_id, category, label),
  -- Supported amounts need a value and evidence (zero is a real, evidenced value).
  check (fact_status <> 'supported' or (amount_minor is not null and evidence_id is not null)),
  -- Unknown and not-applicable never carry an amount, so "missing" can never be read as zero.
  check (fact_status not in ('unknown', 'not_applicable') or amount_minor is null)
);
create index fee_items_period_idx on public.fee_items (offering_period_id);

create table public.entry_requirements (
  id uuid primary key default gen_random_uuid(),
  offering_id uuid not null references public.offerings (id),
  qualification_system text not null check (length(qualification_system) between 2 and 100),
  applies_to text not null check (length(applies_to) between 1 and 200),
  rule_text text not null check (length(rule_text) between 2 and 2000),
  fact_status public.fact_status not null,
  evidence_id uuid references public.evidence (id),
  check (fact_status <> 'supported' or evidence_id is not null)
);
create index entry_requirements_offering_idx on public.entry_requirements (offering_id);

create table public.support_facts (
  id uuid primary key default gen_random_uuid(),
  offering_id uuid not null references public.offerings (id),
  topic text not null check (topic in ('learning_support', 'accessibility', 'meals', 'transport', 'safeguarding', 'other')),
  detail text not null check (length(detail) between 2 and 1000),
  fact_status public.fact_status not null,
  evidence_id uuid references public.evidence (id),
  check (fact_status <> 'supported' or evidence_id is not null)
);
create index support_facts_offering_idx on public.support_facts (offering_id);

create table public.contact_routes (
  id uuid primary key default gen_random_uuid(),
  campus_id uuid not null references public.campuses (id),
  kind public.contact_kind not null,
  label text not null check (length(label) between 2 and 120),
  value text not null check (length(value) between 3 and 300),
  reviewed_on date,
  -- Only reviewed routes are public (FR09).
  is_reviewed boolean generated always as (reviewed_on is not null) stored
);
create index contact_routes_campus_idx on public.contact_routes (campus_id);

-- ---------------------------------------------------------------------------
-- Publication history and audit (immutable)
-- ---------------------------------------------------------------------------
create table public.publications (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions (id),
  institution_version integer not null,
  snapshot jsonb not null,
  reason text not null check (length(reason) between 2 and 2000),
  published_by uuid,
  published_at timestamptz not null default now(),
  unique (institution_id, institution_version)
);

create table scour_private.audit_events (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor_id uuid,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  old_version integer,
  new_version integer,
  detail jsonb not null default '{}'
);
create index audit_events_entity_idx on scour_private.audit_events (entity_type, entity_id);

create function scour_private.reject_mutation()
returns trigger language plpgsql set search_path = ''
as $$
begin
  raise exception '% is append-only', tg_table_name using errcode = 'insufficient_privilege';
end $$;

create trigger publications_immutable before update or delete on public.publications
  for each row execute function scour_private.reject_mutation();
create trigger audit_events_immutable before update or delete on scour_private.audit_events
  for each row execute function scour_private.reject_mutation();

create trigger institutions_environment before insert or update of environment on public.institutions
  for each row execute function scour_private.enforce_record_environment();
create trigger campuses_environment before insert or update of environment on public.campuses
  for each row execute function scour_private.enforce_record_environment();
create trigger sources_environment before insert or update of environment on public.sources
  for each row execute function scour_private.enforce_record_environment();

-- ---------------------------------------------------------------------------
-- Row-level security: the public may read published rows of this database's environment only.
-- Writes happen only through reviewed server functions (later migrations) or the database owner.
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['areas', 'currencies', 'sources', 'evidence', 'institutions', 'campuses', 'offerings',
    'offering_periods', 'fee_items', 'entry_requirements', 'support_facts', 'contact_routes', 'publications']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
  end loop;
end $$;
-- The owner (postgres) bypasses forced RLS only through explicit policies; give it full access for migrations/seeds.
alter table public.areas no force row level security;
alter table public.currencies no force row level security;

create function scour_private.is_public_institution(p_institution_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.institutions i
    where i.id = p_institution_id and i.status = 'published'
      and i.environment = scour_private.catalogue_environment())
$$;

create function scour_private.is_public_offering(p_offering_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.offerings o
    join public.institutions i on i.id = o.institution_id
    where o.id = p_offering_id and o.status = 'published' and i.status = 'published'
      and i.environment = scour_private.catalogue_environment())
$$;

grant usage on schema scour_private to anon, authenticated;
revoke all on all tables in schema scour_private from anon, authenticated;
revoke execute on all functions in schema scour_private from public, anon, authenticated;
grant execute on function scour_private.catalogue_environment() to anon, authenticated;
grant execute on function scour_private.is_public_institution(uuid) to anon, authenticated;
grant execute on function scour_private.is_public_offering(uuid) to anon, authenticated;

create policy areas_read on public.areas for select using (true);
create policy currencies_read on public.currencies for select using (true);
create policy sources_read on public.sources for select
  using (environment = scour_private.catalogue_environment());
create policy evidence_read on public.evidence for select
  using (exists (select 1 from public.sources s where s.id = source_id
                 and s.environment = scour_private.catalogue_environment()));
create policy institutions_read on public.institutions for select
  using (status = 'published' and environment = scour_private.catalogue_environment());
create policy campuses_read on public.campuses for select
  using (scour_private.is_public_institution(institution_id));
create policy offerings_read on public.offerings for select
  using (status = 'published' and scour_private.is_public_institution(institution_id));
create policy offering_periods_read on public.offering_periods for select
  using (scour_private.is_public_offering(offering_id));
create policy fee_items_read on public.fee_items for select
  using (exists (select 1 from public.offering_periods p where p.id = offering_period_id
                 and scour_private.is_public_offering(p.offering_id)));
create policy entry_requirements_read on public.entry_requirements for select
  using (scour_private.is_public_offering(offering_id));
create policy support_facts_read on public.support_facts for select
  using (scour_private.is_public_offering(offering_id));
create policy contact_routes_read on public.contact_routes for select
  using (is_reviewed and exists (select 1 from public.campuses c where c.id = campus_id
                                 and scour_private.is_public_institution(c.institution_id)));
create policy publications_read on public.publications for select
  using (scour_private.is_public_institution(institution_id));

-- The owner role used by migrations and seeds needs explicit policies because RLS is forced.
do $$
declare t text;
begin
  foreach t in array array['sources', 'evidence', 'institutions', 'campuses', 'offerings', 'offering_periods',
    'fee_items', 'entry_requirements', 'support_facts', 'contact_routes', 'publications']
  loop
    execute format('create policy %I on public.%I for all to postgres using (true) with check (true)', t || '_owner', t);
  end loop;
end $$;
