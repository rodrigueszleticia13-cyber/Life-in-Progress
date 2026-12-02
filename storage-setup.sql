-- Run in Supabase SQL Editor. Both buckets are private.
insert into storage.buckets (id, name, public, file_size_limit)
values
  ('lip-media', 'lip-media', false, 26214400),
  ('lip-backups', 'lip-backups', false, 52428800)
on conflict (id) do update set public = false;

-- Each signed-in user can manage files only inside their own folder in lip-media.
create policy "lip_media_insert_own_folder"
on storage.objects for insert to authenticated
with check (bucket_id = 'lip-media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "lip_media_read_own_folder"
on storage.objects for select to authenticated
using (bucket_id = 'lip-media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "lip_media_update_own_folder"
on storage.objects for update to authenticated
using (bucket_id = 'lip-media' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'lip-media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "lip_media_delete_own_folder"
on storage.objects for delete to authenticated
using (bucket_id = 'lip-media' and (storage.foldername(name))[1] = auth.uid()::text);

-- lip-backups is intentionally not readable/writable from the browser.
-- The Edge Function accesses it with the service-role key only.
