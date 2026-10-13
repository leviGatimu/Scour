-- Private source-intake notes are visible only in the audit trail to trusted operators.
alter function public.record_reviewed_evidence(uuid,text,text,text,date,date,date,date) set schema scour_private;
revoke execute on function scour_private.record_reviewed_evidence(uuid,text,text,text,date,date,date,date) from public,anon,authenticated;
create function public.record_reviewed_evidence(p_institution uuid,p_title text,p_summary text,p_rights text,p_observed date,p_effective_from date,p_effective_to date,p_review_due date,p_source_reference text,p_permission_note text) returns uuid
language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if p_source_reference is null or length(trim(p_source_reference)) not between 5 and 500 or p_permission_note is null or length(trim(p_permission_note)) not between 10 and 2000 then raise exception 'Source reference and documented permission check required' using errcode='23514';end if;
 if p_effective_from>current_date or p_effective_to<current_date then raise exception 'Evidence must be applicable now' using errcode='23514';end if;
 result:=scour_private.record_reviewed_evidence(p_institution,p_title,p_summary,p_rights,p_observed,p_effective_from,p_effective_to,p_review_due);
 insert into scour_private.audit_events(actor_id,action,entity_type,entity_id,detail) values(auth.uid(),'source_permission_recorded','evidence',result,jsonb_build_object('sourceReference',p_source_reference,'permissionNote',p_permission_note));return result;
end $$;
create function public.operator_reviewed_evidence() returns table(institution_id uuid,id uuid,summary text,title text,rights text,reviewed_on date,review_due_on date)
language sql stable security definer set search_path='' as $$
 select es.institution_id,e.id,e.public_summary,s.title,s.rights_status::text,e.reviewed_on,e.review_due_on
 from scour_private.evidence_scopes es join public.evidence e on e.id=es.evidence_id join public.sources s on s.id=e.source_id
 where (scour_private.is_member(es.institution_id) or scour_private.is_reviewer(es.institution_id))
 and s.environment=scour_private.catalogue_environment() and s.rights_status in ('permitted','synthetic')
 and e.reviewed_on<=current_date and e.observed_on<=current_date and (e.effective_from is null or e.effective_from<=current_date) and (e.effective_to is null or e.effective_to>=current_date) and (e.review_due_on is null or e.review_due_on>=current_date)
 order by e.reviewed_on desc,e.id,es.institution_id limit 501
$$;
revoke execute on function public.record_reviewed_evidence(uuid,text,text,text,date,date,date,date,text,text),public.operator_reviewed_evidence() from public,anon;
grant execute on function public.record_reviewed_evidence(uuid,text,text,text,date,date,date,date,text,text),public.operator_reviewed_evidence() to authenticated;
notify pgrst,'reload schema';
