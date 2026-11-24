-- Fix: the private-document upload policy read public.private_documents directly, but signed-in users have no
-- grants on that table (by design), so every owner upload was refused. The policy now calls a narrow
-- security-definer check that answers only "may this user upload this exact registered, pending path".
-- PL/pgSQL so the storage reference resolves at run time; databases without Storage can still apply this file.
create function scour_private.may_upload_document(p_path text) returns boolean
language plpgsql stable security definer set search_path='' as $$
begin
  return auth.uid() is not null and exists(
    select 1 from public.private_documents d
    where d.storage_path = p_path and d.owner_id = auth.uid() and d.scan_status = 'pending' and d.removed_at is null
      -- Each registered path accepts one object only.
      and not exists(select 1 from storage.objects o where o.bucket_id = 'private-documents' and o.name = p_path));
end $$;
revoke execute on function scour_private.may_upload_document(text) from public, anon;
grant execute on function scour_private.may_upload_document(text) to authenticated;

do $$
begin
  if exists(select 1 from pg_tables where schemaname='storage' and tablename='objects') then
    drop policy if exists private_documents_owner_upload on storage.objects;
    create policy private_documents_owner_upload on storage.objects for insert to authenticated
      with check (bucket_id = 'private-documents' and scour_private.may_upload_document(name));
  end if;
end $$;
