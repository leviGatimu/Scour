-- One invoice by id, for commission staff (references only) or the school's own billing members (with the
-- learner first names they already know). Replaces searching the bounded recent-invoice lists, which made
-- older invoices unreachable. Anyone else gets the same "unavailable" answer as a missing invoice.
create function public.invoice_detail(p_invoice uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare i public.commission_invoices;
begin
  select * into i from public.commission_invoices where id=p_invoice;
  if found and scour_private.is_commission_staff() then return scour_private.invoice_json(i,false); end if;
  if found and scour_private.has_school_permission(i.institution_id,null,'billing') then return scour_private.invoice_json(i,true); end if;
  raise exception 'Invoice unavailable' using errcode='42501';
end $$;
revoke execute on function public.invoice_detail(uuid) from public, anon;
grant execute on function public.invoice_detail(uuid) to authenticated;
notify pgrst,'reload schema';
