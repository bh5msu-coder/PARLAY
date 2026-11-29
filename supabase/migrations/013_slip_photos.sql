-- 013: Storage bucket for bet slip photos (proof a week's ticket was placed).
-- Public read so the Week page can show the photo without a sign-in, like the rest of the board.
-- No insert, update or delete policy for anon or authenticated: uploads go only through /api/slip,
-- which checks the commissioner passphrase and writes with the server-only key.
-- Images only, 3 MB each. Safe to re-run.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('holm-slips', 'holm-slips', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
