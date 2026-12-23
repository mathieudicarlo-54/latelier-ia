-- One small, browser-reencoded JPEG per account. No public access to profiles.
create table public.profile_photos (
  user_id uuid primary key references auth.users(id) on delete cascade,
  jpeg text not null check (
    octet_length(jpeg) between 32 and 100000
    and left(jpeg,4) = '/9j/'
    and jpeg !~ '[^A-Za-z0-9+/=]'
    and right(encode(decode(jpeg,'base64'),'hex'),4) = 'ffd9'
  )
);
alter table public.profile_photos enable row level security;
revoke all on public.profile_photos from public, anon, authenticated;
grant select on public.profile_photos to anon, authenticated;
grant insert, update, delete on public.profile_photos to authenticated;
create policy photo_read on public.profile_photos for select to anon, authenticated
  using (user_id = (select auth.uid()) or exists (
    select 1 from public.projects p where p.creator_id = profile_photos.user_id and p.status = 'approved'
  ));
create policy photo_create on public.profile_photos for insert to authenticated
  with check (user_id = (select auth.uid()) and not (select public.is_banned()));
create policy photo_change on public.profile_photos for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and not (select public.is_banned()));
create policy photo_remove on public.profile_photos for delete to authenticated
  using (user_id = (select auth.uid()));
