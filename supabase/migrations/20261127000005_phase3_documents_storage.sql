-- ReturnRadar Phase 3: Private documents storage bucket, RLS policies, and metadata columns

alter table public.documents
  add column if not exists original_filename text not null default 'document',
  add column if not exists updated_at timestamptz not null default now();

alter table public.documents
  drop constraint if exists documents_doc_type_check,
  add constraint documents_doc_type_check
    check (doc_type in ('invoice', 'warranty_card', 'receipt', 'other'));

alter table public.documents
  drop constraint if exists documents_mime_type_check,
  add constraint documents_mime_type_check
    check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf'));

alter table public.documents
  drop constraint if exists documents_size_bytes_check,
  add constraint documents_size_bytes_check
    check (size_bytes > 0 and size_bytes <= 10485760);

-- Private storage bucket (10 MB max, allowed MIME types enforced at bucket level too)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents',
  'documents',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

-- Storage RLS policies: path must start with {user_id}/
drop policy if exists "documents_storage_select_own" on storage.objects;
create policy "documents_storage_select_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "documents_storage_insert_own" on storage.objects;
create policy "documents_storage_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "documents_storage_delete_own" on storage.objects;
create policy "documents_storage_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

