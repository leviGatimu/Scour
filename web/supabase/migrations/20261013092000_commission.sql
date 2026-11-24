-- Commission administration (FR22, FR23). Billing is a third history, separate from attribution and enrolment.
-- Calculation happens once, inside the approval transaction, from the agreement version saved on the referral (D13).
-- Paid requires a receipt verified by a second finance user (D14). Nothing here collects tuition from families.

-- Real invoicing in a production catalogue stays off until the founder enables it after agreements are signed.
alter table scour_private.settings add column commission_billing_enabled boolean not null default false;

create table public.commission_entitlements (
  id uuid primary key default gen_random_uuid(),
  environment public.catalogue_environment not null default scour_private.catalogue_environment(),
  referral_id uuid not null references public.referrals(id),
  institution_id uuid not null references public.institutions(id),
  enrolment_report_id uuid not null references public.enrolment_reports(id),
  agreement_version_id uuid not null references public.partner_agreement_versions(id),
  basis text not null check (basis in ('fixed','percentage')),
  fixed_fee_minor bigint check (fixed_fee_minor > 0),
  percentage_bp integer check (percentage_bp between 1 and 10000),
  eligible_tuition_minor bigint check (eligible_tuition_minor > 0),
  cap_minor bigint check (cap_minor > 0),
  currency char(3) not null references public.currencies(code),
  rounding text not null check (rounding in ('half_up','down')),
  calculated_minor bigint not null check (calculated_minor >= 0),
  status text not null default 'approved' check (status in ('approved','void')),
  approved_by uuid not null references auth.users(id),
  approval_reason text not null check (length(trim(approval_reason)) between 10 and 2000),
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now(),
  voided_by uuid references auth.users(id),
  void_reason text,
  check ((basis = 'fixed') = (fixed_fee_minor is not null)),
  check ((basis = 'percentage') = (percentage_bp is not null and eligible_tuition_minor is not null)),
  check ((status = 'void') = (voided_by is not null and void_reason is not null))
);
create trigger entitlements_environment before insert or update of environment on public.commission_entitlements
  for each row execute function scour_private.enforce_record_environment();
-- At most one payable commission per eligible enrolment and per referral, even under concurrent approval.
create unique index entitlements_one_per_referral on public.commission_entitlements(referral_id) where status <> 'void';
create unique index entitlements_one_per_enrolment on public.commission_entitlements(enrolment_report_id) where status <> 'void';

-- The calculation snapshot never changes; corrections are separate adjustments with history.
create function scour_private.freeze_entitlement() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_op = 'DELETE' then raise exception 'Entitlements are never deleted' using errcode='42501'; end if;
  if row(new.referral_id,new.enrolment_report_id,new.agreement_version_id,new.basis,new.fixed_fee_minor,new.percentage_bp,new.eligible_tuition_minor,new.cap_minor,new.currency,new.rounding,new.calculated_minor,new.approved_by,new.approval_reason)
     is distinct from row(old.referral_id,old.enrolment_report_id,old.agreement_version_id,old.basis,old.fixed_fee_minor,old.percentage_bp,old.eligible_tuition_minor,old.cap_minor,old.currency,old.rounding,old.calculated_minor,old.approved_by,old.approval_reason)
     or old.status = 'void' then
    raise exception 'Entitlement calculation is immutable' using errcode='42501';
  end if;
  return new;
end $$;
create trigger entitlements_frozen before update or delete on public.commission_entitlements
  for each row execute function scour_private.freeze_entitlement();

create table public.commission_adjustments (
  id uuid primary key default gen_random_uuid(),
  entitlement_id uuid not null references public.commission_entitlements(id),
  amount_minor bigint not null check (amount_minor <> 0),
  reason text not null check (length(trim(reason)) between 10 and 2000),
  actor_id uuid not null references auth.users(id),
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now()
);

create table public.commission_invoices (
  id uuid primary key default gen_random_uuid(),
  environment public.catalogue_environment not null default scour_private.catalogue_environment(),
  institution_id uuid not null references public.institutions(id),
  number text not null unique,
  currency char(3) not null references public.currencies(code),
  total_minor bigint not null check (total_minor > 0),
  issued_on date not null,
  due_on date not null,
  status text not null default 'issued' check (status in ('issued','void')),
  issued_by uuid not null references auth.users(id),
  idempotency_key uuid not null unique,
  request_hash text not null,
  created_at timestamptz not null default now(),
  check (due_on >= issued_on)
);
create trigger invoices_environment before insert or update of environment on public.commission_invoices
  for each row execute function scour_private.enforce_record_environment();
create sequence scour_private.invoice_number_seq;

create table public.commission_invoice_items (
  invoice_id uuid not null references public.commission_invoices(id),
  -- An entitlement can be invoiced once; corrections use credit notes, never re-invoicing.
  entitlement_id uuid not null unique references public.commission_entitlements(id),
  amount_minor bigint not null check (amount_minor > 0),
  primary key (invoice_id, entitlement_id)
);

create table public.payment_receipts (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id),
  reference text not null check (length(trim(reference)) between 3 and 120),
  amount_minor bigint not null check (amount_minor > 0),
  currency char(3) not null references public.currencies(code),
  received_on date not null,
  evidence_summary text not null check (length(trim(evidence_summary)) between 10 and 1000),
  status text not null default 'recorded' check (status in ('recorded','verified','rejected')),
  recorded_by uuid not null references auth.users(id),
  verified_by uuid references auth.users(id),
  verified_at timestamptz,
  verification_reason text,
  created_at timestamptz not null default now(),
  -- A replayed bank/provider reference can never create a second receipt.
  unique (institution_id, reference),
  check (status = 'recorded' or (verified_by is not null and verified_by <> recorded_by))
);

create table public.receipt_allocations (
  id uuid primary key default gen_random_uuid(),
  receipt_id uuid not null references public.payment_receipts(id),
  invoice_id uuid not null references public.commission_invoices(id),
  amount_minor bigint not null check (amount_minor > 0),
  actor_id uuid not null references auth.users(id),
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now()
);

create table public.invoice_credits (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.commission_invoices(id),
  kind text not null check (kind in ('credit_note','refund')),
  amount_minor bigint not null check (amount_minor > 0),
  reason text not null check (length(trim(reason)) between 10 and 2000),
  actor_id uuid not null references auth.users(id),
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now()
);

create table public.invoice_disputes (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.commission_invoices(id),
  raised_by uuid not null references auth.users(id),
  reason text not null check (length(trim(reason)) between 10 and 2000),
  status text not null default 'open' check (status in ('open','resolved')),
  resolution text,
  resolved_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  check ((status = 'resolved') = (resolved_by is not null and resolution is not null))
);
create unique index invoice_one_open_dispute on public.invoice_disputes(invoice_id) where status = 'open';

do $$
declare t text;
begin
  foreach t in array array['commission_adjustments','receipt_allocations','invoice_credits','commission_invoice_items'] loop
    execute format('create trigger %I before update or delete on public.%I for each row execute function scour_private.reject_mutation()', t || '_immutable', t);
  end loop;
  foreach t in array array['commission_entitlements','commission_adjustments','commission_invoices','commission_invoice_items','payment_receipts','receipt_allocations','invoice_credits','invoice_disputes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Calculation and balances
-- ---------------------------------------------------------------------------
-- Exact: integer minor units, basis points and a named rounding rule. Missing basis values never default to zero.
create function scour_private.calculate_commission(p_basis text,p_fixed bigint,p_bp integer,p_tuition bigint,p_cap bigint,p_rounding text) returns bigint
language plpgsql immutable set search_path='' as $$
declare raw numeric; amount bigint;
begin
  if p_basis='fixed' then
    if p_fixed is null then raise exception 'Fixed fee not configured' using errcode='23514'; end if;
    amount := p_fixed;
  elsif p_basis='percentage' then
    if p_bp is null then raise exception 'Percentage not configured' using errcode='23514'; end if;
    if p_tuition is null then raise exception 'Eligible collected tuition is required for a percentage commission' using errcode='23514'; end if;
    raw := (p_tuition::numeric * p_bp) / 10000;
    amount := case p_rounding when 'half_up' then floor(raw + 0.5) when 'down' then floor(raw) else null end;
    if amount is null then raise exception 'Rounding rule not configured' using errcode='23514'; end if;
  else
    raise exception 'Commission basis not configured' using errcode='23514';
  end if;
  return case when p_cap is not null then least(amount, p_cap) else amount end;
end $$;

create function scour_private.entitlement_net(p_id uuid) returns bigint
language sql stable security definer set search_path='' as $$
  select e.calculated_minor + coalesce((select sum(a.amount_minor) from public.commission_adjustments a where a.entitlement_id=e.id),0)
  from public.commission_entitlements e where e.id=p_id
$$;

create function scour_private.invoice_figures(p_invoice uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  with i as (select * from public.commission_invoices where id=p_invoice),
  f as (select
    (select coalesce(sum(amount_minor),0) from public.receipt_allocations where invoice_id=p_invoice) allocated,
    (select coalesce(sum(amount_minor),0) from public.invoice_credits where invoice_id=p_invoice and kind='refund') refunded,
    (select coalesce(sum(amount_minor),0) from public.invoice_credits where invoice_id=p_invoice and kind='credit_note') credited,
    exists(select 1 from public.invoice_disputes where invoice_id=p_invoice and status='open') disputed)
  select jsonb_build_object('totalMinor',i.total_minor::text,'paidMinor',(f.allocated-f.refunded)::text,'creditedMinor',f.credited::text,
    'balanceMinor',(i.total_minor-f.credited-(f.allocated-f.refunded))::text,
    'status',case
      when i.status='void' then 'void'
      when f.disputed then 'disputed'
      when i.total_minor-f.credited-(f.allocated-f.refunded)=0 and f.allocated-f.refunded=0 then 'credited'
      when i.total_minor-f.credited-(f.allocated-f.refunded)=0 then 'paid'
      when i.due_on<scour_private.kigali_today() then 'overdue'
      when f.allocated-f.refunded>0 then 'partially_paid'
      when i.due_on<=scour_private.kigali_today()+7 then 'due'
      else 'issued' end)
  from i, f
$$;

create function scour_private.invoice_balance(p_invoice uuid) returns bigint
language sql stable security definer set search_path='' as $$ select (scour_private.invoice_figures(p_invoice)->>'balanceMinor')::bigint $$;

-- Finance and commission reviewers who also work for the school cannot act on that school's money.
create function scour_private.independent_staff(p_role text,p_institution uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select scour_private.has_staff_role(p_role)
    and not exists(select 1 from public.school_memberships m where m.user_id=auth.uid() and m.institution_id=p_institution and m.revoked_at is null)
$$;

create function scour_private.billing_allowed() returns boolean
language sql stable security definer set search_path='' as $$
  select environment='synthetic' or commission_billing_enabled from scour_private.settings
$$;

-- ---------------------------------------------------------------------------
-- Entitlements
-- ---------------------------------------------------------------------------
create function public.approve_commission(p_referral uuid,p_eligible_tuition_minor bigint,p_reason text,p_idempotency uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare r public.referrals; v public.partner_agreement_versions; rep public.enrolment_reports; existing public.commission_entitlements; result uuid; amount bigint;
begin
  if p_idempotency is null then raise exception 'Idempotency key required' using errcode='23514'; end if;
  select * into existing from public.commission_entitlements where idempotency_key=p_idempotency;
  if found then
    if existing.referral_id<>p_referral then raise exception 'This request key was already used for a different referral' using errcode='23505'; end if;
    return existing.id;
  end if;
  -- Serialise approvals for one referral; the unique index is the final guard.
  select * into r from public.referrals where id=p_referral for update;
  if not found or not scour_private.independent_staff('referral_reviewer',r.institution_id) then raise exception 'Independent commission reviewer with MFA required' using errcode='42501'; end if;
  perform scour_private.require_reason(p_reason);
  if not r.commissionable or r.agreement_version_id is null then raise exception 'This introduction has no commission terms' using errcode='23514'; end if;
  if r.enrolment_status<>'confirmed_eligible' or r.attribution_status<>'accepted' then raise exception 'Enrolment and attribution must both be reviewed and accepted' using errcode='23514'; end if;
  if exists(select 1 from public.commission_entitlements where referral_id=r.id and status<>'void') then raise exception 'A commission already exists for this enrolment' using errcode='23505'; end if;
  select * into rep from public.enrolment_reports where referral_id=r.id and outcome='enrolled' order by created_at desc limit 1;
  -- Terms come from the version saved on the referral, even if a newer version has since replaced it.
  select * into v from public.partner_agreement_versions where id=r.agreement_version_id;
  if v.status='draft' then raise exception 'Agreement terms were never reviewed' using errcode='23514'; end if;
  if v.fee_basis='fixed' and p_eligible_tuition_minor is not null then raise exception 'A fixed fee takes no tuition basis' using errcode='23514'; end if;
  amount := scour_private.calculate_commission(v.fee_basis,v.fixed_fee_minor,v.percentage_bp,p_eligible_tuition_minor,v.cap_minor,v.rounding);
  insert into public.commission_entitlements(referral_id,institution_id,enrolment_report_id,agreement_version_id,basis,fixed_fee_minor,percentage_bp,eligible_tuition_minor,cap_minor,currency,rounding,calculated_minor,approved_by,approval_reason,idempotency_key)
  values(r.id,r.institution_id,rep.id,v.id,v.fee_basis,v.fixed_fee_minor,v.percentage_bp,case when v.fee_basis='percentage' then p_eligible_tuition_minor end,v.cap_minor,v.currency,v.rounding,amount,auth.uid(),p_reason,p_idempotency)
  returning id into result;
  perform scour_private.referral_event(r.id,'staff','commission_approved',jsonb_build_object('entitlementId',result));
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),'commission_approved','entitlement',result,jsonb_build_object('referralId',r.id,'amountMinor',amount::text,'reason',p_reason));
  return result;
end $$;

create function public.adjust_commission(p_entitlement uuid,p_amount_minor bigint,p_reason text,p_idempotency uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare e public.commission_entitlements; result uuid;
begin
  select id into result from public.commission_adjustments where idempotency_key=p_idempotency;
  if found then return result; end if;
  select * into e from public.commission_entitlements where id=p_entitlement for update;
  if not found or not scour_private.independent_staff('referral_reviewer',e.institution_id) then raise exception 'Independent commission reviewer with MFA required' using errcode='42501'; end if;
  perform scour_private.require_reason(p_reason);
  if e.status='void' then raise exception 'Entitlement is void' using errcode='40001'; end if;
  if exists(select 1 from public.commission_invoice_items where entitlement_id=e.id) then raise exception 'Already invoiced: use a credit note instead' using errcode='40001'; end if;
  if p_amount_minor is null or p_amount_minor=0 or scour_private.entitlement_net(e.id)+p_amount_minor<0 then raise exception 'Adjustment would make the commission negative' using errcode='23514'; end if;
  insert into public.commission_adjustments(entitlement_id,amount_minor,reason,actor_id,idempotency_key) values(e.id,p_amount_minor,p_reason,auth.uid(),p_idempotency) returning id into result;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),'commission_adjusted','entitlement',e.id,jsonb_build_object('amountMinor',p_amount_minor::text,'reason',p_reason));
  return result;
end $$;

create function public.void_commission(p_entitlement uuid,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
declare e public.commission_entitlements;
begin
  select * into e from public.commission_entitlements where id=p_entitlement for update;
  if not found or not scour_private.independent_staff('referral_reviewer',e.institution_id) then raise exception 'Independent commission reviewer with MFA required' using errcode='42501'; end if;
  perform scour_private.require_reason(p_reason);
  if e.status='void' then return; end if;
  if exists(select 1 from public.commission_invoice_items where entitlement_id=e.id) then raise exception 'Already invoiced: use a credit note instead' using errcode='40001'; end if;
  update public.commission_entitlements set status='void',voided_by=auth.uid(),void_reason=p_reason where id=e.id;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),'commission_voided','entitlement',e.id,jsonb_build_object('reason',p_reason));
end $$;

-- ---------------------------------------------------------------------------
-- Invoices, receipts, allocations, credits, disputes (finance with MFA)
-- ---------------------------------------------------------------------------
create function public.issue_commission_invoice(p_institution uuid,p_entitlements uuid[],p_due_on date,p_idempotency uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare existing public.commission_invoices; hash text; inv uuid; e record; total bigint := 0; cur char(3); n integer;
begin
  if p_idempotency is null then raise exception 'Idempotency key required' using errcode='23514'; end if;
  hash := encode(extensions.digest(concat_ws('|',p_institution,(select string_agg(x::text,',' order by x) from unnest(p_entitlements) x),p_due_on),'sha256'),'hex');
  select * into existing from public.commission_invoices where idempotency_key=p_idempotency;
  if found then
    if existing.request_hash<>hash then raise exception 'This request key was already used for a different invoice' using errcode='23505'; end if;
    return existing.id;
  end if;
  if not scour_private.independent_staff('finance',p_institution) then raise exception 'Independent finance user with MFA required' using errcode='42501'; end if;
  if not scour_private.billing_allowed() then raise exception 'Commission billing is not enabled for this environment' using errcode='42501'; end if;
  n := coalesce(cardinality(p_entitlements),0);
  if n not between 1 and 100 or (select count(distinct x) from unnest(p_entitlements) x)<>n then raise exception 'One to one hundred distinct approved commissions required' using errcode='23514'; end if;
  if p_due_on is null or p_due_on<scour_private.kigali_today() then raise exception 'Due date must not be in the past' using errcode='23514'; end if;
  for e in select * from public.commission_entitlements where id=any(p_entitlements) order by id for update loop
    if e.institution_id<>p_institution or e.status<>'approved' then raise exception 'Only approved commissions of this school can be invoiced' using errcode='23514'; end if;
    if exists(select 1 from public.commission_invoice_items where entitlement_id=e.id) then raise exception 'A commission is already invoiced' using errcode='23505'; end if;
    if cur is not null and cur<>e.currency then raise exception 'One currency per invoice' using errcode='23514'; end if;
    cur := e.currency;
    total := total + scour_private.entitlement_net(e.id);
  end loop;
  if (select count(*) from public.commission_entitlements where id=any(p_entitlements))<>n then raise exception 'Commission unavailable' using errcode='23514'; end if;
  if total<=0 then raise exception 'Nothing payable to invoice' using errcode='23514'; end if;
  insert into public.commission_invoices(institution_id,number,currency,total_minor,issued_on,due_on,issued_by,idempotency_key,request_hash)
  values(p_institution,(case when scour_private.catalogue_environment()='synthetic' then 'SYN-INV-' else 'INV-' end)||lpad(nextval('scour_private.invoice_number_seq')::text,6,'0'),
    cur,total,scour_private.kigali_today(),p_due_on,auth.uid(),p_idempotency,hash) returning id into inv;
  insert into public.commission_invoice_items(invoice_id,entitlement_id,amount_minor)
    select inv,id,scour_private.entitlement_net(id) from public.commission_entitlements where id=any(p_entitlements) and scour_private.entitlement_net(id)>0;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),'invoice_issued','invoice',inv,jsonb_build_object('totalMinor',total::text));
  perform scour_private.enqueue_notification('invoice_issued:'||inv,'invoice_issued','institution',p_institution,'invoice',inv);
  return inv;
end $$;

create function public.record_payment_receipt(p_institution uuid,p_reference text,p_amount_minor bigint,p_currency text,p_received_on date,p_evidence text) returns uuid
language plpgsql security definer set search_path='' as $$
declare existing public.payment_receipts; result uuid;
begin
  if not scour_private.independent_staff('finance',p_institution) then raise exception 'Independent finance user with MFA required' using errcode='42501'; end if;
  select * into existing from public.payment_receipts where institution_id=p_institution and reference=trim(p_reference);
  if found then
    if existing.amount_minor<>p_amount_minor or existing.currency<>p_currency or existing.received_on<>p_received_on then raise exception 'This payment reference is already recorded with different details' using errcode='23505'; end if;
    return existing.id;
  end if;
  if p_received_on is null or p_received_on>scour_private.kigali_today() then raise exception 'Receipt date must not be in the future' using errcode='23514'; end if;
  insert into public.payment_receipts(institution_id,reference,amount_minor,currency,received_on,evidence_summary,recorded_by)
  values(p_institution,trim(p_reference),p_amount_minor,p_currency,p_received_on,p_evidence,auth.uid()) returning id into result;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id) values(auth.uid(),'receipt_recorded','receipt',result);
  return result;
end $$;

create function public.verify_payment_receipt(p_receipt uuid,p_accept boolean,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
declare r public.payment_receipts;
begin
  select * into r from public.payment_receipts where id=p_receipt for update;
  if not found or not scour_private.independent_staff('finance',r.institution_id) then raise exception 'Independent finance user with MFA required' using errcode='42501'; end if;
  if r.recorded_by=auth.uid() then raise exception 'A second finance user must verify the receipt' using errcode='42501'; end if;
  perform scour_private.require_reason(p_reason);
  if r.status=(case when p_accept then 'verified' else 'rejected' end) then return; end if;
  if r.status<>'recorded' then raise exception 'Receipt already decided' using errcode='40001'; end if;
  update public.payment_receipts set status=case when p_accept then 'verified' else 'rejected' end,verified_by=auth.uid(),verified_at=now(),verification_reason=p_reason where id=r.id;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),case when p_accept then 'receipt_verified' else 'receipt_rejected' end,'receipt',r.id,jsonb_build_object('reason',p_reason));
end $$;

create function public.allocate_receipt(p_receipt uuid,p_invoice uuid,p_amount_minor bigint,p_idempotency uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare r public.payment_receipts; i public.commission_invoices; existing public.receipt_allocations; result uuid; unallocated bigint;
begin
  select * into existing from public.receipt_allocations where idempotency_key=p_idempotency;
  if found then
    if existing.receipt_id<>p_receipt or existing.invoice_id<>p_invoice or existing.amount_minor<>p_amount_minor then raise exception 'This request key was already used for a different allocation' using errcode='23505'; end if;
    return existing.id;
  end if;
  select * into r from public.payment_receipts where id=p_receipt for update;
  select * into i from public.commission_invoices where id=p_invoice for update;
  if r.id is null or i.id is null or not scour_private.independent_staff('finance',i.institution_id) then raise exception 'Independent finance user with MFA required' using errcode='42501'; end if;
  if r.status<>'verified' then raise exception 'Only a verified receipt can pay an invoice' using errcode='23514'; end if;
  if r.institution_id<>i.institution_id or r.currency<>i.currency or i.status<>'issued' then raise exception 'Receipt and invoice do not match' using errcode='23514'; end if;
  unallocated := r.amount_minor - coalesce((select sum(amount_minor) from public.receipt_allocations where receipt_id=r.id),0);
  if p_amount_minor is null or p_amount_minor<=0 or p_amount_minor>unallocated or p_amount_minor>scour_private.invoice_balance(i.id) then
    raise exception 'Allocation exceeds the receipt or the invoice balance' using errcode='23514'; end if;
  insert into public.receipt_allocations(receipt_id,invoice_id,amount_minor,actor_id,idempotency_key) values(r.id,i.id,p_amount_minor,auth.uid(),p_idempotency) returning id into result;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),'receipt_allocated','invoice',i.id,jsonb_build_object('receiptId',r.id,'amountMinor',p_amount_minor::text));
  return result;
end $$;

create function public.credit_invoice(p_invoice uuid,p_kind text,p_amount_minor bigint,p_reason text,p_idempotency uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare i public.commission_invoices; existing public.invoice_credits; result uuid; f jsonb;
begin
  select * into existing from public.invoice_credits where idempotency_key=p_idempotency;
  if found then
    if existing.invoice_id<>p_invoice or existing.kind<>p_kind or existing.amount_minor<>p_amount_minor then raise exception 'This request key was already used for a different credit' using errcode='23505'; end if;
    return existing.id;
  end if;
  select * into i from public.commission_invoices where id=p_invoice for update;
  if not found or not scour_private.independent_staff('finance',i.institution_id) then raise exception 'Independent finance user with MFA required' using errcode='42501'; end if;
  perform scour_private.require_reason(p_reason);
  if p_kind not in ('credit_note','refund') then raise exception 'Unsupported credit' using errcode='23514'; end if;
  f := scour_private.invoice_figures(i.id);
  -- A credit note reduces what is owed; a refund returns money already paid. Neither deletes earlier records.
  if p_amount_minor is null or p_amount_minor<=0
     or (p_kind='credit_note' and p_amount_minor>(f->>'balanceMinor')::bigint)
     or (p_kind='refund' and p_amount_minor>(f->>'paidMinor')::bigint) then
    raise exception 'Credit exceeds what is owed or paid' using errcode='23514'; end if;
  insert into public.invoice_credits(invoice_id,kind,amount_minor,reason,actor_id,idempotency_key) values(i.id,p_kind,p_amount_minor,p_reason,auth.uid(),p_idempotency) returning id into result;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),'invoice_'||p_kind,'invoice',i.id,jsonb_build_object('amountMinor',p_amount_minor::text,'reason',p_reason));
  return result;
end $$;

create function public.dispute_invoice(p_invoice uuid,p_reason text) returns uuid
language plpgsql security definer set search_path='' as $$
declare i public.commission_invoices; result uuid;
begin
  select * into i from public.commission_invoices where id=p_invoice for update;
  if not found or not scour_private.has_school_permission(i.institution_id,null,'billing') then raise exception 'Invoice unavailable' using errcode='42501'; end if;
  perform scour_private.require_reason(p_reason);
  select id into result from public.invoice_disputes where invoice_id=i.id and status='open';
  if found then return result; end if;
  insert into public.invoice_disputes(invoice_id,raised_by,reason) values(i.id,auth.uid(),p_reason) returning id into result;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id) values(auth.uid(),'invoice_disputed','invoice',i.id);
  return result;
end $$;

create function public.resolve_invoice_dispute(p_dispute uuid,p_resolution text) returns void
language plpgsql security definer set search_path='' as $$
declare d public.invoice_disputes; i public.commission_invoices;
begin
  select * into d from public.invoice_disputes where id=p_dispute for update;
  select * into i from public.commission_invoices where id=d.invoice_id;
  if d.id is null or not scour_private.independent_staff('finance',i.institution_id) then raise exception 'Independent finance user with MFA required' using errcode='42501'; end if;
  perform scour_private.require_reason(p_resolution);
  if d.status='resolved' then return; end if;
  update public.invoice_disputes set status='resolved',resolution=p_resolution,resolved_by=auth.uid(),resolved_at=now() where id=d.id;
  insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),'invoice_dispute_resolved','invoice',i.id,jsonb_build_object('resolution',p_resolution));
end $$;

-- ---------------------------------------------------------------------------
-- Reads
-- ---------------------------------------------------------------------------
create function scour_private.invoice_json(i public.commission_invoices,p_school boolean) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('id',i.id,'number',i.number,'institutionId',i.institution_id,'institutionName',(select name from public.institutions where id=i.institution_id),
    'currency',i.currency,'issuedOn',i.issued_on,'dueOn',i.due_on,'synthetic',i.environment='synthetic')
    || scour_private.invoice_figures(i.id)
    || jsonb_build_object(
      'items',(select coalesce(jsonb_agg(jsonb_build_object('entitlementId',it.entitlement_id,'amountMinor',it.amount_minor::text,'referralId',e.referral_id,
          -- The school recognises its own learner; finance staff see references, not personal details.
          'learner',case when p_school then l.given_name end,'programme',o.programme_name,'intake',p.label,'basis',e.basis) order by it.entitlement_id),'[]'::jsonb)
        from public.commission_invoice_items it join public.commission_entitlements e on e.id=it.entitlement_id join public.referrals r on r.id=e.referral_id
        join public.family_learners l on l.id=r.learner_id join public.offerings o on o.id=r.offering_id join public.offering_periods p on p.id=r.period_id where it.invoice_id=i.id),
      'credits',(select coalesce(jsonb_agg(jsonb_build_object('kind',c.kind,'amountMinor',c.amount_minor::text,'reason',c.reason,'at',c.created_at) order by c.created_at),'[]'::jsonb) from public.invoice_credits c where c.invoice_id=i.id),
      'payments',(select coalesce(jsonb_agg(jsonb_build_object('amountMinor',a.amount_minor::text,'receiptReference',pr.reference,'at',a.created_at) order by a.created_at),'[]'::jsonb)
        from public.receipt_allocations a join public.payment_receipts pr on pr.id=a.receipt_id where a.invoice_id=i.id),
      'disputes',(select coalesce(jsonb_agg(jsonb_build_object('id',d.id,'status',d.status,'reason',d.reason,'resolution',d.resolution,'at',d.created_at) order by d.created_at),'[]'::jsonb) from public.invoice_disputes d where d.invoice_id=i.id))
$$;

create function public.school_billing(p_institution uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not scour_private.has_school_permission(p_institution,null,'billing') then raise exception 'Billing permission required' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(scour_private.invoice_json(i,true) order by i.issued_on desc, i.number desc)
    from (select * from public.commission_invoices where institution_id=p_institution order by issued_on desc limit 100) i),'[]'::jsonb);
end $$;

create function public.commission_ledger() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not scour_private.is_commission_staff() then raise exception 'Commission staff with MFA required' using errcode='42501'; end if;
  return jsonb_build_object(
    'billingEnabled',scour_private.billing_allowed(),
    'awaitingApproval',(select coalesce(jsonb_agg(jsonb_build_object('referralId',r.id,'institutionId',r.institution_id,'institutionName',i.name,'programme',o.programme_name,'intake',p.label,
        'feeBasis',v.fee_basis,'currency',v.currency,'agreementVersion',v.version,'agreementReference',a.reference) order by r.updated_at),'[]'::jsonb)
      from public.referrals r join public.institutions i on i.id=r.institution_id join public.offerings o on o.id=r.offering_id join public.offering_periods p on p.id=r.period_id
      join public.partner_agreement_versions v on v.id=r.agreement_version_id join public.partner_agreements a on a.id=v.agreement_id
      where r.commissionable and r.enrolment_status='confirmed_eligible' and r.attribution_status='accepted'
        and not exists(select 1 from public.commission_entitlements e where e.referral_id=r.id and e.status<>'void')),
    'entitlements',(select coalesce(jsonb_agg(jsonb_build_object('id',e.id,'referralId',e.referral_id,'institutionId',e.institution_id,'institutionName',i.name,'basis',e.basis,
        'calculatedMinor',e.calculated_minor::text,'netMinor',scour_private.entitlement_net(e.id)::text,'currency',e.currency,'status',e.status,
        'invoiced',exists(select 1 from public.commission_invoice_items it where it.entitlement_id=e.id),'createdAt',e.created_at) order by e.created_at desc),'[]'::jsonb)
      from (select * from public.commission_entitlements order by created_at desc limit 200) e join public.institutions i on i.id=e.institution_id),
    'invoices',(select coalesce(jsonb_agg(scour_private.invoice_json(i,false) order by i.issued_on desc, i.number desc),'[]'::jsonb)
      from (select * from public.commission_invoices order by issued_on desc limit 100) i),
    'receipts',(select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'institutionId',r.institution_id,'reference',r.reference,'amountMinor',r.amount_minor::text,'currency',r.currency,
        'receivedOn',r.received_on,'status',r.status,'recordedBy',r.recorded_by,'verifiedBy',r.verified_by,
        'unallocatedMinor',(r.amount_minor-coalesce((select sum(a.amount_minor) from public.receipt_allocations a where a.receipt_id=r.id),0))::text) order by r.created_at desc),'[]'::jsonb)
      from (select * from public.payment_receipts order by created_at desc limit 100) r));
end $$;

revoke execute on all functions in schema scour_private from public, anon, authenticated;
grant execute on function scour_private.catalogue_environment(), scour_private.is_public_institution(uuid), scour_private.is_public_offering(uuid), scour_private.is_public_evidence(uuid) to anon, authenticated;
grant execute on function scour_private.is_reviewer(uuid), scour_private.is_member(uuid,uuid), scour_private.has_staff_role(text), scour_private.has_school_permission(uuid,uuid,text) to authenticated;
do $$
declare f text;
begin
  foreach f in array array['approve_commission(uuid,bigint,text,uuid)','adjust_commission(uuid,bigint,text,uuid)','void_commission(uuid,text)',
    'issue_commission_invoice(uuid,uuid[],date,uuid)','record_payment_receipt(uuid,text,bigint,text,date,text)','verify_payment_receipt(uuid,boolean,text)',
    'allocate_receipt(uuid,uuid,bigint,uuid)','credit_invoice(uuid,text,bigint,text,uuid)','dispute_invoice(uuid,text)','resolve_invoice_dispute(uuid,text)',
    'school_billing(uuid)','commission_ledger()'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
notify pgrst,'reload schema';
