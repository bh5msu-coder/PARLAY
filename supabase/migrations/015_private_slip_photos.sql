-- 015: Make the bet slip photo bucket private.
-- Slip photos were public to anyone with the link (013). They are now read only
-- through /api/slip-photo, which mints short-lived signed URLs with the
-- server-only key. Uploads still go through /api/slip (commissioner passphrase).
-- Apply AFTER the signed-link code is deployed, or existing photos break.
-- Safe to re-run.

update storage.buckets set public = false where id = 'holm-slips';
