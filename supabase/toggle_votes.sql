-- 5b. RPC toggle : cocher / decocher un vote (appelee par /api/vote)
create or replace function public.toggle_project_vote(
  p_project_id uuid,
  p_voter_id text,
  p_vote_type text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  removed_count integer := 0;
  inserted_id uuid;
  delta integer := 0;
  is_voted boolean;
  counts_json jsonb;
begin
  if p_vote_type not in ('originality', 'execution', 'favorite', 'potential', 'technical', 'want_more') then
    raise exception 'Type de vote invalide';
  end if;

  if not exists (
    select 1 from public.projects where id = p_project_id and status = 'approved'
  ) then
    raise exception 'Projet introuvable ou non publie';
  end if;

  delete from public.project_votes
  where project_id = p_project_id and voter_id = p_voter_id and vote_type = p_vote_type;
  get diagnostics removed_count = row_count;

  if removed_count > 0 then
    delta := -1;
    is_voted := false;
  else
    insert into public.project_votes (project_id, voter_id, vote_type)
    values (p_project_id, p_voter_id, p_vote_type)
    on conflict (project_id, voter_id, vote_type) do nothing
    returning id into inserted_id;
    is_voted := true;
    if inserted_id is not null then
      delta := 1;
    end if;
  end if;

  update public.projects
  set
    votes_originality = case when p_vote_type = 'originality' then greatest(0, votes_originality + delta) else votes_originality end,
    votes_execution   = case when p_vote_type = 'execution'   then greatest(0, votes_execution + delta)   else votes_execution end,
    votes_favorite    = case when p_vote_type = 'favorite'    then greatest(0, votes_favorite + delta)    else votes_favorite end,
    votes_potential   = case when p_vote_type = 'potential'   then greatest(0, votes_potential + delta)   else votes_potential end,
    votes_technical   = case when p_vote_type = 'technical'   then greatest(0, votes_technical + delta)   else votes_technical end,
    want_more_count   = case when p_vote_type = 'want_more'   then greatest(0, want_more_count + delta)   else want_more_count end
  where id = p_project_id
  returning jsonb_build_object(
    'votes_originality', votes_originality,
    'votes_execution', votes_execution,
    'votes_favorite', votes_favorite,
    'votes_potential', votes_potential,
    'votes_technical', votes_technical,
    'want_more_count', want_more_count
  ) into counts_json;

  return jsonb_build_object('voted', is_voted, 'counts', counts_json);
end;
$$;

revoke all on function public.toggle_project_vote(uuid, text, text) from public, anon, authenticated;
grant execute on function public.toggle_project_vote(uuid, text, text) to service_role;
