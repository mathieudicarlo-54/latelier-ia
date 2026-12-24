-- Existing approvals predate the registry. Use the oldest visible project per account.
lock table public.projects in share row exclusive mode;
create table songevia_private.creator_debuts (
  position bigint primary key,
  creator_id uuid unique references auth.users(id) on delete set null,
  project_id uuid unique references public.projects(id) on delete set null
);
revoke all on songevia_private.creator_debuts from public,anon,authenticated;
insert into songevia_private.creator_debuts
select row_number() over(order by created_at,id), creator_id,id
from (
  select distinct on (creator_id) creator_id,id,created_at from public.projects
  where status='approved' and creator_id is not null order by creator_id,created_at,id
) first_projects;

create function songevia_private.register_debut() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.status='approved' and new.creator_id is not null then
    -- Serialize concurrent approvals. A rollback must not consume one of the 100 places.
    perform pg_advisory_xact_lock(847120391);
    insert into songevia_private.creator_debuts(position,creator_id,project_id)
    select coalesce(max(position),0)+1,new.creator_id,new.id
      from songevia_private.creator_debuts
    on conflict do nothing;
  end if;
  return new;
end $$;
revoke all on function songevia_private.register_debut() from public,anon,authenticated;
create trigger register_debut after insert or update of status on public.projects
for each row execute function songevia_private.register_debut();

create function public.creator_highlights() returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'founders',array(select d.creator_id from songevia_private.creator_debuts d
      where d.position<=100 and exists(select from public.projects p
        where p.creator_id=d.creator_id and p.status='approved')),
    'debut_ids',array(select p.id from songevia_private.creator_debuts d
      join public.projects p on p.id=d.project_id and p.creator_id=d.creator_id
      where p.status='approved' order by d.position desc limit 3),
    'remaining', greatest(0,100-coalesce(max(position),0)))
  from songevia_private.creator_debuts
$$;
revoke all on function public.creator_highlights() from public;
grant execute on function public.creator_highlights() to anon,authenticated;
