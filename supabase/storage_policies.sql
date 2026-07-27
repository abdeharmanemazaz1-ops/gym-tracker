-- Storage policies for the private `meal-photos` bucket.
-- Files are stored under a path like `<user_id>/<filename>` (see storageService.js),
-- so each policy checks that the first path segment matches the requesting user's id.

create policy "Users can upload their own meal photos"
on storage.objects for insert
to authenticated
with check (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users can view their own meal photos"
on storage.objects for select
to authenticated
using (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users can update their own meal photos"
on storage.objects for update
to authenticated
using (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users can delete their own meal photos"
on storage.objects for delete
to authenticated
using (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = auth.uid()::text);
