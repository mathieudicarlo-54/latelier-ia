alter table songevia_private.creator_debuts add column approved_at timestamptz;
-- Only future first approvals enter this campaign. Existing rows stay null.
alter table songevia_private.creator_debuts alter column approved_at set default clock_timestamp();
create or replace function public.creator_highlights() returns jsonb
language sql stable security definer set search_path='' as $$
  with launch as (
    select * from songevia_private.creator_debuts where approved_at is not null
    order by position limit 10
  )
  select jsonb_build_object(
    'launch_left', 10-(select count(*) from launch),
    'launch_ids',array(select p.id from launch d
      join public.projects p on p.id=d.project_id and p.creator_id=d.creator_id
      where p.status='approved' and d.approved_at + interval '720 hours' > now()
      order by d.position desc),
    'founders',array(select d.creator_id from songevia_private.creator_debuts d
      where d.position<=100 and exists(select from public.projects p
        where p.creator_id=d.creator_id and p.status='approved')),
    'debut_ids',array(select p.id from songevia_private.creator_debuts d
      join public.projects p on p.id=d.project_id and p.creator_id=d.creator_id
      where p.status='approved' order by d.position desc limit 3),
    'remaining', greatest(0,100-coalesce(max(position),0)))
  from songevia_private.creator_debuts
$$;
